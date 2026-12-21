# Newhouse digital signage

Events for Four Winds screens, using plain CSS and server-generated HTML. Portrait screens rotate through events every 10 seconds. Landscape screens show the first three events one at a time, creating a 30-second cycle. Up to six upcoming events are fetched and sorted by start time.

## Run and deploy

Use a supported Node.js LTS version. Set `EVENTS_API_URL` in `.env.local` locally and in the hosting environment for production. The feed must be reachable during the initial build.

```sh
npm ci
npm run build
npm start
```

Deploy to a Next.js host that supports Incremental Static Regeneration (ISR). This is not `output: 'export'`: a directory of static files alone cannot regenerate itself. When self-hosting multiple instances, use a shared cache or a single instance.

## Five-minute prototype refresh and failure behavior

`app/page.tsx`, the events API route, and the upstream fetch use a 300-second revalidation period. `public/signage.js` requests the page every five minutes to trigger regeneration, then reloads 15 seconds later to pick up the regenerated HTML. The initial HTML already contains events, descriptions, dates and PNG QR codes. Screen content does not depend on client-side React hydration, browser fetch, canvas, localStorage, or Tailwind.

`public/signage.js` is deliberately ES5. Slide backgrounds use a top-to-bottom gradient from SU medium blue (`#203299`) to SU blue (`#000e54`), darker at the bottom, with a 1rem SU orange bottom border (`#f76900`). Landscape slides place the featured image on the left and the event information in a matching gradient panel on the right. Horizontal images fill the left area with proportional cropping; portrait images use a contained area without stretching or cropping. Landscape QR codes sit at bottom-left on HD screens and bottom-right on UHD screens, clear of the text excerpt. The delayed reload accounts for ISR serving the previous page while it regenerates in the background. This is request-driven regeneration, not a scheduled job or an exact wall-clock update guarantee.

Upstream failures throw during regeneration so Next.js retains the last successfully generated page and can retry. A valid empty feed shows the no-events screen. Initial builds fail if no valid feed is available. Browser offline storage has been removed; an entirely offline player reload is not guaranteed to retain the page. Test the player's own offline behavior.

## Image and browser compatibility

Portrait-screen featured images are proportionally enlarged to fit the available width and up to 54% of the screen height. Portrait QR codes use a 180px code area on HD and 240px on UHD, with a white quiet zone. On landscape screens, horizontal images occupy the left 60% using `background-size: cover`; portrait images occupy the left 40% using `background-size: contain`. Focal position defaults to center and can be set per event with optional numeric `signage_photo_focus_x` and `signage_photo_focus_y` feed fields (0–100 percent). An optional `signage_photo_url` feed field can provide a higher-resolution landscape asset; the current Localist `photo_url` fallback is about 750×500 pixels, so UHD sharpness depends on the feed supplying a larger source. Failed overrides are reported and fall back to `photo_url`. The right-side SU navy panel uses left-aligned white text and a small orange Newhouse Events label; landscape QR codes are placed at the lower-left on HD and lower-right on UHD.

CSS uses IE11-compatible tables, media queries and basic sizing. Landscape image and details panels are adjacent table cells; inline widths preserve the two-column layout while the ES5 player adapts portrait photos to the narrower image cell. There is no dependency on Grid, flexbox gap, CSS variables, cascade layers, `aspect-ratio`, or `object-fit`. Orientation is selected with CSS media queries, rather than viewport width or client-side React state. Text styling is inline on the HTML elements; the ES5 player applies the HD/UHD font sizes inline at startup and on resize, avoiding typography media queries.

Typography uses fixed pixel sizes for legacy browsers: HD portrait screens use a 48px title, 24px date/location, and 28px description; UHD portrait screens use 96/40/40px with a 32px QR prompt. Compact landscape uses 34/20px; landscape screens at least 1200px wide use 48/24px; UHD landscape uses a 96px title, 48px event details, and a 30px label. No-event screens also scale up on UHD. Landscape cards advance every 10 seconds; the first three events complete a 30-second cycle. Spacing, icons and QR codes grow in the high-resolution tier.

Next.js still emits its own framework scripts. Next.js 15 officially supports modern browsers, not IE11; these changes remove the signage display's dependency on those scripts, rather than claiming framework support for IE11. Verify the deployed page on a Four Winds player before rolling it out across screens, including external fonts, images, TLS, rotation, QR scanning and the refresh cycle. Old prototype components such as `EventSlide.tsx` are not used by the signage page.

## Health review — December 21, 2026

- Updated Next.js and `eslint-config-next` together to **15.5.31**, and refreshed compatible dependencies in the lockfile. React and React DOM remain pinned at **19.1.10**.
- Added `npm run health` for lint, TypeScript, tests, and a production build.
- Resolved the remaining audit findings, including the lint dependency advisories. Next.js 15 pins PostCSS 8.4.31, so a scoped npm override uses the patched PostCSS **8.5.23** release.
- `npm audit` reports **0 vulnerabilities**. `npm outdated` still reports newer major releases, including Next.js 16 and ESLint 10; review those separately before upgrading the framework/toolchain and verifying the signage players.
- Landscape still shows only the first three events; events four through six appear only in portrait rotation. Confirm whether landscape should eventually page through all events.

Official references: [Next.js 15 browser support](https://nextjs.org/docs/15/architecture/supported-browsers), [ISR behavior and deployment](https://nextjs.org/docs/app/guides/incremental-static-regeneration), [Tailwind compatibility](https://tailwindcss.com/docs/compatibility).

## Verification

```sh
npm run health
npm run audit
npm outdated
```

`npm run health` runs lint, TypeScript checking, tests, and a production build. `npm run audit` reports dependency advisories, and `npm outdated` lists available package updates. Tests exercise rotation, orientation changes, empty/single-event refreshes, landscape and portrait image treatments, feed ordering/limits, caching configuration and failure propagation. Verify the full-screen crops on the deployed Four Winds player before rolling out across screens.
