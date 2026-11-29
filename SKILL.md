---
name: animator
description: "Write SVG cartoons in TypeScript — heroes, sets and *.anime.ts scenes — play them on the canvas and render them to MP4 video."
---

# Animator

Write SVG cartoons in TypeScript — heroes, sets and *.anime.ts scenes — play them on the canvas and render them to MP4 video.

Write here what the plugin is for, what it needs (accounts, settings, secrets) and what it must never do.
Keep signatures out of this file: `plugins.read({ name: "animator" })` shows the functions from their JSDoc.

## Develop

- Functions live in `src/animator/<fn>.ts`, one per file: `ctx.fns.animator.<fn>({ ... })`. A save goes live at once.
- Tests: `bun <hyper-code>/script/plugin-test.ts .` in this folder.
- Publish: `plugins.publish({ name: "animator", repo })` — first release to a git repository of yours. Later versions: `plugins.edit`, commit, `plugins.release`.
