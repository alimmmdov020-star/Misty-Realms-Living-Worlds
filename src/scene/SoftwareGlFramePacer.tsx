import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

/**
 * Software-WebGL (SwiftShader / headless Chromium) on-demand frame pacer.
 * Inactive on real hardware GPUs (`enabled === false`).
 *
 * Uses a true `afterDraw` scheduling model: the next frame is ONLY scheduled
 * AFTER the previous frame finishes drawing inside `useFrame`, leaving generous
 * idle gaps (`idleGapMs`) so the browser main thread & screenshot pipeline stay
 * responsive, while kicking immediately on pointer/keyboard/wheel interaction.
 */
export function SoftwareGlFramePacer({
  enabled,
  idleGapMs = 240,
}: {
  enabled: boolean;
  idleGapMs?: number;
}) {
  const invalidate = useThree((s) => s.invalidate);
  const timerRef = useRef<number | null>(null);
  const disposedRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    disposedRef.current = false;

    const kickNow = () => {
      if (disposedRef.current) return;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      invalidate();
    };

    // Kick initial paint immediately
    kickNow();

    window.addEventListener('pointerdown', kickNow, { passive: true });
    window.addEventListener('keydown', kickNow, { passive: true });
    window.addEventListener('wheel', kickNow, { passive: true });
    window.addEventListener('resize', kickNow, { passive: true });

    return () => {
      disposedRef.current = true;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      window.removeEventListener('pointerdown', kickNow);
      window.removeEventListener('keydown', kickNow);
      window.removeEventListener('wheel', kickNow);
      window.removeEventListener('resize', kickNow);
    };
  }, [enabled, invalidate]);

  useFrame(() => {
    if (!enabled || disposedRef.current) return;
    if (timerRef.current !== null) return;
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      if (!disposedRef.current) invalidate();
    }, idleGapMs);
  });

  return null;
}
