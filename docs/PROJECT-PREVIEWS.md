# Project previews

Each project is a separate board item in `backend/src/data/portfolio.json`.
Existing hover shiver, click/zoom framing, Escape return and mobile rows apply.

Beyond Basic uses the supplied home, collection and NFC product screenshots.
CodeGrade AI uses the supplied desktop sign-in screenshot; its GitHub link is
provided, with no invented live demo or technology stack.
RentalCo uses exported frames from the supplied Figma file
`FI9umyMoxjBtnDbg5joZNG`: discovery `7:1293`, detail `33:1452`, cart `7:1354`.
The UI is presented as design work, rather than an implemented mobile app.

## Phone stacks

`boardPreview.screens` lists rear-left, rear-right and front media. The reusable
`ProjectPreview` keeps all three mounted and fans them out on hover, keyboard
focus or selection. Reduced motion disables the transition. These are static
screenshots inside phone frames; the showcased websites are reached through
the explicit link beneath each description.

When selected, clicking/tapping either exposed side phone brings that screen to
the front. The main preview also accepts Left/Right arrow keys. Accessible side
controls announce the current screen, and dragging the board does not select a
screen. Front, left and right slots change without replacing the project view.

Desktop board rows share centers, with smaller supporting previews and generous
vertical separation around the Ayush illustration. The mobile composition keeps
its two columns, with 72px row gaps and more space between columns. The camera
zoom floor is 80%; wheel sensitivity is 0.004 with a maximum logarithmic step
of 0.18 per event. These settings live in `animations/settings.ts`.

`scripts/create-project-previews.mjs` rebuilds the six transparent WebP phone
mockups and optimized CodeGrade screenshot from the originals in
`frontend/public/assets/projects`. Phone outlines are authored geometry; screen
content comes from the user's screenshots and Figma exports. No reference
creator artwork is included. Sharp is already supplied by the existing stack.

Project links are configured in `liveUrl` / `sourceUrl`; optional `liveLabel`
allows RentalCo to say “View Figma design.” Technologies remain empty when not
provided. Board placement is configured through `position` and `boardPreview`
dimensions; mobile row placement is automatic.

Ankit Trading Company uses the user's December 12 screenshots (162337 home, 162355 about, 162410 materials). Generated ankit-phone-0/1/2.webp use those screens in the existing selectable phone stack. It is a local business website, with no invented technology stack or sales metrics. Its live link is https://ankit-omega-beige.vercel.app/.
