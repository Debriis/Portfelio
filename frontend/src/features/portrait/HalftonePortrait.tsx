import HalftoneReveal from "./react-bits/HalftoneReveal";

export function HalftonePortrait() {
  return <div className="connect-portrait">
    <HalftoneReveal
      src="/assets/portrait/ayush-selfie-cutout.webp"
      fit="contain"
      mode="mono"
      shape="dot"
      cellSize={6}
      angle={45}
      inkColor="#f4f1ea"
      paperColor="#000000"
      revealRadius={160}
      dotScale={1}
      contrast={1.1}
      brightness={0}
      invert={false}
      roughness={0}
      misregistration={0}
      accentColor="#ff4f2a"
      softness={0.6}
      linger={1.2}
      reverse={false}
      wander={false}
      clickBurst
      intro
    />
  </div>;
}
