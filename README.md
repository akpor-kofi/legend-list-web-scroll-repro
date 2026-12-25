# AnimatedLegendList misses intermediate scroll events on web

This Expo web reproduction isolates event delivery during a sustained scroll. It has 1,000 static text rows, each 75 px tall, with a 450 px draw distance. It has no network data, custom gestures, wheel interception or charting.

## Run

Use Node 22.14 or later, pnpm 11.6 and Google Chrome.

```sh
pnpm install --frozen-lockfile
pnpm test
```

For additional browser engines, reuse the production export from that test.

```sh
pnpm exec playwright-core install firefox webkit
node test.mjs firefox
node test.mjs webkit
```

For an interactive check, run `pnpm start`. Select a mode in the header. Keep a scroll gesture moving for at least a second. Compare the browser scroll count and offset with the list callback count and offset **during** motion. Selecting another mode reloads the page. Development timing can vary.

## Controls

- **default** uses AnimatedLegendList without a public throttle.
- **explicit** sets its public scrollEventThrottle to 16.
- **custom** adds a custom Reanimated ScrollView with an inner throttle of 1.
- **plain** uses the regular LegendList from the react-native entry point on web.
- **patched** changes only the default Reanimated bridge on web and sets the public throttle to 16.
- **throttled** uses that fix with a public throttle of 100 to verify consumer throttling still works.

The test sends 36 wheel movements of 120 px, waits 400 ms for settling and counts callbacks more than 300 px from either end of the observed movement. The test checks both final offsets within 1 px of 4,320 px and fails on uncaught page errors. A matching final position alone can hide missed events. End notifications can produce extra callbacks. This is a reproduction test for version 3.10.0, so it intentionally flags a baseline that stops reproducing. It measures event delivery. Pixel coverage and frame rates require separate tests.

## Proposed upstream change

[bridge.patch](bridge.patch) changes the default web ScrollView inside ReanimatedScrollBridge. It preserves the custom renderer and native throttle props. The outer consumer throttle remains unchanged. From a Legend List checkout, use git apply --check with the patch path before applying. The source patch was checked against the upstream main source. The browser tests use [prepare.mjs](prepare.mjs) to generate the equivalent bridge from the published ESM file without changing node_modules. The patch includes web, iOS and Android prop tests. It was built and tested separately against upstream e08ac92993c5038a3cdcb717f122472802363f9a. See [source build review](#source-build-review) and [upstream issue #672](https://github.com/LegendApp/legend-list/issues/672).

## Observed results with the published ESM reproduction

One headless production run per browser engine on macOS, 390 × 844 viewport. Each cell gives total list callbacks and intermediate list callbacks. Each mode recorded 36 browser scroll events and the expected final 4,320 px position.

| Engine | Default | Explicit | Custom | Plain | Patched | Throttled |
| --- | --- | --- | --- | --- | --- | --- |
| Chrome 159 | 2 / 0 | 2 / 0 | 37 / 31 | 37 / 31 | 37 / 31 | 15 / 11 |
| Playwright Firefox 162 | 4 / 2 | 2 / 0 | 37 / 31 | 37 / 31 | 37 / 31 | 15 / 11 |
| Playwright WebKit 27.2 | 2 / 0 | 2 / 0 | 37 / 31 | 37 / 31 | 37 / 31 | 11 / 7 |

Playwright WebKit is a separate browser engine build. Safari and physical input devices have not been verified.

## Source build review

The supplied patch includes the bridge change and three prop tests. Type checking, lint, the package build and the full suite passed at the revision above. The source build used the original published bridge as the baseline, with the same compiled list core for both paths. A separate custom-renderer run used the patched bridge. Each engine reported the full 4,320 px displacement and no uncaught page errors. The new native prop tests use mocks.
