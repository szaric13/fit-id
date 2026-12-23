import {
  garmentPhotos,
  type GarmentPhotoName,
  type PhotoFit,
} from "@/lib/live-try-on/photo-fit";
import type { Point } from "@/lib/live-try-on/pose";
import type { Side } from "@/lib/live-try-on/shape";

/**
 * Each picture holds four squares: light and shadow of the fabric, and masks
 * for the inside of the collar, the body and the sleeves.
 */
const layers = {
  inside: { tile: [0.5, 0], columns: 16, rows: 12 },
  body: { tile: [0, 0.5], columns: 20, rows: 28 },
  sleeve: { tile: [0.5, 0.5], columns: 14, rows: 28 },
} as const;
type Layer = keyof typeof layers;

const vertexProgram = `
attribute vec2 place; attribute vec2 spot; uniform vec2 size; varying vec2 at;
void main() {
  at = spot;
  gl_Position = vec4(place.x / size.x * 2.0 - 1.0, 1.0 - place.y / size.y * 2.0, 0.0, 1.0);
}`;
const fragmentProgram = `
precision mediump float;
varying vec2 at; uniform sampler2D picture; uniform vec2 tile; uniform vec3 color; uniform vec3 light;
void main() {
  vec2 inTile = clamp(at, 0.002, 0.998) * 0.5;
  float fabric = texture2D(picture, inTile).r * 1.186;
  float mask = texture2D(picture, inTile + tile).r;
  // Dark fabric shows its folds as faint highlights.
  float dark = 1.0 - smoothstep(0.1, 0.4, max(color.r, max(color.g, color.b)));
  vec3 cloth = color * mix(fabric, fabric * fabric, 0.35) + dark * max(fabric - 0.78, 0.0) * 0.22;
  gl_FragColor = vec4(min(cloth * light, 1.0) * mask, mask);
}`;

/** The corners of a net over the picture, and the triangles between them. */
function net(layer: Layer, side?: Side) {
  const { columns, rows } = layers[layer];
  // The sleeve on the left of the picture belongs to the wearer's right arm.
  const from = side === 1 ? 0.62 : 0;
  const to = side === -1 ? 0.38 : 1;
  const points: Point[] = [];
  const corners: number[] = [];
  for (let row = 0; row <= rows; row += 1) {
    for (let column = 0; column <= columns; column += 1) {
      const x = from + ((to - from) * column) / columns;
      points.push({ x, y: (row / rows) * (layer === "inside" ? 0.4 : 1) });
      if (row === rows || column === columns) continue;
      const first = row * (columns + 1) + column;
      const below = first + columns + 1;
      corners.push(first, first + 1, below, below, first + 1, below + 1);
    }
  }
  return {
    points,
    spots: new Float32Array(points.flatMap(({ x, y }) => [x, y])),
    corners: new Uint16Array(corners),
    places: new Float32Array(points.length * 2),
  };
}

const nets = {
  inside: [{ net: net("inside"), side: undefined }],
  body: [{ net: net("body"), side: undefined }],
  sleeve: ([-1, 1] as const).map((side) => ({
    net: net("sleeve", side),
    side,
  })),
};

export type PhotoLayer = {
  /** Loads a picture. Until it is ready, `has` answers false. */
  load(name: GarmentPhotoName): void;
  has(name: GarmentPhotoName): boolean;
  /** Draws one layer of the garment on a transparent canvas. */
  render(
    name: GarmentPhotoName,
    fit: PhotoFit,
    look: { color: string; light: [number, number, number] },
    size: { width: number; height: number },
    layer: Layer,
  ): HTMLCanvasElement;
  close(): void;
};

/** Needs WebGL, which bends pictures quickly enough for live video. */
export function createPhotoLayer(): PhotoLayer | null {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", {
    premultipliedAlpha: true,
    preserveDrawingBuffer: true,
  });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexProgram],
    [gl.FRAGMENT_SHADER, fragmentProgram],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const uniforms = {
    size: uniform("size"),
    tile: uniform("tile"),
    color: uniform("color"),
    light: uniform("light"),
  };
  const place = gl.getAttribLocation(program, "place");
  const spot = gl.getAttribLocation(program, "spot");
  const [placeBuffer, spotBuffer, cornerBuffer] = [0, 1, 2].map(() =>
    gl.createBuffer(),
  );
  gl.enableVertexAttribArray(place);
  gl.enableVertexAttribArray(spot);

  const textures = new Map<GarmentPhotoName, WebGLTexture | null>();
  let closed = false;

  return {
    load(name) {
      if (textures.has(name)) return;
      textures.set(name, null);
      const image = new Image();
      image.src = garmentPhotos[name].src;
      image.decode().then(
        () => {
          if (closed) return;
          const texture = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.LUMINANCE,
            gl.LUMINANCE,
            gl.UNSIGNED_BYTE,
            image,
          );
          for (const [key, value] of [
            [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
            [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
            [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
            [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
          ]) {
            gl.texParameteri(gl.TEXTURE_2D, key, value);
          }
          textures.set(name, texture);
        },
        () => {
          // The drawing stays in place of the picture.
        },
      );
    },
    has: (name) => !gl.isContextLost() && Boolean(textures.get(name)),
    render(name, fit, { color, light }, { width, height }, layer) {
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindTexture(gl.TEXTURE_2D, textures.get(name) ?? null);
      gl.uniform2f(uniforms.size, width, height);
      const value = Number.parseInt(color.slice(1), 16);
      gl.uniform3f(
        uniforms.color,
        (value >> 16) / 255,
        ((value >> 8) & 255) / 255,
        (value & 255) / 255,
      );
      gl.uniform3f(uniforms.light, ...light);

      const [across, down] = layers[layer].tile;
      gl.uniform2f(uniforms.tile, across, down);
      for (const { net, side } of nets[layer]) {
        net.points.forEach((point, index) => {
          const { x, y } = side ? fit.sleeve(point, side) : fit.body(point);
          net.places[index * 2] = x;
          net.places[index * 2 + 1] = y;
        });
        gl.bindBuffer(gl.ARRAY_BUFFER, placeBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, net.places, gl.DYNAMIC_DRAW);
        gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, spotBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, net.spots, gl.STATIC_DRAW);
        gl.vertexAttribPointer(spot, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cornerBuffer);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, net.corners, gl.STATIC_DRAW);
        gl.drawElements(gl.TRIANGLES, net.corners.length, gl.UNSIGNED_SHORT, 0);
      }
      return canvas;
    },
    close() {
      closed = true;
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
