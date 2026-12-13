# Render backend and Vercel frontend

The root `.node-version` pins the Node version used for local verification.
On Render, an existing `NODE_VERSION` environment variable takes precedence;
set it to `22.19.0` or remove it to use the file.

Render backend service:

- Root Directory: blank (repository root, not `backend`).
- Build: `npm ci --include=dev --include=optional && npm run build -w backend`
- Start: `npm run start -w backend`
- Environment: `HOST=0.0.0.0`, `NODE_ENV=production`.
- Leave `PORT` managed by Render; health endpoint is `/api/health`.

The TypeScript 7 compiler uses platform-specific optional packages. The lockfile
must include Linux packages even when maintained on Windows. Do not omit
optional dependencies in the build. The December 13 repair restores compiler
package metadata without upgrading any existing dependency versions.

After deploying the repaired lockfile, use Render's **Clear build cache & deploy**
to avoid reusing the failed dependency installation. If another build fails,
read the first error above the stack trace; the trailing lifecycle error alone
does not identify the cause.

For Vercel, use Root Directory `frontend`, include source files outside that
directory, and set `BACKEND_ORIGIN` to the Render service's public HTTPS URL.
Set Render `CORS_ORIGIN` to the actual frontend origin.

## Content requests return 404

Use a bare origin for `BACKEND_ORIGIN`, such as
`https://portfelio-oome.onrender.com`, without `/api` or a trailing slash.
The Next.js rewrite appends `/api` itself. A doubled slash before `/api`
reaches Express but does not match its routes. Redeploy Vercel after changing
this build-time setting. Leave `NEXT_PUBLIC_API_URL` empty when using rewrites.

The December 13 code fix trims whitespace/trailing slashes from the rewrite
origin and configured CORS origins. Loading/error/empty Signal views use the
DOM fallback so connection errors remain visible above the CRT canvas.
