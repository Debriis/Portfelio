import type { Profile } from "../../../../shared/types";
import { ContactBadge, HelpBadge } from "./Stickers";
import "./corner-controls.css";

/** Fixed above the glass, separate from board gestures and cursor drift. */
export function CornerControls({ profile, onConnect, disabled = false }: { profile: Profile; onConnect: () => void; disabled?: boolean }) {
  const email = profile.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email) ? `mailto:${profile.email}` : undefined;
  return <div className="corner-controls" inert={disabled} style={{ visibility: disabled ? "hidden" : undefined }}>
    <div className="corner-links">
      <button className="corner-links-trigger" aria-label="Let’s connect — resume and social links" aria-haspopup="dialog" onClick={onConnect}><HelpBadge /></button>
    </div>
    {email && <a className="hire-sticker" href={email} aria-label="Hire me — email Ayush">
      <span className="hire-sticker-art"><ContactBadge openToWork /></span>
    </a>}
  </div>;
}
