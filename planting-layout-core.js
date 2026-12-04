export const MAX_PLANTS = 10000;

const fits = (length, pitch, offset = 0) =>
  Math.max(0, 1 + Math.floor(length / pitch - offset + 1e-9));

export function calculateLayout({width, height, margin, staggered, count, pitchX, pitchY}) {
  if (![width, height].every(value => Number.isFinite(value) && value > 0) ||
      !Number.isFinite(margin) || margin < 0 || 2 * margin >= Math.min(width, height)) {
    throw new Error('縦・横の寸法を入力し、離隔は短い辺の半分未満にしてください。');
  }

  const usableX = width - 2 * margin;
  const usableY = height - 2 * margin;
  let lengths;
  let offsets;

  if (count === undefined) {
    if (![pitchX, pitchY].every(value => Number.isFinite(value) && value > 0)) {
      throw new Error('縦・横の株間には、0より大きい値を入力してください。');
    }
    const full = fits(usableX, pitchX);
    const shifted = staggered ? fits(usableX, pitchX, 0.5) : full;
    const rows = shifted ? fits(usableY, pitchY) : 1;
    const total = Math.ceil(rows / 2) * full + Math.floor(rows / 2) * shifted;
    if (total > MAX_PLANTS) throw new Error('株数が10,000株を超えます。株間を広げてください。');
    lengths = Array.from({length: rows}, (_, row) => row % 2 ? shifted : full);
    offsets = lengths.map((_, row) => staggered && row % 2 ? 0.5 : 0);
  } else {
    if (!Number.isInteger(count) || count < 1 || count > MAX_PLANTS) {
      throw new Error('株数を1〜10,000の整数で入力してください。');
    }

    let best;
    for (let rows = 1; rows <= count; rows++) {
      const cols = Math.ceil(count / rows);
      const extras = count % rows;
      const inset = staggered && rows > 1 && (extras === 0 || extras > Math.ceil(rows / 2)) ? 0.5 : 0;
      const span = cols - 1 + inset;
      const dx = span ? usableX / span : Infinity;
      const dy = rows > 1 ? usableY / (rows - 1) : Infinity;
      const spacing = Math.min(dx, staggered && rows > 1 ? Math.hypot(dx / 2, dy) : dy,
        staggered && rows > 2 ? dy * 2 : dy);
      if (!best || spacing > best.spacing ||
          (spacing === best.spacing && Math.min(dx, dy) > Math.min(best.dx, best.dy))) {
        best = {rows, cols, extras, spacing, dx, dy};
      }
    }

    const {rows, cols, extras} = best;
    const rowOrder = Array.from({length: rows}, (_, row) => row);
    // Prefer the unshifted rows for extra plants, then spread them along the bed.
    const extraRows = new Set();
    if (extras) {
      const groups = staggered ? [rowOrder.filter(row => row % 2 === 0),
        rowOrder.filter(row => row % 2 === 1)] : [rowOrder];
      let remaining = extras;
      for (const group of groups) {
        const take = Math.min(remaining, group.length);
        for (let i = 0; i < take; i++) extraRows.add(group[Math.floor((i + 0.5) * group.length / take)]);
        remaining -= take;
      }
    }

    lengths = rowOrder.map(row => extras && !extraRows.has(row) ? cols - 1 : cols);
    offsets = rowOrder.map(row => staggered && row % 2 ? 0.5 : 0);
    // Keep shorter rows inside the same lattice while centering the occupied area.
    const last = Math.max(...lengths.map((length, row) => offsets[row] + length - 1));
    pitchX = last ? usableX / last : 0;
    pitchY = rows > 1 ? usableY / (rows - 1) : 0;
  }

  const spanX = Math.max(...lengths.map((length, row) => offsets[row] + length - 1)) * pitchX;
  const spanY = (lengths.length - 1) * pitchY;
  const left = (width - spanX) / 2;
  const top = (height - spanY) / 2;
  const points = lengths.flatMap((length, row) => Array.from({length}, (_, col) => ({
    x: left + (col + offsets[row]) * pitchX,
    y: top + row * pitchY
  })));

  return {width, height, margin, staggered, points, rows: lengths.length,
    pitchX: Math.max(...lengths) > 1 || spanX > 0 ? pitchX : null,
    pitchY: lengths.length > 1 ? pitchY : null};
}
