/** One monotonic clock per scene keeps the original CSS delays in order. */
export function advanceScene(previous: number, scrollProgress: number): number {
  return Math.max(previous, Math.max(0, Math.min(1, scrollProgress)));
}

export function sequenceTime(progress: number, duration: number): number {
  return Math.max(0, Math.min(1, progress)) * duration;
}

export function counterAt(time: number, to: number, delay: number, duration: number): number {
  const progress = Math.max(0, Math.min(1, (time - delay * 1000) / Math.max(1, duration * 1000)));
  return Math.round(to * (1 - (1 - progress) ** 3));
}
