import { CANVAS_W, ComparisonScene } from './geo-slicer';

export type AnnotationTool = 'select' | 'pin' | 'text' | 'draw';
export type AnnotationVisibility = 'always' | 'pour' | 'verdict';

export interface PinAnnotation {
  id: string;
  kind: 'pin';
  x: number;
  y: number;
  label: string;
  color: string;
  visibility: AnnotationVisibility;
}

export interface TextAnnotation {
  id: string;
  kind: 'text';
  x: number;
  y: number;
  text: string;
  color: string;
  fontSize: number;
  visibility: AnnotationVisibility;
}

export interface StrokeAnnotation {
  id: string;
  kind: 'stroke';
  points: Array<{ x: number; y: number }>;
  color: string;
  strokeWidth: number;
  visibility: AnnotationVisibility;
}

export type MapAnnotation = PinAnnotation | TextAnnotation | StrokeAnnotation;

export const ANNOTATION_COLORS = [
  '#22D3EE',
  '#F5C518',
  '#FB7185',
  '#34D399',
  '#FFFFFF',
];

export function isAnnotationVisibleAtTime(
  ann: MapAnnotation,
  timeSec: number,
  timeline: ComparisonScene['timeline']
): boolean {
  if (ann.visibility === 'pour') {
    return timeSec >= Math.max(0, timeline.pourStart - 0.15) && timeSec <= timeline.pourEnd + 0.35;
  }
  if (ann.visibility === 'verdict') {
    return timeSec >= Math.max(0, timeline.verdictStart - 0.15);
  }
  return true;
}

export function hitTestAnnotation(
  ann: MapAnnotation,
  cx: number,
  cy: number
): boolean {
  if (ann.kind === 'pin') {
    return Math.hypot(cx - ann.x, cy - ann.y) <= 46;
  }
  if (ann.kind === 'text') {
    const estWidth = Math.max(120, ann.text.length * ann.fontSize * 0.58 + 36);
    const estHeight = ann.fontSize + 28;
    return (
      Math.abs(cx - ann.x) <= estWidth * 0.55 &&
      Math.abs(cy - ann.y) <= estHeight * 0.75
    );
  }
  // stroke
  for (let i = 0; i < ann.points.length; i++) {
    const pt = ann.points[i];
    if (Math.hypot(cx - pt.x, cy - pt.y) <= Math.max(28, ann.strokeWidth * 2.5)) {
      return true;
    }
  }
  return false;
}

export function drawMapAnnotations(
  ctx: CanvasRenderingContext2D,
  annotations: MapAnnotation[],
  timeSec: number,
  timeline: ComparisonScene['timeline'],
  isLightBg: boolean
) {
  if (!annotations || annotations.length === 0) return;

  for (const ann of annotations) {
    if (!isAnnotationVisibleAtTime(ann, timeSec, timeline)) continue;

    if (ann.kind === 'stroke') {
      if (ann.points.length < 2) continue;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = ann.color;
      ctx.lineWidth = ann.strokeWidth;
      ctx.shadowColor = isLightBg ? 'rgba(15, 23, 42, 0.18)' : ann.color;
      ctx.shadowBlur = isLightBg ? 6 : 12;

      ctx.beginPath();
      ctx.moveTo(ann.points[0].x, ann.points[0].y);
      for (let i = 1; i < ann.points.length - 1; i++) {
        const midX = (ann.points[i].x + ann.points[i + 1].x) * 0.5;
        const midY = (ann.points[i].y + ann.points[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(ann.points[i].x, ann.points[i].y, midX, midY);
      }
      const last = ann.points[ann.points.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
      ctx.restore();
    } else if (ann.kind === 'pin') {
      ctx.save();
      const pulse = 1 + 0.1 * Math.sin(timeSec * 4.5);

      // Pulsing target ring
      ctx.strokeStyle = ann.color;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ann.x, ann.y, 24 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      // Solid marker dot with high-contrast inner core
      ctx.globalAlpha = 1;
      ctx.shadowColor = isLightBg ? 'rgba(15, 23, 42, 0.28)' : ann.color;
      ctx.shadowBlur = isLightBg ? 8 : 14;
      ctx.fillStyle = ann.color;
      ctx.beginPath();
      ctx.arc(ann.x, ann.y, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#060A15';
      ctx.beginPath();
      ctx.arc(ann.x, ann.y, 4.5, 0, Math.PI * 2);
      ctx.fill();

      const labelText = ann.label.trim();
      if (labelText) {
        ctx.font = '700 24px Outfit, "Plus Jakarta Sans", system-ui, sans-serif';
        const metrics = ctx.measureText(labelText);
        const pillW = Math.min(340, metrics.width + 28);
        const pillH = 38;
        const rawPillX = ann.x - pillW / 2;
        const pillX = Math.max(24, Math.min(CANVAS_W - pillW - 24, rawPillX));
        const pillY = ann.y > 140 ? ann.y - 34 - pillH : ann.y + 34;

        // Leader stem connecting pin to pill badge
        ctx.strokeStyle = ann.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(ann.x, ann.y > 140 ? ann.y - 13 : ann.y + 13);
        ctx.lineTo(
          Math.max(pillX + 16, Math.min(pillX + pillW - 16, ann.x)),
          ann.y > 140 ? pillY + pillH : pillY
        );
        ctx.stroke();

        // Badge box
        ctx.fillStyle = isLightBg ? 'rgba(255, 255, 255, 0.95)' : 'rgba(6, 10, 21, 0.92)';
        ctx.strokeStyle = ann.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isLightBg ? '#0F172A' : '#F8FAFC';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(labelText, pillX + pillW / 2, pillY + pillH / 2 + 1, pillW - 18);
      }
      ctx.restore();
    } else if (ann.kind === 'text') {
      const text = ann.text.trim();
      if (!text) continue;

      ctx.save();
      const fSize = Math.max(18, Math.min(54, ann.fontSize || 30));
      ctx.font = `800 ${fSize}px Outfit, "Plus Jakarta Sans", system-ui, sans-serif`;
      const metrics = ctx.measureText(text);
      const padX = 22;
      const boxW = Math.min(CANVAS_W - 60, metrics.width + padX * 2);
      const boxH = fSize + 24;
      const boxX = Math.max(20, Math.min(CANVAS_W - boxW - 20, ann.x - boxW / 2));
      const boxY = Math.max(20, Math.min(1880 - boxH, ann.y - boxH / 2));

      ctx.shadowColor = isLightBg ? 'rgba(15, 23, 42, 0.16)' : `${ann.color}55`;
      ctx.shadowBlur = 14;
      ctx.fillStyle = isLightBg ? 'rgba(255, 255, 255, 0.94)' : 'rgba(7, 11, 22, 0.9)';
      ctx.strokeStyle = ann.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 12);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = isLightBg ? '#0F172A' : ann.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, boxX + boxW / 2, boxY + boxH / 2 + 1, boxW - 24);
      ctx.restore();
    }
  }
}
