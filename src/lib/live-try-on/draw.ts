import type { Point, Pose } from "@/lib/live-try-on/pose";
import type { GarmentShape, Part, Path } from "@/lib/live-try-on/shape";

type Canvas = CanvasRenderingContext2D;

function trace(canvas: Canvas, path: Path) {
  canvas.beginPath();
  for (const step of path) {
    if (step[0] === "M") canvas.moveTo(step[1].x, step[1].y);
    else if (step[0] === "L") canvas.lineTo(step[1].x, step[1].y);
    else if (step[0] === "Z") canvas.closePath();
    else {
      const [, a, b, end] = step;
      canvas.bezierCurveTo(a.x, a.y, b.x, b.y, end.x, end.y);
    }
  }
}

function lightness(color: string) {
  const value = Number.parseInt(color.slice(1), 16);
  const [r, g, b] = [value >> 16, (value >> 8) & 255, value & 255];
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function drawPart(
  canvas: Canvas,
  part: Part,
  color: string,
  unit: number,
  picture: CanvasImageSource,
  size: { width: number; height: number },
) {
  // Dark fabrics need lighter seams, light fabrics darker ones.
  const isDark = lightness(color) < 0.3;
  const seam = isDark ? "rgba(255,255,255,0.3)" : "rgba(0,0,0,0.38)";
  const [from, to] = part.shade;

  canvas.save();
  trace(canvas, part.outline);
  canvas.fillStyle = color;
  canvas.fill();
  canvas.clip();

  // Folds and light of the real clothes shine through a little.
  canvas.globalCompositeOperation = "soft-light";
  canvas.globalAlpha = 0.18;
  canvas.drawImage(picture, 0, 0, size.width, size.height);
  canvas.globalCompositeOperation = "source-over";
  canvas.globalAlpha = 1;

  const shade = canvas.createLinearGradient(from.x, from.y, to.x, to.y);
  const edge = isDark ? "rgba(0,0,0,0.45)" : "rgba(0,0,0,0.26)";
  shade.addColorStop(0, edge);
  shade.addColorStop(0.3, "rgba(0,0,0,0)");
  shade.addColorStop(0.6, "rgba(255,255,255,0.07)");
  shade.addColorStop(1, edge);
  canvas.fillStyle = shade;
  canvas.fillRect(0, 0, size.width, size.height);

  canvas.strokeStyle = seam;
  canvas.lineWidth = Math.max(unit * 0.009, 1);
  canvas.lineJoin = "round";
  for (const panel of part.panels) {
    trace(canvas, panel);
    canvas.fillStyle = isDark ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.09)";
    canvas.fill();
    canvas.stroke();
  }
  for (const line of part.lines) {
    trace(canvas, line);
    canvas.stroke();
  }
  canvas.fillStyle = seam;
  for (const { x, y } of part.buttons) {
    canvas.beginPath();
    canvas.arc(x, y, Math.max(unit * 0.018, 1.5), 0, Math.PI * 2);
    canvas.fill();
  }
  canvas.restore();

  trace(canvas, part.edge ?? part.outline);
  canvas.strokeStyle = "rgba(0,0,0,0.3)";
  canvas.lineWidth = Math.max(unit * 0.008, 1);
  canvas.stroke();
}

/** Shows the picture again along a line, so that a hand covers the garment. */
function uncover(
  canvas: Canvas,
  line: Point[],
  radius: number,
  picture: CanvasImageSource,
  size: { width: number; height: number },
) {
  canvas.save();
  canvas.beginPath();
  line.forEach((point, index) => {
    canvas.moveTo(point.x + radius, point.y);
    canvas.arc(point.x, point.y, radius, 0, Math.PI * 2);
    const next = line[index + 1];
    if (!next) return;
    const length = Math.hypot(next.x - point.x, next.y - point.y) || 1;
    const nx = (-(next.y - point.y) / length) * radius;
    const ny = ((next.x - point.x) / length) * radius;
    canvas.moveTo(point.x + nx, point.y + ny);
    canvas.lineTo(point.x - nx, point.y - ny);
    canvas.lineTo(next.x - nx, next.y - ny);
    canvas.lineTo(next.x + nx, next.y + ny);
    canvas.closePath();
  });
  canvas.clip("nonzero");
  canvas.drawImage(picture, 0, 0, size.width, size.height);
  canvas.restore();
}

/** Draws the camera picture and, when there is a shape, the garment on it. */
export function drawFrame(
  canvas: Canvas,
  picture: CanvasImageSource,
  size: { width: number; height: number },
  garment: { shape: GarmentShape; color: string } | null,
) {
  canvas.drawImage(picture, 0, 0, size.width, size.height);
  if (!garment) return;
  const { shape, color } = garment;
  for (const part of shape.parts) {
    drawPart(canvas, part, color, shape.unit, picture, size);
  }
  for (const { line, radius } of shape.arms) {
    uncover(canvas, line, radius, picture, size);
  }
}

let cutout: HTMLCanvasElement | undefined;

/** Like `uncover`, but with a soft edge that hides small errors. */
function uncoverSoftly(
  canvas: Canvas,
  strokes: { line: Point[]; radius: number }[],
  soft: number,
  picture: CanvasImageSource,
  { width, height }: { width: number; height: number },
) {
  cutout ??= document.createElement("canvas");
  if (cutout.width !== width || cutout.height !== height) {
    cutout.width = width;
    cutout.height = height;
  }
  const layer = cutout.getContext("2d");
  if (!layer) return;
  layer.save();
  layer.clearRect(0, 0, width, height);
  layer.lineCap = "round";
  layer.lineJoin = "round";
  // Only the shadow is visible, because its shape lies outside the canvas.
  layer.shadowColor = "#000";
  layer.shadowBlur = soft;
  layer.shadowOffsetX = width * 2;
  for (const { line, radius } of strokes) {
    layer.lineWidth = radius * 2;
    layer.beginPath();
    line.forEach(({ x, y }, index) =>
      index ? layer.lineTo(x - width * 2, y) : layer.moveTo(x - width * 2, y),
    );
    // A line needs a length to be drawn.
    if (line.length === 1) layer.lineTo(line[0].x - width * 2, line[0].y + 0.1);
    layer.stroke();
  }
  layer.shadowColor = "transparent";
  layer.globalCompositeOperation = "source-in";
  layer.drawImage(picture, 0, 0, width, height);
  layer.restore();
  canvas.drawImage(cutout, 0, 0);
}

const past = (a: Point, b: Point, share: number): Point => ({
  x: a.x + (b.x - a.x) * share,
  y: a.y + (b.y - a.y) * share,
});

/**
 * Draws a garment from its picture, in the order in which it is worn: the back
 * of the collar, the head, the body, bare arms, the sleeves and the hands.
 */
export function drawPhotoFrame(
  canvas: Canvas,
  picture: CanvasImageSource,
  size: { width: number; height: number },
  pose: Pose,
  shape: GarmentShape,
  longSleeves: boolean,
  render: (layer: "inside" | "body" | "sleeve") => CanvasImageSource,
) {
  canvas.drawImage(picture, 0, 0, size.width, size.height);
  canvas.drawImage(render("inside"), 0, 0);

  const { leftEar, rightEar, leftShoulder, rightShoulder } = pose;
  const ears = past(leftEar, rightEar, 0.5);
  const chest = past(leftShoulder, rightShoulder, 0.5);
  // Seen from the side, the ears come together, but the head does not.
  const head = Math.max(
    Math.hypot(leftEar.x - rightEar.x, leftEar.y - rightEar.y),
    shape.unit * 0.36,
  );
  uncoverSoftly(
    canvas,
    [
      { line: [ears], radius: head * 0.6 },
      { line: [ears, past(ears, chest, 0.78)], radius: head * 0.43 },
    ],
    head * 0.1,
    picture,
    size,
  );

  canvas.drawImage(render("body"), 0, 0);
  const soft = shape.unit * 0.02;
  if (longSleeves) {
    canvas.drawImage(render("sleeve"), 0, 0);
    // The hand comes out of the cuff.
    const hands = shape.arms.map(({ line, radius }) => ({
      line: [past(line[0], line[line.length - 1], 0.42), line[line.length - 1]],
      radius,
    }));
    uncoverSoftly(canvas, hands, soft, picture, size);
    return;
  }
  const arms = shape.arms.map(({ line, radius }) => ({
    // Starts higher than the drawn garment, because the sleeve lies on top.
    line: [past(line[1], line[0], 3), ...line.slice(1)],
    radius: radius * 1.1,
  }));
  uncoverSoftly(canvas, arms, soft, picture, size);
  canvas.drawImage(render("sleeve"), 0, 0);
}
