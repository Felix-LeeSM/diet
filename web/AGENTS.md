---
type: Agent Guide
title: web Guide
description: SvelteKit static frontend for diet, its build output, and the Biome, svelte-check, and Vitest commands that gate it.
tags: [agent-guide, web]
---

# `web/` Guide

`web/` is the SvelteKit frontend. `@sveltejs/adapter-static` writes the site to
`web/build/` (fallback page `200.html`, set in `web/vite.config.ts`), and the Go
binary embeds and serves that output (`docs/plans/diet-mvp.md`, section 4).
There is no separate frontend server in production. In development,
`mise run web` serves on port 5173 and proxies `/api` to the Go server that
`mise run api` starts on `DIET_ADDR` (default `:8080`), set in
`web/vite.config.ts` `server.proxy`.

- Tool versions: Node and pnpm are pinned in the repository-root `.mise.toml`
  and repeated in `web/package.json` (`packageManager`, `engines`).
- Checks, all run by `scripts/ci/web.sh`: `pnpm check` (svelte-check),
  `pnpm lint` (Biome, config `web/biome.jsonc`), `pnpm test` (Vitest),
  `pnpm build`. `pnpm lint:fix` applies Biome formatting and safe fixes.
- Styling uses Tailwind CSS 4 through `@tailwindcss/vite`. The visual theme is
  not decided yet; add design tokens to `web/src/routes/layout.css` once it is.
- UI rules (accessible names, 360px overflow, 150% text size, overlay enter/exit
  animations) are in the repository-root `AGENTS.md`, "Development Principles".
- Color UI principles for `web/src/routes/layout.css` tokens (`T1`~`T10`) and
  components: apply 60-30-10 proportion (`--canvas`/`--card`/`--tile` neutrals
  for chrome and containers, single `--accent`/`--heat-*` hue for focus and
  sequential data), reserve `--error-*` and `--confirm-*` strictly for errors
  and confirmation alerts, keep categorical/macro scales harmonized without
  clashing primaries (`--macro-prot` uses the palette accent while
  `--macro-carb`/`--macro-fat` step cleanly in palette-matched neutrals), and
  enforce WCAG >= 4.5:1 text contrast, >= 3:1 non-text graphic contrast, and a
  non-color cue (dot, dashed guide, or label) for status comparisons.
