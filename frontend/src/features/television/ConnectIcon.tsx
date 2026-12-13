/** Small inline marks keep the links crisp without additional image requests. */
export function ConnectIcon({ name }: { name: string }) {
  const kind = name.toLowerCase();
  if (kind === "instagram") return <svg className="connect-icon" viewBox="0 0 24 24" aria-hidden="true">
    <rect width="24" height="24" rx="6" fill="#d83c87" />
    <g fill="none" stroke="#fff" strokeWidth="1.8">
      <rect x="4.5" y="4.5" width="15" height="15" rx="4.5" />
      <circle cx="12" cy="12" r="3.5" />
    </g>
    <circle cx="17" cy="7" r="1.1" fill="#fff" />
  </svg>;
  if (kind === "linkedin") return <svg className="connect-icon" viewBox="0 0 24 24" aria-hidden="true">
    <rect width="24" height="24" rx="5" fill="#0a66c2" />
    <path fill="#fff" d="M5 9h3v10H5zm1.5-5a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5ZM10 9h2.9v1.4c.6-1 1.5-1.7 3-1.7 3.1 0 3.6 2 3.6 4.7V19h-3v-5c0-1.2 0-2.6-1.7-2.6s-1.9 1.3-1.9 2.5V19H10Z" />
  </svg>;
  if (kind === "github") return <svg className="connect-icon" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="12" fill="#b8a1ff" />
    <path fill="#171324" d="M12 3.5a8.5 8.5 0 0 0-2.69 16.56c.43.08.58-.18.58-.41v-1.58c-2.37.52-2.87-1.01-2.87-1.01-.39-.98-.95-1.24-.95-1.24-.78-.53.06-.52.06-.52.86.06 1.31.88 1.31.88.76 1.31 2  .93 2.49.71.08-.55.3-.93.54-1.14-1.89-.22-3.88-.95-3.88-4.2 0-.93.33-1.69.88-2.28-.09-.22-.38-1.08.08-2.25 0 0 .71-.23 2.34.87a8.2 8.2 0 0 1 4.26 0c1.62-1.1 2.33-.87 2.33-.87.47 1.17.18 2.03.09 2.25.55.59.87 1.35.87 2.28 0 3.26-1.99 3.98-3.89 4.19.31.27.58.79.58 1.59v2.32c0 .23.15.5.59.41A8.5 8.5 0 0 0 12 3.5Z" />
  </svg>;
  const email = kind === "email";
  const document = kind.includes("resume");
  return <svg className="connect-icon" viewBox="0 0 24 24" fill="none" stroke={email ? "#ffb36b" : document ? (kind.startsWith("download") ? "#6fe4ba" : "#ff9eb7") : "#83ceff"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {email ? <><rect x="2" y="4" width="20" height="16" rx="3" /><path d="m3 6 9 7 9-7" /></> : document ? <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6M8 13h8M8 17h5" /></> : <><circle cx="12" cy="12" r="10" /><ellipse cx="12" cy="12" rx="4" ry="10" /><path d="M2 12h20" /></>}
  </svg>;
}
