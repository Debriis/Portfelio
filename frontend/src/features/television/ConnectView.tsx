import type { Profile } from "../../../../shared/types";
import { safeUrl } from "../../services/api";
import { useDialogFocus } from "../../hooks/useDialogFocus";
import { ConnectIcon } from "./ConnectIcon";
import { HalftonePortrait } from "../portrait/HalftonePortrait";
import { CrtRenderer } from "./CrtRenderer";
import "./connect-view.css";

export function ConnectView({ profile, close }: { profile: Profile; close: () => void }) {
  const ref = useDialogFocus();
  const email = profile.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email) ? profile.email : undefined;
  return <section className="teletext connect-view" ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="connect-title" onKeyDown={event => {
    event.stopPropagation();
    if (event.key === "Escape") close();
  }}>
    <button className="connect-close" onClick={close} aria-label="Close links and return to portfolio">CLOSE ×</button>
    <div className="connect-layout">
    <div className="connect-details">
    <h1 data-crt-text id="connect-title">LET’S CONNECT.</h1>
    <nav className="connect-destinations" aria-label="Ayush’s links">
      {email && <a href={`mailto:${email}`}><ConnectIcon name="Email" /><span data-crt-text>Email</span></a>}
      {profile.socials.filter(link => link.label.trim().toLowerCase() !== "portfolio" && safeUrl(link.url)).map(link => <a key={link.label} href={link.url} target="_blank" rel="noreferrer"><ConnectIcon name={link.label} /><span data-crt-text>{link.label}</span></a>)}
      <a href="/assets/documents/ayush-dhiman-resume.pdf" target="_blank" rel="noreferrer"><ConnectIcon name="View resume" /><span data-crt-text>View resume</span></a>
      <a href="/assets/documents/ayush-dhiman-resume.pdf" download="Ayush-Dhiman-Resume.pdf"><ConnectIcon name="Download resume" /><span data-crt-text>Download resume</span></a>
    </nav>
      {email && <a data-crt-text className="connect-email" href={`mailto:${email}`}>{email}</a>}
    </div>
    <HalftonePortrait />
    </div>
    <CrtRenderer />
  </section>;
}
