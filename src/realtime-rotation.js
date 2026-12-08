export const VERCEL_SOCKET_ROTATION_MS = 240_000;
export const VERCEL_SOCKET_ROTATION_RETRY_MS = 1_500;
export const VERCEL_SOCKET_FORCE_ROTATION_MS = 285_000;

export function decideSocketRotation(now, rotationDeadline, forceDeadline, transcriptActive) {
  if (now < rotationDeadline) {
    return { action: 'wait', delayMs: rotationDeadline - now };
  }
  if (transcriptActive && now < forceDeadline) {
    return { action: 'wait', delayMs: Math.min(VERCEL_SOCKET_ROTATION_RETRY_MS, forceDeadline - now) };
  }
  return { action: 'rotate', delayMs: 0 };
}
