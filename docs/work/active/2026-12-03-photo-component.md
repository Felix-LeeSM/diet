---
type: Work Note
title: Photo Component Handoff
description: Design and migration steps for a Photo component that replaces raw img tags in web/, sized only by Tailwind classes, for the agent introducing Tailwind.
tags: [web, ui, photos, tailwind]
status: draft
---

# Photo Component Handoff

Read this before adding `web/src/lib/components/ui/Photo.svelte` or moving a
raw `<img>` to it. The agent introducing Tailwind (rem scale, `@theme` tokens,
no px) owns this work; build `Photo` in the same order as the Tailwind
migration.

## Goal <a id="goal"></a>

Every photo in `web/src/` renders through one `Photo` component, so lazy
loading, decoding, alt text, and later `srcset` live in one file. CI then
rejects raw `<img>` and `<picture>` elsewhere, the same way
`scripts/ci/modal-dialog.sh` keeps modals inside
`web/src/lib/components/ui/ModalDialog.svelte`.

## API <a id="api"></a>

```svelte
<Photo photo={p} alt={m.label} class="size-17 rounded-xl" />
<Photo photo={p} alt={m.label} class="aspect-4/3 w-full" />
```

- `photo`: the photo object from the API or fixture, passed whole. It will
  carry the per-size URLs that `srcset` needs.
- `alt`: required. Pass `alt=""` explicitly for a decorative photo.
- `class`: the only way to size the photo. Pass literal Tailwind class
  strings; Tailwind generates CSS only for class names it finds verbatim in
  source, so never build a class like `` `size-${n}` ``.
- The rendered `<img>` always gets `loading="lazy"`, `decoding="async"`, and
  `object-cover`.

Do not add `width`, `height`, or any numeric size prop. Readers take
`width={68}` as a 68px display size, while the HTML attribute only declares the
source's intrinsic size for the aspect ratio. Layout shift is already
prevented by the box rule below, so those attributes have no remaining job.

## Box Rule <a id="box-rule"></a>

The `class` passed to `Photo` must fix the box before the image loads: a fixed
size (`size-*`, or `w-*` with `h-*`) or an aspect ratio (`aspect-*`). Tailwind
v4 supports fraction ratios such as `aspect-4/3` without bracket values. Add
this rule to `web/AGENTS.md#ui-rules` with the component; reviews check it,
because grep cannot.

## Later: Sized Variants <a id="sized-variants"></a>

The server will store `1000px` body and `400px` thumbnail JPEGs
(`docs/plans/diet-mvp/decisions.md`, photo handling row; milestone
[M2-2](../../plans/diet-mvp/milestones.md#m2-2)). A smaller `200px` thumbnail
for the 56-68 CSS px tiles is proposed but not yet decided. When variants
exist, `Photo` builds `srcset` from `photo` and needs a `sizes` value. Keep
any size presets as one literal table, with `sizes` in rem or vw:

```ts
const SIZE = {
	thumb: { class: 'size-17', sizes: '4.25rem' },
	card: { class: 'size-32', sizes: '8rem' },
} as const;
```

Switch the inner `<img>` to `<picture>` only if the server starts encoding
AVIF and must also serve a fallback format; WebP alone fits in `srcset`.

## Migration <a id="migration"></a>

Raw `<img>` tags to move, as of this note:

- `web/src/lib/components/sheets/UploadSheet.svelte` (upload preview)
- `web/src/lib/components/meals/MealPhotoGallery.svelte` (`.slide`)
- `web/src/lib/components/meals/MealTodayView.svelte` (three meal tiles,
  including `.toss-thumb`)
- `web/src/lib/components/trainer/TrainerMembersView.svelte` (two slot tiles)

Other sessions were editing `UploadSheet.svelte`, `MealTodayView.svelte`, and
`TrainerMembersView.svelte` when this note was written; check `git status`
before touching them.

Steps:

1. Add `Photo.svelte` with the API above and move `MealPhotoGallery.svelte`.
2. Move the remaining files as each one migrates to Tailwind.
3. Add `scripts/ci/photo.sh` (pattern `<img\b|<picture\b` in
   `web/src/*.svelte`, excluding `Photo.svelte`), call it from
   `scripts/ci/all.sh`, and list it in `scripts/AGENTS.md`.
4. Delete this note once the CI check is on and the box rule is in
   `web/AGENTS.md#ui-rules`.

## Verification <a id="verification"></a>

- `pnpm -C web check`, `pnpm -C web lint`, `pnpm -C web test`.
- `python3 tests/browser_layout_test.py` against a build snapshot: copy
  `web/build` to a temporary directory and pass it as `DIET_PREVIEW_DIR`,
  because concurrent sessions rebuild `web/build` (`tests/AGENTS.md`).
- In a browser, confirm each moved photo keeps its box size before and after
  load at 360px width and at 150% text size.
