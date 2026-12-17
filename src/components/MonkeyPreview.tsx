import { useEffect, useRef } from 'react';
import { OutfitId } from '../game/outfits';
import { drawMonkeyPreview } from '../game/render/monkey';

/** Small canvas showing the monkey in an outfit (gently animated when `animate`). */
export function MonkeyPreview({
  outfit,
  size = 56,
  animate = false,
  dim = false,
}: {
  outfit: OutfitId;
  size?: number;
  animate?: boolean;
  dim?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const draw = (now: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawMonkeyPreview(ctx, size, size, outfit, now / 1000);
      if (animate) raf = requestAnimationFrame(draw);
    };
    draw(performance.now());
    return () => cancelAnimationFrame(raf);
  }, [outfit, size, animate]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ width: size, height: size, opacity: dim ? 0.35 : 1, filter: dim ? 'grayscale(1)' : undefined }}
    />
  );
}
