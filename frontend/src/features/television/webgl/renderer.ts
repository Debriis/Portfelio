import { crtSettings } from "../../../animations/settings";
import {
  sceneVertex,
  sceneFragment,
  glassVertex,
  glassFragment,
} from "./shaders";
type Tex = {
  frame?: number;
  texture: WebGLTexture;
  width: number;
  height: number;
  source: string;
};
type MediaSource = HTMLImageElement | HTMLVideoElement | HTMLCanvasElement;
function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const shaders = [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const;
  const compiled = shaders.map(([type, source]) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const error = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw Error(error || "Shader compilation failed");
    }
    return shader;
  });
  const result = gl.createProgram()!;
  compiled.forEach((shader) => gl.attachShader(result, shader));
  gl.linkProgram(result);
  compiled.forEach((shader) => gl.deleteShader(shader));
  if (!gl.getProgramParameter(result, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(result) || "Shader linking failed");
  return result;
}
export function createCrtRenderer(
  canvas: HTMLCanvasElement,
  root: HTMLElement,
) {
  const context = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "default",
  });
  if (!context) return null;
  const gl: WebGL2RenderingContext = context;
  const scene = program(gl, sceneVertex, sceneFragment),
    glass = program(gl, glassVertex, glassFragment);
  const buffer = gl.createBuffer()!,
    framebuffer = gl.createFramebuffer()!,
    frameTexture = gl.createTexture()!;
  const vaoScene = gl.createVertexArray()!,
    vaoGlass = gl.createVertexArray()!;
  const textures = new Map<MediaSource, Tex>();
  const connectIcons = new Map<SVGSVGElement, HTMLImageElement>();
  const line = document.createElement('canvas');
  line.width = line.height = 1;
  const lineContext = line.getContext('2d')!;
  lineContext.fillStyle = '#fff';
  lineContext.fillRect(0, 0, 1, 1);
  const textTextures = new Map<HTMLElement, { key: string; tex: Tex }>();
  const background = new Image();
  background.src = '/assets/star-background.png';
  let width = 0, height = 0;
  const locations = (p: WebGLProgram, names: string[]) =>
    Object.fromEntries(
      names.map((name) => [name, gl.getUniformLocation(p, name)]),
    );
  const s = locations(scene, [
    "uRect",
    "uSize",
    "uCrop",
    "uRectSize",
    "uRadius",
    "uFocus",
    "uOpacity",
    "uFeather",
    "uBottomFade",
    "uImage",
  ]);
  const g = locations(glass, [
    "uScene",
    "uResolution",
    "uPull",
    "uDotCamera",
    "uTime",
    "uCurvature",
    "uChroma",
    "uSideFringe",
    "uSideBand",
    "uScan",
    "uGrain",
  ]);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]),
    gl.STATIC_DRAW,
  );
  for (const [vao, p] of [
    [vaoScene, scene],
    [vaoGlass, glass],
  ] as const) {
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const at = gl.getAttribLocation(p, "aPoint");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  }
  function bindTexture(texture: WebGLTexture) {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  function textureFor(image: MediaSource) {
    const video = image instanceof HTMLVideoElement;
    const live = image instanceof HTMLCanvasElement;
    const iw = live ? image.width : video ? image.videoWidth : image.naturalWidth;
    const ih = live ? image.height : video ? image.videoHeight : image.naturalHeight;
    if (!iw || (!live && (video ? image.readyState < 2 || !!image.error : !image.complete))) return null;
    const source = live ? 'live-canvas' : image.currentSrc || image.src,
      old = textures.get(image);
    if (old?.source === source) {
      if (live || (video && old.frame !== image.currentTime)) {
        gl.bindTexture(gl.TEXTURE_2D, old.texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        old.frame = video ? image.currentTime : undefined;
        old.width = iw; old.height = ih;
      }
      return old;
    }
    if (old) gl.deleteTexture(old.texture);
    const texture = gl.createTexture()!;
    bindTexture(texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    let pixels: TexImageSource = image;
    if (source.split("?")[0].endsWith(".svg")) {
      const raster = document.createElement("canvas");
      raster.width = iw;
      raster.height = ih;
      raster
        .getContext("2d")!
        .drawImage(image, 0, 0, raster.width, raster.height);
      pixels = raster;
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    const tex = {
      texture,
      width: iw,
      height: ih,
      source,
      frame: video ? image.currentTime : undefined,
    };
    textures.set(image, tex);
    return tex;
  }
  function resize() {
    const w = root.clientWidth,
      h = root.clientHeight;
    if (!w || !h) return false;
    const dpr = Math.min(
      devicePixelRatio,
      crtSettings.maxDpr,
      Math.sqrt(crtSettings.maxPixels / (w * h)),
    );
    const rw = Math.round(w * dpr),
      rh = Math.round(h * dpr);
    if (rw !== width || rh !== height) {
      width = rw;
      height = rh;
      canvas.width = rw;
      canvas.height = rh;
      bindTexture(frameTexture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        rw,
        rh,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null,
      );
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        frameTexture,
        0,
      );
    }
    return true;
  }
  function quad(
    tex: Tex,
    x: number,
    y: number,
    w: number,
    h: number,
    crop: [number, number, number, number] = [0, 0, 1, 1],
    radius = 0,
    focus = false,
    opacity = 1,
    feather = 0,
    bottomFade = 0,
  ) {
    if (w <= 0 || h <= 0) return;
    gl.bindTexture(gl.TEXTURE_2D, tex.texture);
    gl.uniform4f(s.uRect, x, y, w, h);
    gl.uniform4f(s.uCrop, ...crop);
    gl.uniform2f(s.uRectSize, w, h);
    gl.uniform1f(s.uRadius, radius);
    gl.uniform1f(s.uFocus, focus ? 1 : 0);
    gl.uniform1f(s.uOpacity, opacity);
    gl.uniform1f(s.uFeather, feather);
    gl.uniform1f(s.uBottomFade, bottomFade);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  function drawGameText(node: HTMLElement, rootRect: DOMRect, sx: number, sy: number, opacity: number) {
    const rect = node.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const style = getComputedStyle(node);
    const rawText = node.textContent || '';
    const text = style.textTransform === 'uppercase' ? rawText.toUpperCase() : rawText;
    const fontReady = document.fonts.check(`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`, text);
    const key = [text, style.font, fontReady, style.color, rect.width.toFixed(1), rect.height.toFixed(1)].join('/');
    let cached = textTextures.get(node);
    if (cached?.key !== key) {
      const surface = document.createElement('canvas');
      surface.width = Math.ceil(rect.width * 2);
      surface.height = Math.ceil(rect.height * 2);
      const ctx = surface.getContext('2d')!;
      ctx.scale(surface.width / node.offsetWidth, surface.height / node.offsetHeight);
      ctx.font = style.font;
      ctx.fillStyle = style.color;
      ctx.textBaseline = 'middle';
      const alignedLeft = !!node.closest('.connect-view');
      ctx.textAlign = alignedLeft ? 'left' : 'center';
      const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.3;
      // Reuse browser line breaks, including hyphens and em dashes. Independent
      // canvas word wrapping can add a line and clip the first/last text row.
      const lines: string[] = [];
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      let leaf: Node | null, previousTop = -Infinity;
      while ((leaf = walker.nextNode())) {
        const value = leaf.textContent || '';
        for (let i = 0; i < value.length; i++) {
          range.setStart(leaf, i); range.setEnd(leaf, i + 1);
          const glyph = range.getBoundingClientRect();
          if (!glyph.height) continue;
          if (Math.abs(glyph.top - previousTop) > .5) {
            lines.push(''); previousTop = glyph.top;
          }
          lines[lines.length - 1] += value[i];
        }
      }
      const top = (node.offsetHeight - lines.length * lineHeight) / 2;
      lines.forEach((line, index) => {
        const value = style.textTransform === 'uppercase' ? line.trim().toUpperCase() : line.trim();
        const x = alignedLeft ? 0 : node.offsetWidth / 2, y = top + lineHeight * (index + .5);
        if (node.matches('h2,.board-item-description')) {
          ctx.strokeStyle = '#080808';
          ctx.lineWidth = node.matches('h2') ? 2 : 1;
          ctx.lineJoin = 'round';
          ctx.strokeText(value, x, y);
        }
        ctx.fillText(value, x, y);
      });
      const texture = cached?.tex.texture || gl.createTexture()!;
      bindTexture(texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, surface);
      cached = { key, tex: { texture, width: surface.width, height: surface.height, source: key } };
      textTextures.set(node, cached);
    }
    quad(cached.tex, (rect.left - rootRect.left) * sx, (rect.top - rootRect.top) * sy,
      rect.width * sx, rect.height * sy, [0, 0, 1, 1], 0, false, opacity);
  }
  return {
    render(time: number) {
      if (!resize()) return;
      const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
      const w = root.clientWidth,
        h = root.clientHeight,
        r = root.getBoundingClientRect(),
        sx = w / r.width,
        sy = h / r.height;
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.viewport(0, 0, width, height);
      const connect = root.matches('.connect-view');
      gl.clearColor(0, 0, 0, connect ? 1 : 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(scene);
      gl.bindVertexArray(vaoScene);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(s.uImage, 0);
      gl.uniform2f(s.uSize, w, h);
      if (connect) {
        const drawAt = (media: MediaSource, node: Element, bottomFade = 0) => {
          const tex = textureFor(media);
          if (!tex) return;
          const box = node.getBoundingClientRect();
          quad(tex, (box.left - r.left) * sx, (box.top - r.top) * sy,
            box.width * sx, box.height * sy, [0, 0, 1, 1], 0, false, 1, 0, bottomFade);
        };
        const portrait = root.querySelector<HTMLElement>('.halftone-reveal');
        const live = portrait?.dataset.ready === 'true' &&
          !matchMedia('(prefers-reduced-motion:reduce)').matches;
        const media = portrait?.querySelector<HTMLCanvasElement | HTMLImageElement>(
          live ? '.halftone-reveal-canvas' : '.halftone-reveal-fallback');
        if (media) {
          if (live) drawAt(media, media, 1);
          else {
            // Fallback photos retain their contain fit, rather than stretching.
            const tex = textureFor(media);
            if (tex) {
              const box = media.getBoundingClientRect();
              const scale = Math.min(box.width / tex.width, box.height / tex.height);
              const pw = tex.width * scale, ph = tex.height * scale;
              quad(tex, (box.left - r.left + (box.width - pw) / 2) * sx,
                (box.top - r.top + (box.height - ph) / 2) * sy, pw * sx, ph * sy,
                [0, 0, 1, 1], 0, false, 1, 0, 1);
            }
          }
        }
        for (const svg of root.querySelectorAll<SVGSVGElement>('.connect-icon')) {
          let icon = connectIcons.get(svg);
          if (!icon) {
            const copy = svg.cloneNode(true) as SVGSVGElement;
            copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
            copy.setAttribute('width', '64'); copy.setAttribute('height', '64');
            icon = new Image();
            icon.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
            connectIcons.set(svg, icon);
          }
          drawAt(icon, svg);
        }
        for (const text of root.querySelectorAll<HTMLElement>('[data-crt-text]'))
          drawGameText(text, r, sx, sy, 1);
        const lineTex = textureFor(line)!;
        for (const link of root.querySelectorAll<HTMLElement>('.connect-destinations a')) {
          const box = link.getBoundingClientRect();
          quad(lineTex, (box.left - r.left) * sx, (box.bottom - r.top - 1) * sy,
            box.width * sx, sy, [0, 0, 1, 1], 0, false, .19);
        }
        const focused = root.querySelector<HTMLElement>(':focus-visible');
        if (focused && focused !== root) {
          const box = focused.getBoundingClientRect();
          for (const [x, y, fw, fh] of [[box.left - 3, box.top - 3, box.width + 6, 2],
            [box.left - 3, box.bottom + 1, box.width + 6, 2],
            [box.left - 3, box.top - 3, 2, box.height + 6],
            [box.right + 1, box.top - 3, 2, box.height + 6]])
            quad(lineTex, (x - r.left) * sx, (y - r.top) * sy, fw * sx, fh * sy, [0, 0, 1, 1], 0, true);
        }
      } else {
      const backgroundWorld = root.querySelector<HTMLElement>('.board-world');
      const backgroundRect = backgroundWorld?.getBoundingClientRect();
      const backgroundScale = backgroundWorld ? new DOMMatrixReadOnly(getComputedStyle(backgroundWorld).transform).a : 1;
      const tileWidth = 720 * backgroundScale, tileHeight = 1280 * backgroundScale;
      const stepX = tileWidth * .84, stepY = tileHeight * .84;
      const offsetX = backgroundRect ? (backgroundRect.left - r.left) * sx % stepX : 0;
      const offsetY = backgroundRect ? (backgroundRect.top - r.top) * sy % stepY : 0;
      const backgroundTex = textureFor(background);
      if (backgroundTex) {
        for (let y = offsetY - 2 * stepY; y < h; y += stepY)
          for (let x = offsetX - 2 * stepX; x < w; x += stepX)
            quad(backgroundTex, x, y, tileWidth, tileHeight, [0, 0, 1, 1], 0, false, .075, .16);
      }
      const images = root.matches(".identity-scene")
        ? root.querySelectorAll<HTMLImageElement>(".studio-artwork")
        : root.querySelectorAll<HTMLImageElement | HTMLVideoElement>(
            ".board img,.board video,.identity-boot img",
          );
      const present = new Set<MediaSource>(images);
      present.add(background);
      for (const [image, tex] of textures)
        if (!present.has(image)) {
          gl.deleteTexture(tex.texture);
          textures.delete(image);
        }
      const focusedGame = root.querySelector('.board[data-game-focused]');
      for (const image of images) {
        if (focusedGame && !image.closest('.board-item[data-selected="true"]')) continue;
        const tex = textureFor(image);
        if (!tex) continue;
        const box = image.getBoundingClientRect();
        if (
          box.right < r.left ||
          box.left > r.right ||
          box.bottom < r.top ||
          box.top > r.bottom
        )
          continue;
        let x = (box.left - r.left) * sx,
          y = (box.top - r.top) * sy,
          rw = box.width * sx,
          rh = box.height * sy;
        const fit = getComputedStyle(image).objectFit,
          position = getComputedStyle(image)
            .objectPosition.split(" ")
            .map((v) => parseFloat(v) / 100);
        let crop: [number, number, number, number] = [0, 0, 1, 1];
        const ratio = rw / rh,
          natural = tex.width / tex.height;
        if (fit === 'contain') {
          if (natural > ratio) {
            const height = rw / natural;
            y += (rh - height) * (position[1] ?? .5);
            rh = height;
          } else {
            const width = rh * natural;
            x += (rw - width) * (position[0] ?? .5);
            rw = width;
          }
        }
        if (fit === "cover") {
          if (natural > ratio) {
            const span = ratio / natural;
            crop = [(1 - span) * (position[0] || 0.5), 0, span, 1];
          } else {
            const span = natural / ratio;
            crop = [0, (1 - span) * (position[1] || 0.5), 1, span];
          }
        }
        const button = image.closest("button"),
          focus = !!button?.matches(":focus-visible") &&
            (!image.classList.contains('project-phone') || image.matches(':last-child'));
        const radiusStyle = button ? getComputedStyle(button).borderTopLeftRadius : '0';
        const radius = image.classList.contains('project-phone') ? 0 :
          radiusStyle.endsWith('%') ? Math.min(rw, rh) * parseFloat(radiusStyle) / 100 :
          parseFloat(radiusStyle) * (button ? button.getBoundingClientRect().width / button.offsetWidth : 1);
        quad(
          tex,
          x,
          y,
          rw,
          rh,
          crop,
          radius,
          focus,
        );
      }
      for (const [node, cached] of textTextures) {
        if (!node.isConnected) { gl.deleteTexture(cached.tex.texture); textTextures.delete(node); }
      }
      for (const text of root.querySelectorAll<HTMLElement>('.board [data-crt-text]')) {
        const item = text.closest('.board-item');
        if (focusedGame && item && !item.matches('[data-selected="true"]')) continue;
        let opacity = 1;
        for (let node: HTMLElement | null = text; node && node !== root; node = node.parentElement) {
          // The identity's DOM is intentionally transparent while its GPU copy is visible.
          if (node === item) break;
          const style = getComputedStyle(node);
          if (style.display === 'none' || style.visibility === 'hidden') { opacity = 0; break; }
          opacity *= Number(style.opacity);
          // Above the item, GPU-specific DOM hiding does not represent scene opacity.
        }
        if (opacity > .001) drawGameText(text, r, sx, sy, opacity);
      }
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      gl.disable(gl.BLEND);
      gl.useProgram(glass);
      gl.bindVertexArray(vaoGlass);
      gl.bindTexture(gl.TEXTURE_2D, frameTexture);
      gl.uniform1i(g.uScene, 0);
      gl.uniform2f(g.uResolution, w, h);
      gl.uniform1f(g.uTime, time / 1000);
      const board = root.querySelector<HTMLElement>(".board");
      const world = board?.querySelector<HTMLElement>('.board-world');
      const worldRect = world?.getBoundingClientRect();
      const worldScale = world ? new DOMMatrixReadOnly(getComputedStyle(world).transform).a : 1;
      const dotX = worldRect ? (worldRect.left - r.left) * sx : 0;
      const dotY = worldRect ? (worldRect.top - r.top) * sy : 0;
      gl.uniform3f(g.uDotCamera, dotX, dotY, worldScale);
      canvas.dataset.dotCamera = `${dotX.toFixed(2)},${dotY.toFixed(2)},${worldScale.toFixed(3)}`;
      gl.uniform2f(
        g.uPull,
        reduced ? 0 : Number(board?.style.getPropertyValue("--pull-x") || 0),
        reduced ? 0 : Number(board?.style.getPropertyValue("--pull-y") || 0),
      );
      gl.uniform1f(g.uCurvature, crtSettings.curvature);
      gl.uniform1f(g.uChroma, reduced ? 0.0003 : crtSettings.chroma);
      gl.uniform1f(g.uSideFringe, reduced ? 0 : crtSettings.sideFringe);
      // Widen both horizontal bands on the narrow connect stage, where the
      // portrait and links sit farther inside the glass than board previews.
      const mobileConnect = connect && w <= 700;
      gl.uniform2f(g.uSideBand, mobileConnect ? .35 : .56, mobileConnect ? .90 : .98);
      canvas.dataset.sideFringeBand = mobileConnect ? 'mobile-balanced' : 'standard';
      gl.uniform1f(g.uScan, reduced ? 0.025 : crtSettings.scanlines);
      gl.uniform1f(g.uGrain, reduced ? 0 : crtSettings.grain);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      canvas.dataset.gpuError = String(gl.getError());
    },
    dispose() {
      textures.forEach((t) => gl.deleteTexture(t.texture));
      textTextures.forEach(({ tex }) => gl.deleteTexture(tex.texture));
      gl.deleteTexture(frameTexture);
      gl.deleteFramebuffer(framebuffer);
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vaoScene);
      gl.deleteVertexArray(vaoGlass);
      gl.deleteProgram(scene);
      gl.deleteProgram(glass);
    },
  };
}
