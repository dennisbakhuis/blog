# reference

A minimal SvelteKit app that mounts `@blog/kit` the way a host site does: a home page with the
writing tile, the list under `/blog`, posts under `/blog/<slug>`, `/feed.xml` and `/health`.
The four sample posts (two articles, two TIL notes, one code fence and two `[[demo:…]]`
cross-links) and a draft live in `src/content` and are CC0.

```fish
pnpm --filter reference dev       # http://localhost:5376, drafts shown
pnpm --filter reference preview   # after a build, http://localhost:4376
```

## E2E

```fish
pnpm exec playwright install chromium   # once
pnpm --filter reference e2e             # or `pnpm e2e` from the root
```

`pnpm e2e` builds the app and runs `pnpm preview` on `E2E_APP_PORT` (default 4398). The suite
runs axe on every page at 1280 × 900 and 390 × 844 (no serious or critical violations, no
console errors, no horizontal scroll), checks the kind and tag filters through the URL and the
sidebar, the remembered sidebar state, the keyboard order (kinds, tags, RSS, posts), a post's
cross-links, highlighted code and JSON-LD, the TIL back link, the home tile, that `feed.xml`
parses as RSS with one item per published post and that unknown slugs and drafts are 404s.
