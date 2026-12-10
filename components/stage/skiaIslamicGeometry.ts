import { Skia } from '@shopify/react-native-skia';

export const WELCOME_CREST_SVG =
  'M 48 8 L 57 30 L 80 24 L 66 44 L 88 54 L 64 60 L 74 82 L 48 70 L 22 82 L 32 60 L 8 54 L 30 44 L 16 24 L 39 30 Z ' +
  'M 48 22 C 62 30 66 44 66 58 L 30 58 C 30 44 34 30 48 22 Z';

export function buildMashrabiyaLattice(w: number, groundY: number) {
  const segs: string[] = [];
  const cell = Math.max(24, Math.min(34, w / 11));
  const half = cell * 0.5;
  const d = (half / Math.max(0.5, Math.tan((64 * Math.PI) / 180))) * 0.48;
  const cols = Math.ceil(w / cell);
  const maxY = groundY * 0.43;
  for (let r = 0; r * cell < maxY; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = c * cell + half; const cy = r * cell + half;
      const dx = Math.abs(cx - w * 0.5) / (w * 0.5);
      if (cy > maxY * (0.36 + dx * 0.65)) continue;
      segs.push(`M ${cx} ${cy - half} L ${cx + d} ${cy - d} L ${cx + half} ${cy} L ${cx + d} ${cy + d} L ${cx} ${cy + half} L ${cx - d} ${cy + d} L ${cx - half} ${cy} L ${cx - d} ${cy - d} Z`);
    }
  }
  return Skia.Path.MakeFromSVGString(segs.join(' '));
}

export function buildArchAndLandscape(w: number, h: number, groundY: number) {
  const span = w * 0.92; const u = span / 10; const left = (w - span) * 0.5; const right = left + span;
  const springY = groundY * 0.42; const apexY = Math.max(14, springY - span * 0.43);
  const innerRim = `M ${left} ${groundY * 0.58} L ${left} ${springY} Q ${left + u * 1.4} ${apexY + u * 1.3} ${w * 0.5} ${apexY} Q ${right - u * 1.4} ${apexY + u * 1.3} ${right} ${springY} L ${right} ${groundY * 0.58}`;
  const spandrelFrame = Skia.Path.MakeFromSVGString(`M 0 0 H ${w} V ${groundY * 0.6} H ${right} L ${right} ${springY} Q ${right - u * 1.4} ${apexY + u * 1.3} ${w * 0.5} ${apexY} Q ${left + u * 1.4} ${apexY + u * 1.3} ${left} ${springY} L ${left} ${groundY * 0.6} H 0 Z`);
  const lx = w * 0.24; const ly = groundY - 84;
  const lanternCage = Skia.Path.MakeFromSVGString(`M ${lx - 7} ${ly - 20} Q ${lx} ${ly - 30} ${lx + 7} ${ly - 20} L ${lx + 14} ${ly - 12} L ${lx + 11} ${ly + 10} L ${lx} ${ly + 20} L ${lx - 11} ${ly + 10} L ${lx - 14} ${ly - 12} Z`);
  const lanternRibs = Skia.Path.MakeFromSVGString(`M ${lx} ${ly - 28} L ${lx} ${ly + 20} M ${lx - 12} ${ly - 12} L ${lx + 12} ${ly - 12} M ${lx - 10} ${ly + 8} L ${lx + 10} ${ly + 8}`);
  const ridgeFar = Skia.Path.MakeFromSVGString(`M 0 ${groundY - 22} Q ${w * 0.22} ${groundY - 76} ${w * 0.48} ${groundY - 36} Q ${w * 0.76} ${groundY - 84} ${w} ${groundY - 34} L ${w} ${h} L 0 ${h} Z`);
  const ridgeMid = Skia.Path.MakeFromSVGString(`M 0 ${groundY - 6} Q ${w * 0.28} ${groundY - 42} ${w * 0.58} ${groundY - 12} Q ${w * 0.84} ${groundY - 34} ${w} ${groundY - 16} L ${w} ${h} L 0 ${h} Z`);
  const hillFront = Skia.Path.MakeFromSVGString(`M 0 ${groundY + 10} Q ${w * 0.32} ${groundY - 10} ${w * 0.66} ${groundY + 8} T ${w} ${groundY + 2} L ${w} ${h} L 0 ${h} Z`);
  const stream = Skia.Path.MakeFromSVGString(`M ${w * 0.34} ${groundY + 6} Q ${w * 0.22} ${groundY + 48} ${w * 0.32} ${groundY + 98} Q ${w * 0.42} ${groundY + 158} ${w * 0.24} ${h} L ${w * 0.03} ${h} Q ${w * 0.22} ${groundY + 140} ${w * 0.18} ${groundY + 76} Q ${w * 0.16} ${groundY + 38} ${w * 0.30} ${groundY + 6} Z`);
  return { spandrelFrame, archHighlight: Skia.Path.MakeFromSVGString(innerRim), mashrabiya: buildMashrabiyaLattice(w, groundY), lanternCage, lanternRibs, ridgeFar, ridgeMid, hillFront, stream };
}
