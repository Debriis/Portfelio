import { useEffect, useRef, useState } from "react";
import type {
  PointerEvent as ReactPointerEvent,
  MouseEvent,
  SetStateAction,
} from "react";
import {
  initialView,
  zoomAt,
  pinchView,
  passedDragThreshold,
  throughGlass,
  pressedView,
  frameBoardItem,
  wheelZoomFactor,
} from "./geometry";
import type { View, Point } from "./geometry";
import { motion } from "../../animations/settings";
import { requestFrames } from "../../animations/frameLoop";
import { cameraPhysics, coast, followCamera, rubberBand } from "./physics";
export function useBoard(resetKey: number) {
  const element = useRef<HTMLDivElement>(null),
    current = useRef<View>({ ...initialView }),
    target = useRef<View>({ ...initialView });
  const [view, publish] = useState(initialView);
  const [focusedGame, setFocusedGame] = useState<string | null>(null);
  const focusedGameRef = useRef<string | null>(null);
  const entryView = useRef<View | null>(null);
  function clearGame(restore = false) {
    if (!focusedGameRef.current) return;
    focusedGameRef.current = null;
    setFocusedGame(null);
    if (restore && entryView.current) setView(entryView.current);
    entryView.current = null;
    if (restore) element.current?.focus({ preventScroll: true });
  }
  function focusGame(button: HTMLButtonElement, reframe = false) {
    const node = element.current;
    const item = button.closest<HTMLElement>('.board-item');
    const world = node?.querySelector<HTMLElement>('.board-world');
    if (!node || !item || !world) return;
    if (!focusedGameRef.current) entryView.current = { ...current.current };
    const id = button.dataset.boardItemId!;
    if (focusedGameRef.current === id && !reframe) return;
    focusedGameRef.current = id;
    setFocusedGame(id);
    press.current.eligible = false;
    zoomOpenArmed.current = false;
    setView(frameBoardItem({ x: item.offsetLeft, y: item.offsetTop, width: item.offsetWidth, height: item.offsetHeight },
      { width: node.clientWidth, height: node.clientHeight, originX: world.offsetLeft, originY: world.offsetTop }));
  }
  const zoomOpenArmed = useRef(true);
  const pinchStart = useRef(1);
  const pinchPoint = useRef<Point | null>(null);
  // Only deliberate inward zoom can enter a board item. Dragging and press depth cannot.
  function zoomIntoItem(before: number, after: number, point: Point) {
    if (after < motion.projectRearmZoom) zoomOpenArmed.current = true;
    const node = element.current;
    if (!node || node.closest('[inert]') || !zoomOpenArmed.current ||
        after < motion.projectOpenZoom || after <= before) return;
    const card = Array.from(node.querySelectorAll<HTMLButtonElement>('.identity-trigger,.project-card')).find(button => {
      const rect = button.getBoundingClientRect();
      return point.x >= rect.left && point.x <= rect.right && point.y >= rect.top && point.y <= rect.bottom;
    });
    if (!card) return;
    if (card.dataset.boardItemId) {
      focusGame(card);
      return;
    }
    zoomOpenArmed.current = false;
    card.focus({ preventScroll: true });
    card.click();
  }
  const press = useRef({ scale: 1, eligible: false, anchor: { x: 0, y: 0 } });
  const pointers = useRef(new Map<number, Point>()),
    dragged = useRef(false),
    origin = useRef<Point | null>(null);
  const velocity = useRef<Point>({ x: 0, y: 0 }),
    raw = useRef<Point>({ x: 0, y: 0 }),
    lastMove = useRef(0),
    lastFrame = useRef(0),
    lastScale = useRef(100),
    cancel = useRef<(() => void) | null>(null);
  function limits() {
    let extentX = 0, extentY = 0;
    for (const item of element.current?.querySelectorAll<HTMLElement>('.board-item') || []) {
      extentX = Math.max(extentX, Math.abs(item.offsetLeft) + item.offsetWidth / 2);
      extentY = Math.max(extentY, Math.abs(item.offsetTop) + item.offsetHeight / 2);
    }
    return {
      x: Math.max(600, innerWidth * 1.3, extentX * target.current.scale + innerWidth / 2),
      y: Math.max(650, innerHeight * 1.4, extentY * target.current.scale + innerHeight / 2),
    };
  }
  function project(p: Point) {
    const glass = element.current?.closest(".crt-screen");
    return glass?.classList.contains("gpu-active")
      ? throughGlass(p, glass.getBoundingClientRect())
      : p;
  }
  function paint() {
    const node = element.current,
      world = node?.querySelector<HTMLElement>(".board-world");
    if (!node || !world) return;
    const v = current.current;
    const rendered = pressedView(v, press.current.anchor, press.current.scale);
    node.style.setProperty('--board-scale', String(rendered.scale));
    world.style.transform =
      "translate(" +
      rendered.x +
      "px," +
      rendered.y +
      "px) scale(" +
      rendered.scale +
      ")";
    node.style.setProperty(
      "--pull-x",
      String(
        pointers.current.size
          ? Math.max(-1, Math.min(1, (target.current.x - v.x) / 100))
          : 0,
      ),
    );
    node.style.setProperty(
      "--pull-y",
      String(
        pointers.current.size
          ? Math.max(-1, Math.min(1, (target.current.y - v.y) / 100))
          : 0,
      ),
    );
    if (Math.round(v.scale * 100) !== lastScale.current) {
      lastScale.current = Math.round(v.scale * 100);
      publish({ ...v });
    }
  }
  function animate(time: number) {
    const dt = lastFrame.current
      ? Math.min(0.035, (time - lastFrame.current) / 1000)
      : 1 / 60;
    lastFrame.current = time;
    const bounds = limits();
    const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
    const pressTarget =
      !reduced && press.current.eligible && pointers.current.size === 1
        ? motion.dragPressScale
        : 1;
    press.current.scale = reduced
      ? 1
      : press.current.scale +
        (pressTarget - press.current.scale) *
          (1 - Math.exp(-motion.dragPressFollow * dt));
    if (!pointers.current.size) {
      const flight = coast(velocity.current, dt);
      velocity.current = flight.velocity;
      target.current = {
        ...target.current,
        x: Math.max(
          -bounds.x,
          Math.min(bounds.x, target.current.x + flight.delta.x),
        ),
        y: Math.max(
          -bounds.y,
          Math.min(bounds.y, target.current.y + flight.delta.y),
        ),
      };
      if (Math.abs(target.current.x) >= bounds.x) velocity.current.x = 0;
      if (Math.abs(target.current.y) >= bounds.y) velocity.current.y = 0;
    }
    current.current = reduced
      ? { ...target.current }
      : followCamera(current.current, target.current, dt);
    paint();
    const error =
      Math.hypot(
        target.current.x - current.current.x,
        target.current.y - current.current.y,
      ) +
      Math.abs(target.current.scale - current.current.scale) * 1000 +
      Math.abs(pressTarget - press.current.scale) * 1000;
    const speed = Math.hypot(velocity.current.x, velocity.current.y);
    if (element.current)
      element.current.dataset.motion = pointers.current.size
        ? dragged.current
          ? "pulling"
          : "pressed"
        : speed > cameraPhysics.stopSpeed
          ? "coasting"
          : "settling";
    if (
      error < 0.05 &&
      (pointers.current.size || speed < cameraPhysics.stopSpeed)
    ) {
      current.current = { ...target.current };
      press.current.scale = pressTarget;
      velocity.current = { x: 0, y: 0 };
      paint();
      publish({ ...current.current });
      cancel.current = null;
      lastFrame.current = 0;
      if (element.current)
        element.current.dataset.motion = pointers.current.size
          ? "held"
          : "idle";
      return false;
    }
    return true;
  }
  function wake() {
    if (!cancel.current) {
      lastFrame.current = 0;
      cancel.current = requestFrames(animate, 0);
    }
  }
  function setView(action: SetStateAction<View>) {
    velocity.current = { x: 0, y: 0 };
    target.current =
      typeof action === "function" ? action(target.current) : action;
    wake();
  }
  function zoom(factor: number) {
    if (factor < 1) clearGame();
    const before = target.current.scale;
    setView((v) => zoomAt(v, { x: 0, y: 0 }, factor));
    const rect = element.current?.getBoundingClientRect();
    if (rect) zoomIntoItem(before, target.current.scale, project({x: rect.left + rect.width / 2, y: rect.top + rect.height / 2}));
  }
  useEffect(() => {
    cancel.current?.();
    cancel.current = null;
    pointers.current.clear();
    focusedGameRef.current = null;
    setFocusedGame(null);
    entryView.current = null;
    zoomOpenArmed.current = true;
    pinchPoint.current = null;
    press.current.scale = 1;
    press.current.eligible = false;
    current.current = { ...initialView };
    target.current = { ...initialView };
    velocity.current = { x: 0, y: 0 };
    paint();
    publish({ ...initialView });
    if (element.current) element.current.dataset.motion = "idle";
  }, [resetKey]);
  useEffect(() => {
    const node = element.current!;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      if (node.closest('[inert]')) return;
      if (focusedGameRef.current && e.deltaY < 0) return;
      if (e.deltaY > 0) clearGame();
      const before = target.current.scale;
      press.current.eligible = false;
      const r = node.getBoundingClientRect(),
        world = node.querySelector<HTMLElement>(".board-world")!,
        p = project({ x: e.clientX, y: e.clientY });
      setView((v) =>
        zoomAt(
          v,
          {
            x: p.x - r.left - world.offsetLeft,
            y: p.y - r.top - world.offsetTop,
          },
          wheelZoomFactor(e.deltaY, e.deltaMode),
        ),
      );
      zoomIntoItem(before, target.current.scale, p);
    };
    const stop = () => {
      pointers.current.clear();
      press.current.scale = 1;
      press.current.eligible = false;
      velocity.current = { x: 0, y: 0 };
      target.current = { ...current.current };
      cancel.current?.();
      cancel.current = null;
      lastFrame.current = 0;
      paint();
    };
    const visibility = () => {
      if (document.hidden) stop();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && focusedGameRef.current && !node.closest('[inert]')) {
        event.preventDefault();
        clearGame(true);
      }
    };
    const resize = () => {
      const id = focusedGameRef.current;
      if (!id) return;
      const button = node.querySelector<HTMLButtonElement>(`[data-board-item-id="${CSS.escape(id)}"]`);
      if (button) focusGame(button, true);
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(node);
    node.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("blur", stop);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener('keydown', escape);
    window.addEventListener('resize', resize);
    return () => {
      node.removeEventListener("wheel", wheel);
      window.removeEventListener("blur", stop);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener('keydown', escape);
      window.removeEventListener('resize', resize);
      resizeObserver.disconnect();
      cancel.current?.();
      cancel.current = null;
    };
  }, []);
  const down = (e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('[data-board-control]')) {
      dragged.current = false;
      return;
    }
    if (!pointers.current.size) {
      cancel.current?.();
      cancel.current = null;
      target.current = { ...current.current };
      raw.current = { x: current.current.x, y: current.current.y };
      velocity.current = { x: 0, y: 0 };
      origin.current = { x: e.clientX, y: e.clientY };
      dragged.current = false;
      lastMove.current = performance.now();
      const node = element.current!,
        r = node.getBoundingClientRect();
      const world = node.querySelector<HTMLElement>(".board-world")!;
      const p = project({ x: e.clientX, y: e.clientY });
      press.current.anchor = {
        x: p.x - r.left - world.offsetLeft,
        y: p.y - r.top - world.offsetTop,
      };
      press.current.eligible = e.pointerType !== "touch";
      pinchStart.current = target.current.scale;
      pinchPoint.current = null;
    }
    pointers.current.set(e.pointerId, project({ x: e.clientX, y: e.clientY }));
    if (pointers.current.size > 1) press.current.eligible = false;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    wake();
  };
  const move = (e: ReactPointerEvent) => {
    const old = pointers.current.get(e.pointerId);
    if (!old) return;
    const before = [...pointers.current.values()],
      now = project({ x: e.clientX, y: e.clientY });
    pointers.current.set(e.pointerId, now);
    if (
      origin.current &&
      passedDragThreshold(origin.current, { x: e.clientX, y: e.clientY })
    )
      dragged.current = true;
    if (pointers.current.size === 2) {
      dragged.current = true;
      velocity.current = { x: 0, y: 0 };
      const r = element.current!.getBoundingClientRect(),
        world = element.current!.querySelector<HTMLElement>(".board-world")!;
      const beforeScale = target.current.scale;
      target.current = pinchView(
        target.current,
        before,
        [...pointers.current.values()],
        { x: r.left + world.offsetLeft, y: r.top + world.offsetTop },
      );
      if (target.current.scale < beforeScale) clearGame();
      raw.current = { x: target.current.x, y: target.current.y };
      const points = [...pointers.current.values()];
      pinchPoint.current = { x: (points[0].x + points[1].x) / 2, y: (points[0].y + points[1].y) / 2 };
      wake();
    } else if (dragged.current) {
      clearGame();
      const time = performance.now(),
        dt = Math.max(8, Math.min(80, time - lastMove.current));
      const dx = now.x - old.x,
        dy = now.y - old.y,
        bounds = limits();
      velocity.current = {
        x: Math.max(
          -cameraPhysics.maxSpeed,
          Math.min(
            cameraPhysics.maxSpeed,
            velocity.current.x * 0.35 + (dx / dt) * 650,
          ),
        ),
        y: Math.max(
          -cameraPhysics.maxSpeed,
          Math.min(
            cameraPhysics.maxSpeed,
            velocity.current.y * 0.35 + (dy / dt) * 650,
          ),
        ),
      };
      lastMove.current = time;
      raw.current = { x: raw.current.x + dx, y: raw.current.y + dy };
      target.current = {
        ...target.current,
        x: rubberBand(raw.current.x, bounds.x),
        y: rubberBand(raw.current.y, bounds.y),
      };
      wake();
    }
  };
  const up = (e: ReactPointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.delete(e.pointerId);
    const canceled =
      e.type === "pointercancel" || e.type === "lostpointercapture";
    if (canceled) pinchPoint.current = null;
    if (canceled) dragged.current = true;
    if (
      canceled ||
      performance.now() - lastMove.current > 90 ||
      matchMedia("(prefers-reduced-motion:reduce)").matches ||
      pointers.current.size
    )
      velocity.current = { x: 0, y: 0 };
    if (!pointers.current.size) {
      const b = limits();
      target.current = {
        ...target.current,
        x: Math.max(-b.x, Math.min(b.x, target.current.x)),
        y: Math.max(-b.y, Math.min(b.y, target.current.y)),
      };
      wake();
      if (!canceled && pinchPoint.current) {
        zoomIntoItem(pinchStart.current, target.current.scale, pinchPoint.current);
      }
      pinchPoint.current = null;
    }
  };
  const click = (e: MouseEvent) => {
    if (e.detail === 0) return;
    if (dragged.current) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const node = element.current!;
    if (!node.closest(".gpu-active")) return;
    const p = project({ x: e.clientX, y: e.clientY });
    const buttons = [
      ...node.querySelectorAll<HTMLButtonElement>(
        ".identity-trigger,.project-card,[data-board-control]",
      ),
    ].sort((a, b) => Number(b.hasAttribute('data-board-control')) - Number(a.hasAttribute('data-board-control')));
    const found = buttons.find((b) => {
      if (b.disabled) return false;
      if (node.dataset.gameFocused && !b.closest('.board-item[data-selected="true"]') && !b.hasAttribute('data-board-control')) return false;
      const r = b.getBoundingClientRect();
      return p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;
    });
    const original = (e.target as HTMLElement).closest("button,a");
    if (found !== original) {
      e.preventDefault();
      e.stopPropagation();
      found?.click();
    }
  };
  return {
    element,
    view,
    setView,
    dragged,
    focusedGame,
    focusGame,
    clearGame,
    handlers: {
      onPointerDown: down,
      onPointerMove: move,
      onPointerUp: up,
      onPointerCancel: up,
      onLostPointerCapture: up,
      onClickCapture: click,
    },
    zoom,
  };
}
