import { useEffect, useRef } from "react";
/** Fallback dots follow the board camera; the surrounding glass remains fixed. */
export function CrtTexture() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!,
      context = canvas.getContext("2d");
    if (!context) return;
    const root = canvas.parentElement!;
    const draw = () => {
      if (root.classList.contains('gpu-active')) return;
      const world = root.querySelector<HTMLElement>('.board-world');
      const width = canvas.clientWidth,
        height = canvas.clientHeight;
      const ratio = Math.min(devicePixelRatio, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const scale = world ? new DOMMatrixReadOnly(getComputedStyle(world).transform).a : 1;
      const rootRect = root.getBoundingClientRect(), worldRect = world?.getBoundingClientRect();
      const step = Math.max(8, width / 150) * scale;
      const offsetX = worldRect ? (worldRect.left - rootRect.left) % step : 0;
      const offsetY = worldRect ? (worldRect.top - rootRect.top) % step : 0;
      for (let y = -step + offsetY; y < height + step; y += step)
        for (let x = -step + offsetX; x < width + step; x += step) {
          const nx = (x - width / 2) / (width / 2),
            ny = (y - height / 2) / (height / 2);
          const px = width / 2 + (x - width / 2) * (1 + 0.035 * ny * ny),
            py = height / 2 + (y - height / 2) * (1 + 0.045 * nx * nx);
          context.fillStyle = "rgba(170,170,170,.22)";
          context.fillRect(px, py, scale, scale);
          context.fillStyle = "rgba(45,110,200,.10)";
          context.fillRect(px + 0.7 * scale, py, scale, scale);
        }
      let seed = 947;
      for (let i = 0; i < (width * height) / 100; i++) {
        seed = (seed * 16807) % 2147483647;
        const x = (seed / 2147483647) * width;
        seed = (seed * 16807) % 2147483647;
        context.fillStyle = "rgba(255,255,255,.035)";
        context.fillRect(x, (seed / 2147483647) * height, 0.7, 0.7);
      }
    };
    let frame = 0;
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; draw(); });
    };
    const camera = new MutationObserver(schedule);
    // The board can mount after the API finishes loading.
    camera.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style'] });
    const observer = new ResizeObserver(schedule);
    observer.observe(canvas);
    return () => { observer.disconnect(); camera.disconnect(); cancelAnimationFrame(frame); };
  }, []);
  return <canvas ref={ref} className="crt-texture" aria-hidden="true" />;
}
