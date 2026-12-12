import { test } from "node:test";
import assert from "node:assert/strict";
import {
  zoomAt,
  pinchView,
  passedDragThreshold,
  pressedView,
  frameBoardItem,
  wheelZoomFactor,
} from "./geometry";

test('game framing centers distant board items and leaves space below for text', () => {
  for (const viewport of [
    { width: 1800, height: 940, originX: 923, originY: 470 },
    { width: 374, height: 830, originX: 187, originY: 415 },
  ]) {
    const item = { x: -810, y: 650, width: 440, height: 248 };
    const camera = frameBoardItem(item, viewport);
    assert(Math.abs(viewport.originX + camera.x + item.x * camera.scale - viewport.width / 2) < 1e-8);
    assert(Math.abs(viewport.originY + camera.y + item.y * camera.scale - viewport.height * (viewport.width < 600 ? .34 : .38)) < 1e-8);
    assert(camera.scale >= .8 && camera.scale <= 2.2);
    assert(item.height * camera.scale <= viewport.height * (viewport.width < 600 ? .38 : .5) + 1e-8);
  }
});

test("press depth preserves the grabbed point and restores the user's zoom", () => {
  const camera = { x: 140, y: -70, scale: 1.7 };
  const before = { ...camera },
    anchor = { x: 220, y: 130 };
  const held = pressedView(camera, anchor, 0.95);
  assert(held.scale < camera.scale);
  assert(
    Math.abs(
      (anchor.x - held.x) / held.scale - (anchor.x - camera.x) / camera.scale,
    ) < 0.00001,
  );
  assert(
    Math.abs(
      (anchor.y - held.y) / held.scale - (anchor.y - camera.y) / camera.scale,
    ) < 0.00001,
  );
  assert.deepEqual(camera, before);
  assert.deepEqual(pressedView(camera, anchor, 1), before);
});
test("zoom keeps the world coordinate under the pointer stationary", () => {
  const view = { x: 42, y: -20, scale: 0.8 },
    point = { x: 300, y: 200 };
  const next = zoomAt(view, point, 1.6);
  assert(
    Math.abs(
      (point.x - next.x) / next.scale - (point.x - view.x) / view.scale,
    ) < 0.00001,
  );
  assert(
    Math.abs(
      (point.y - next.y) / next.scale - (point.y - view.y) / view.scale,
    ) < 0.00001,
  );
});
test("pinch scales around its center and follows a moving midpoint", () => {
  const next = pinchView(
    { x: 0, y: 0, scale: 1 },
    [
      { x: 100, y: 100 },
      { x: 200, y: 100 },
    ],
    [
      { x: 80, y: 120 },
      { x: 280, y: 120 },
    ],
    { x: 0, y: 0 },
  );
  assert.deepEqual(next, { x: -120, y: -80, scale: 2 });
  const atMax = pinchView(
    { x: 0, y: 0, scale: 2.2 },
    [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ],
    [
      { x: 10, y: 20 },
      { x: 210, y: 20 },
    ],
    { x: 0, y: 0 },
  );
  assert.equal(atMax.scale, 2.2);
  assert.equal(atMax.x, 60);
  assert.equal(atMax.y, 20);
});
test("small tap movement is tolerated; a real drag suppresses project opening", () => {
  assert.equal(passedDragThreshold({ x: 0, y: 0 }, { x: 3, y: 4 }), false);
  assert.equal(passedDragThreshold({ x: 0, y: 0 }, { x: 8, y: 0 }), true);
});
test("zoom clamps both extremes and safely preserves anchoring", () => {
  assert.equal(
    zoomAt({ x: 0, y: 0, scale: 1 }, { x: 4, y: 9 }, 999).scale,
    2.2,
  );
  assert.equal(
    zoomAt({ x: 0, y: 0, scale: 1 }, { x: 4, y: 9 }, 0.001).scale,
    0.8,
  );
});

test('large wheel events stay controlled and line units match pixel units', () => {
  assert(wheelZoomFactor(10000) > .8);
  assert(wheelZoomFactor(-10000) < 1.2);
  assert.equal(wheelZoomFactor(1, 1), wheelZoomFactor(16));
  assert.equal(wheelZoomFactor(0), 1);
  let view = { x: 0, y: 0, scale: 1 };
  for (let i = 0; i < 30; i++) view = zoomAt(view, { x: 10, y: 20 }, wheelZoomFactor(100));
  assert.equal(view.scale, .8);
});
