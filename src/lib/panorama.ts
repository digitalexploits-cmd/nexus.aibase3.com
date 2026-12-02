export const PAN_STEP = 0.18;
export const clampPan = (position: number) => Math.min(1, Math.max(0, position));
export function panoramaSize(width: number, height: number, aspect: number) {
  const worldHeight = Math.max(height * 1.35, width * 1.35 / aspect);
  return { width: worldHeight * aspect, height: worldHeight };
}
