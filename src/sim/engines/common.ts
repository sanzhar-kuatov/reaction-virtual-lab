/** First-order approach to a plateau: y(t) = max · (1 − e^(−k·t)). */
export const firstOrder = (max: number, k: number, t: number) => max * (1 - Math.exp(-k * Math.max(0, t)));

export const round = (x: number, digits = 1) => {
  const f = 10 ** digits;
  return Math.round(x * f) / f;
};

/** Piecewise-linear interpolation over sorted [x, y] points (clamped). */
export function interpolate(points: [number, number][], x: number): number {
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x0, y0] = points[i - 1];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return points[points.length - 1][1];
}
