export const motion = {
  startupMs: 1250,
  channelMs: 360,
  identityMs: 700,
  minZoom: 0.8,
  maxZoom: 2.2,
  projectOpenZoom: 2.05,
  projectRearmZoom: 1.8,
  dragThreshold: 7,
  wheelSensitivity: 0.004,
  maxWheelZoomStep: 0.18,
  // Temporary visual scale while holding the mouse/pen; user zoom is preserved.
  dragPressScale: 0.95,
  dragPressFollow: 16,
};
export const crtSettings = {
  curvature: 0.075,
  maxPixels: 2400000,
  maxDpr: 1.5,
  chroma: 0.0022,
  // Horizontal color smear near the left/right edges; 0 disables it.
  sideFringe: 0.032,
  scanlines: 0.075,
  grain: 0.009,
};
export const cursorMotion = {
  distanceX: 15,
  distanceY: 10,
  follow: 9,
};
