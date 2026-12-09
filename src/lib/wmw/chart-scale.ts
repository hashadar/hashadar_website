/** Shared nice tick generation for WMW SVG charts. */

export function niceTicks(min: number, max: number, count = 4): number[] {
  if (min === max) {
    const pad = Math.abs(min) || 1;
    return [min - pad, min, min + pad];
  }
  const span = max - min;
  const step = span / count;
  const magnitude = 10 ** Math.floor(Math.log10(Math.abs(step) || 1));
  const niceStep = Math.ceil(step / magnitude) * magnitude;
  const niceMin = Math.floor(min / niceStep) * niceStep;
  const ticks: number[] = [];
  for (let value = niceMin; value <= max + niceStep * 0.01; value += niceStep) {
    ticks.push(value);
  }
  if (!ticks.includes(0) && min < 0 && max > 0) {
    ticks.push(0);
    ticks.sort((a, b) => a - b);
  }
  return ticks.length ? ticks : [min, max];
}

/** Nice ticks that always span [min, max] (niceTicks can stop short of max). */
export function coverTicks(min: number, max: number, count = 4): number[] {
  const ticks = niceTicks(min, max, count);
  if (ticks.length < 2) return ticks;
  const step = ticks[1]! - ticks[0]!;
  if (step <= 0) return ticks;
  while (ticks[ticks.length - 1]! < max - step * 1e-9) {
    ticks.push(ticks[ticks.length - 1]! + step);
  }
  while (ticks[0]! > min + step * 1e-9) {
    ticks.unshift(ticks[0]! - step);
  }
  return ticks;
}
