import type { Point } from "@/lib/live-try-on/pose";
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
