import { LIGHT_SIZE, MASK_SIZE } from "@/lib/live-try-on/person-mask";
import type { PersonMask } from "@/lib/live-try-on/person-mask";
import {
  garmentPhotos,
  type GarmentPhoto,
  type GarmentPhotoName,
} from "@/lib/live-try-on/garments";
import {
  careAround,
  type ArmPart,
  type PhotoFit,
} from "@/lib/live-try-on/photo-fit";
import type { Point } from "@/lib/live-try-on/pose";
import {
  bendFragment,
  bendVertex,
  screenVertex,
  wearFragment,
} from "@/lib/live-try-on/shaders";
import type { Side } from "@/lib/live-try-on/shape";

/**
 * Each garment picture has six squares: light on the fabric, body, sleeves,
 * neck opening, softness of the armhole seams, and one that is empty. The
 * masks hold the distance to an edge, where half grey is the edge itself.
 */
const tiles = { body: [1, 0], sleeve: [2, 0], opening: [0, 1], seam: [1, 1] };
/** The distance that a mask can hold, in picture widths. */
const EDGE_REACH = 0.106;
const MAX_ARMS = 6;

/** The corners of a net over the picture, and the triangles between them. */
function net(name: GarmentPhotoName, side?: Side) {
  const photo: GarmentPhoto = garmentPhotos[name];
  const [columns, rows] = side ? [18, 34] : [26, 34];
  // The right arm of the wearer is on the left of the picture.
  const middle = (photo.hips.left.x + photo.hips.right.x) / 2;
  const from = side === 1 ? middle : 0;
  const to = side === -1 ? middle : 1;
  const points: Point[] = [];
  const corners: number[] = [];
  for (let row = 0; row <= rows; row += 1) {
    for (let column = 0; column <= columns; column += 1) {
      const x = from + ((to - from) * column) / columns;
      points.push({ x, y: row / rows });
      if (row === rows || column === columns) continue;
      const first = row * (columns + 1) + column;
      const below = first + columns + 1;
      corners.push(first, first + 1, below, below, first + 1, below + 1);
    }
  }
  return {
    side,
    points,
    spots: new Float32Array(
      points.flatMap((point) => [
        point.x,
        point.y,
        careAround(photo, point, side),
      ]),
    ),
    corners: new Uint16Array(corners),
    places: new Float32Array(points.length * 2),
  };
}

type Look = {
  camera: TexImageSource;
  size: { width: number; height: number };
  fit: PhotoFit;
  mask: PersonMask;
  arms: ArmPart[];
  /** From hip to knee, where clothes are trousers. */
  legs: [Point, Point][];
  /** Between the shoulders, their width in pixels, and the way to the feet. */
  chest: Point;
  unit: number;
  down: Point;
  color: string;
  light: [number, number, number];
};

export type PhotoLayer = {
  load(name: GarmentPhotoName): void;
  state(name: GarmentPhotoName): "loading" | "ready" | "failed";
  /** The camera picture with the garment on the person. */
  render(name: GarmentPhotoName, look: Look): HTMLCanvasElement;
  close(): void;
};

function rgb(color: string) {
  const value = Number.parseInt(color.slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255].map((c) => c / 255);
}

/** Needs WebGL 2, which bends pictures quickly enough for live video. */
export function createPhotoLayer(): PhotoLayer | null {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    preserveDrawingBuffer: true,
  });
  if (!gl) return null;

  function build(vertex: string, fragment: string) {
    const program = gl!.createProgram();
    for (const [type, source] of [
      [gl!.VERTEX_SHADER, vertex],
      [gl!.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl!.createShader(type)!;
      gl!.shaderSource(shader, source);
      gl!.compileShader(shader);
      gl!.attachShader(program, shader);
    }
    gl!.bindAttribLocation(program, 0, "place");
    gl!.bindAttribLocation(program, 1, "spot");
    gl!.linkProgram(program);
    if (gl!.getProgramParameter(program, gl!.LINK_STATUS)) return program;
    console.error(
      "[live-try-on] shader failed",
      gl!.getProgramInfoLog(program),
    );
    return null;
  }
  const bend = build(bendVertex, bendFragment);
  const wear = build(screenVertex, wearFragment);
  if (!bend || !wear) return null;

  const names = new Map<WebGLProgram, Map<string, WebGLUniformLocation>>();
  const uniform = (program: WebGLProgram, name: string) => {
    const known = names.get(program) ?? new Map();
    names.set(program, known);
    if (!known.has(name)) known.set(name, gl.getUniformLocation(program, name));
    return known.get(name) ?? null;
  };

  function texture(filter: number = gl!.LINEAR) {
    const created = gl!.createTexture();
    gl!.bindTexture(gl!.TEXTURE_2D, created);
    for (const [key, value] of [
      [gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE],
      [gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE],
      [gl!.TEXTURE_MIN_FILTER, filter],
      [gl!.TEXTURE_MAG_FILTER, gl!.LINEAR],
    ]) {
      gl!.texParameteri(gl!.TEXTURE_2D, key, value);
    }
    return created;
  }
  const cameraTexture = texture();
  const personTexture = texture();
  const lightTexture = texture();
  const parts = [0, 1].map(() => ({
    texture: texture(),
    frame: gl.createFramebuffer(),
  }));

  const placeBuffer = gl.createBuffer();
  const spotBuffer = gl.createBuffer();
  const cornerBuffer = gl.createBuffer();
  const screenBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, screenBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  );

  const pictures = new Map<GarmentPhotoName, WebGLTexture | "failed" | null>();
  const nets = new Map<GarmentPhotoName, ReturnType<typeof net>[]>();
  let closed = false;

  function resize(width: number, height: number) {
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    for (const part of parts) {
      gl!.bindTexture(gl!.TEXTURE_2D, part.texture);
      gl!.texImage2D(
        gl!.TEXTURE_2D,
        0,
        gl!.RGBA8,
        width,
        height,
        0,
        gl!.RGBA,
        gl!.UNSIGNED_BYTE,
        null,
      );
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, part.frame);
      gl!.framebufferTexture2D(
        gl!.FRAMEBUFFER,
        gl!.COLOR_ATTACHMENT0,
        gl!.TEXTURE_2D,
        part.texture,
        0,
      );
    }
  }

  function bindTo(unit: number, bound: WebGLTexture | null) {
    gl!.activeTexture(gl!.TEXTURE0 + unit);
    gl!.bindTexture(gl!.TEXTURE_2D, bound);
  }

  return {
    load(name) {
      if (pictures.has(name)) return;
      pictures.set(name, null);
      nets.set(
        name,
        garmentPhotos[name].limbs
          ? [net(name), net(name, -1), net(name, 1)]
          : [net(name)],
      );
      const image = new Image();
      image.src = garmentPhotos[name].src;
      image.decode().then(
        () => {
          if (closed) return;
          gl.activeTexture(gl.TEXTURE0);
          const loaded = texture(gl.LINEAR_MIPMAP_LINEAR);
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.R8,
            gl.RED,
            gl.UNSIGNED_BYTE,
            image,
          );
          // Smaller copies avoid flicker, but must not mix the squares.
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 2);
          gl.generateMipmap(gl.TEXTURE_2D);
          pictures.set(name, loaded);
        },
        () => {
          pictures.set(name, "failed");
        },
      );
    },
    state(name) {
      const picture = pictures.get(name);
      if (gl.isContextLost() || picture === "failed") return "failed";
      return picture ? "ready" : "loading";
    },
    render(name, look) {
      const { width, height } = look.size;
      const { fit, mask, unit } = look;
      const photo: GarmentPhoto = garmentPhotos[name];
      gl.activeTexture(gl.TEXTURE0);
      resize(width, height);
      gl.viewport(0, 0, width, height);

      // First, bend body and sleeves into place.
      gl.useProgram(bend);
      const picture = pictures.get(name);
      bindTo(0, picture && picture !== "failed" ? picture : null);
      gl.uniform1i(uniform(bend, "picture"), 0);
      gl.uniform2f(uniform(bend, "size"), width, height);
      gl.enableVertexAttribArray(0);
      gl.enableVertexAttribArray(1);
      parts.forEach(({ frame }, index) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        const [shape, extra] = index
          ? [tiles.sleeve, tiles.seam]
          : [tiles.body, tiles.opening];
        gl.uniform2f(uniform(bend, "shape"), shape[0], shape[1]);
        gl.uniform2f(uniform(bend, "extra"), extra[0], extra[1]);
        for (const mesh of nets.get(name) ?? []) {
          if (Boolean(mesh.side) !== Boolean(index)) continue;
          mesh.points.forEach((point, i) => {
            const { x, y } = mesh.side
              ? fit.sleeve(point, mesh.side)
              : fit.body(point);
            mesh.places[i * 2] = x;
            mesh.places[i * 2 + 1] = y;
          });
          gl.bindBuffer(gl.ARRAY_BUFFER, placeBuffer);
          gl.bufferData(gl.ARRAY_BUFFER, mesh.places, gl.DYNAMIC_DRAW);
          gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
          gl.bindBuffer(gl.ARRAY_BUFFER, spotBuffer);
          gl.bufferData(gl.ARRAY_BUFFER, mesh.spots, gl.STATIC_DRAW);
          gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cornerBuffer);
          gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.corners, gl.STATIC_DRAW);
          gl.drawElements(
            gl.TRIANGLES,
            mesh.corners.length,
            gl.UNSIGNED_SHORT,
            0,
          );
        }
      });

      // Then, put everything together.
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(wear);
      bindTo(0, cameraTexture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        look.camera,
      );
      bindTo(1, personTexture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        MASK_SIZE,
        MASK_SIZE,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        mask.pixels,
      );
      bindTo(2, lightTexture);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.R8,
        LIGHT_SIZE,
        LIGHT_SIZE,
        0,
        gl.RED,
        gl.UNSIGNED_BYTE,
        mask.light,
      );
      bindTo(3, parts[0].texture);
      bindTo(4, parts[1].texture);
      ["camera", "person", "clothesLight", "bodyPart", "sleevePart"].forEach(
        (sampler, i) => gl.uniform1i(uniform(wear, sampler), i),
      );
      const set = (key: string, ...values: number[]) => {
        const where = uniform(wear, key);
        if (values.length === 1) gl.uniform1f(where, values[0]);
        else if (values.length === 2) gl.uniform2fv(where, values);
        else gl.uniform3fv(where, values);
      };
      set("size", width, height);
      set("down", look.down.x, look.down.y);
      set("chest", look.chest.x, look.chest.y);
      set("crop", mask.crop.x, mask.crop.y, mask.crop.side);
      set("color", ...rgb(look.color));
      set("light", ...look.light);
      set("unit", unit);
      set("soft", Math.min(0.9 / (2 * EDGE_REACH * fit.scale), 0.2));
      set("inside", photo.inside);
      const flags = {
        cuffs: photo.sleeves === "long",
        armsOnTop: photo.sleeves === "long" || photo.sleeves === "legs",
        closedNeck: photo.closedNeck,
        isTop: photo.sleeves !== "legs",
        neckCare: photo.sleeves !== "legs" && photo.sleeves !== "none",
      };
      for (const [key, value] of Object.entries(flags)) set(key, value ? 1 : 0);
      set("topEnds", fit.topEnds ?? -10);
      set("seed", Math.random() * 10);
      const lines = new Float32Array(MAX_ARMS * 4);
      const reach = new Float32Array(MAX_ARMS * 3);
      look.arms.slice(0, MAX_ARMS).forEach((arm, i) => {
        lines.set([arm.from.x, arm.from.y, arm.to.x, arm.to.y], i * 4);
        reach.set([arm.skin, arm.sleeve, arm.isInFront ? 1 : 0], i * 3);
      });
      gl.uniform4fv(uniform(wear, "arms"), lines);
      gl.uniform3fv(uniform(wear, "reach"), reach);
      const legs = new Float32Array(8);
      look.legs.slice(0, 2).forEach(([hip, knee], i) => {
        legs.set([hip.x, hip.y, knee.x, knee.y], i * 4);
      });
      gl.uniform4fv(uniform(wear, "legs"), legs);
      set("legReach", look.legs.length ? unit * 0.24 : 0);
      gl.disableVertexAttribArray(1);
      gl.bindBuffer(gl.ARRAY_BUFFER, screenBuffer);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return canvas;
    },
    close() {
      closed = true;
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
