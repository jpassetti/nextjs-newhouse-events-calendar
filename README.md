# Newhouse digital signage

Events for Four Winds screens, using plain CSS and server-generated HTML. The page supports portrait rotation (10 seconds per event) and the existing landscape layout (the first three events). Up to six upcoming events are fetched and sorted by start time.

## Run and deploy

Use a supported Node.js LTS version. Set `EVENTS_API_URL` in `.env.local` locally and in the hosting environment for production. The feed must be reachable during the initial build.

```sh
npm ci
npm run build
npm start
```

Deploy to a Next.js host that supports Incremental Static Regeneration (ISR). This is not `output: 'export'`: a directory of static files alone cannot regenerate itself. When self-hosting multiple instances, use a shared cache or a single instance.

## Temporary five-minute refresh and failure behavior

`app/page.tsx`, the events API route, and the upstream fetch use a 300-second revalidation period while the signs are being checked. `public/signage.js` requests the page every five minutes to trigger regeneration, then reloads one minute later to pick up the regenerated HTML. Extend these intervals back to one hour after verification. The initial HTML already contains events, descriptions, dates and PNG QR codes. Screen content does not depend on client-side React hydration, browser fetch, canvas, localStorage, or Tailwind.

`public/signage.js` is deliberately ES5. The delayed reload accounts for ISR serving the previous page while it regenerates in the background. This is request-driven regeneration, not a scheduled job or an exact wall-clock update guarantee.

Upstream failures throw during regeneration so Next.js retains the last successfully generated page and can retry. A valid empty feed shows the no-events screen. Initial builds fail if no valid feed is available. Browser offline storage has been removed; an entirely offline player reload is not guaranteed to retain the page. Test the player's own offline behavior.

## Image and browser compatibility

Featured images keep their intrinsic proportions with `height: auto` and `max-width: 100%`. Standard layouts use their natural size up to 50vh high. In high-resolution landscape, images use 50%, 60%, or 85% of the card width for one, two, or three cards, respectively, with automatic height and no height cap. Portrait images therefore grow proportionally rather than being stretched horizontally. QR codes are generated at high resolution on the server and displayed larger in the high-resolution landscape tier.

CSS uses tables, media queries and basic sizing. There is no dependency on Grid, flexbox gap, CSS variables, cascade layers, `aspect-ratio`, or `object-fit`. Orientation is selected with CSS media queries, rather than viewport width or client-side React state.

Typography uses fixed pixel sizes for legacy browsers: portrait titles/details/descriptions are 48/19/28px; compact landscape titles/details are 32/19px; landscape screens at least 1200px wide use 40/24px; and viewports at least 2560 × 1440 use 72/36px. In the high-resolution tier, one or two cards stay centered and capped, while three cards expand evenly across the screen. Spacing and QR codes grow, and the banner column widens to fit its full-height graphic.

Next.js still emits its own framework scripts. Next.js 15 officially supports modern browsers, not IE11; these changes remove the signage display's dependency on those scripts, rather than claiming framework support for IE11. Verify the deployed page on a Four Winds player before rolling it out across screens, including external fonts, images, TLS, rotation, QR scanning and the refresh cycle. Old prototype components such as `EventSlide.tsx` are not used by the signage page.

## Health review — December 21, 2026

- Updated Next.js and `eslint-config-next` together to **15.5.31**, and refreshed compatible dependencies in the lockfile. React and React DOM remain pinned at **19.1.10**.
- Added `npm run health` for lint, TypeScript, tests, and a production build.
- Resolved the remaining audit findings, including the lint dependency advisories. Next.js 15 pins PostCSS 8.4.31, so a scoped npm override uses the patched PostCSS **8.5.23** release.
- `npm audit` reports **0 vulnerabilities**. `npm outdated` still reports newer major releases, including Next.js 16 and ESLint 10; review those separately before upgrading the framework/toolchain and verifying the signage players.
- Landscape still shows only the first three events; events four through six appear only in portrait rotation. Confirm whether landscape should eventually page through all events.
- Landscape still shows only the first three events; events four through six appear only in portrait rotation. Confirm whether landscape should eventually page through all events.

Official references: [Next.js 15 browser support](https://nextjs.org/docs/15/architecture/supported-browsers), [ISR behavior and deployment](https://nextjs.org/docs/app/guides/incremental-static-regeneration), [Tailwind compatibility](https://tailwindcss.com/docs/compatibility).

## Verification

```sh
npm run health
npm run audit
npm outdated
```

`npm run health` runs lint, TypeScript checking, tests, and a production build. `npm run audit` reports dependency advisories, and `npm outdated` lists available package updates. Tests exercise rotation, orientation changes, empty/single-event refreshes, feed ordering/limits, caching configuration and failure propagation. Image proportions were also checked in a modern browser using server-rendered landscape, portrait and square fixtures; actual Four Winds testing is still required.
