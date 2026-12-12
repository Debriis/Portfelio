import { useEffect, useRef } from "react";
/** Dim star pattern stays behind the picture and follows the board camera. */
export function CrtTexture() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!, context = canvas.getContext('2d');
    if (!context) return;
    const root = canvas.parentElement!;
    const background = new Image();
    const tile = document.createElement('canvas');
    const draw = () => {
      if (root.classList.contains('gpu-active')) return;
      const width = canvas.clientWidth, height = canvas.clientHeight;
      const ratio = Math.min(devicePixelRatio, 2);
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (!background.naturalWidth) return;
      const world = root.querySelector<HTMLElement>('.board-world');
      const scale = world ? new DOMMatrixReadOnly(getComputedStyle(world).transform).a : 1;
      const bounds = root.getBoundingClientRect(), camera = world?.getBoundingClientRect();
      const tileWidth = 720 * scale, tileHeight = 1280 * scale;
      const stepX = tileWidth * .84, stepY = tileHeight * .84;
      const offsetX = camera ? (camera.left - bounds.left) % stepX : 0;
      const offsetY = camera ? (camera.top - bounds.top) % stepY : 0;
      context.globalAlpha = .075;
      for (let y = offsetY - 2 * stepY; y < height; y += stepY)
        for (let x = offsetX - 2 * stepX; x < width; x += stepX)
          context.drawImage(tile, x, y, tileWidth, tileHeight);
      context.globalAlpha = 1;
    };
    let frame = 0;
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; draw(); });
    };
    background.onload = () => {
      tile.width = background.naturalWidth; tile.height = background.naturalHeight;
      const mask = tile.getContext('2d');
      if (!mask) return;
      mask.drawImage(background, 0, 0);
      mask.globalCompositeOperation = 'destination-in';
      for (const vertical of [false, true]) {
        const fade = mask.createLinearGradient(0, 0, vertical ? 0 : tile.width, vertical ? tile.height : 0);
        fade.addColorStop(0, 'transparent'); fade.addColorStop(.16, '#000');
        fade.addColorStop(.84, '#000'); fade.addColorStop(1, 'transparent');
        mask.fillStyle = fade; mask.fillRect(0, 0, tile.width, tile.height);
      }
      schedule();
    };
    background.src = '/assets/star-background.png';
    const camera = new MutationObserver(schedule);
    camera.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style'] });
    const observer = new ResizeObserver(schedule); observer.observe(canvas);
    return () => { background.onload = null; observer.disconnect(); camera.disconnect(); cancelAnimationFrame(frame); };
  }, []);
  return <canvas ref={ref} className="crt-texture" aria-hidden="true" />;
}
