---
name: animator
description: "Write SVG cartoons in TypeScript — heroes, sets and *.anime.ts scenes — play them on the canvas and render them to MP4 video."
---

# Animator

A cartoon is a `.anime.ts` file: a script that places heroes on a set and tells them what to do, step by step,
with `await`. Heroes, sets and props are ordinary TypeScript files, one per thing, reused across cartoons.

```
toons/
  engine/     core (clock, tween, text), stage (camera, caption, Prop), person (Person, hero())
  heroes/     doctor, granny, mom, kid, striker, defender, goalkeeper, referee, commuter —
              each `export default hero(name, look, layer?)`
  sets/       clinic, stadium, commute — `export default function (st: Stage, opts?)` drawing the backdrop
  props/      medcard, ball, convertible — interactive objects (classes with bounds() for the camera)
  scenes/     clinic, football, commute (*.anime.ts) — `export default scene({ title, play(st) })`
  runtime/    player.ts (browser entry), record.ts (headless Chrome → ffmpeg)
```

## Workflow

1. `animator.list({})` — what exists: scenes, heroes, sets, props with one-line descriptions. Reuse before drawing.
2. Write the scene: a bundled one in `toons/scenes/<name>.anime.ts`, or anywhere in the project as
   `<path>.anime.ts` (it may import its own relative heroes/sets too).
3. Show it: `canvas.show({ kind: "animator.player", args: { scene: "clinic" } })` (or `{ scene: "docs/x.anime.ts" }`).
   The page is rebuilt from the files on every display; after an edit call `canvas.refresh`. Build and runtime
   errors are shown on the page.
4. Video: `animator.render({ scene, out? })` — a background job, default `~/Downloads/<scene>.mp4`, 1920×1080 30 fps.
   It reports back when done; do not poll. Needs Google Chrome and ffmpeg.

## A scene

```ts
import { scene, wait } from "animator";
import Doctor from "animator/heroes/doctor";
import Kid from "animator/heroes/kid";
import clinic from "animator/sets/clinic";

export default scene({
  title: "Pete at the doctor's",
  async play(st) {
    clinic(st);
    const doc = Doctor(st, 812), kid = Kid(st, -60, { bandage: true });
    doc.turn(-1);
    st.caption("Morning at the clinic");
    await kid.walkTo(520);
    st.caption();
    await st.zoomTo([kid, doc]);           // camera frames both
    await kid.say("My arm hurts!");
    await Promise.all([doc.say("Show me."), kid.reachTo(kid.x + 70, st.floor - 60)]);
    await st.wide();
  },
});
```

Imports: `animator` (engine), `animator/heroes/*`, `animator/sets/*`, `animator/props/*`, or relative files.

## API

- Stage `st`: `W×H` 960×540, `floor` 470 (feet y). `st.layer.{back, behind, furniture, front, props, over, hud}` —
  a hero on `behind` stands behind `furniture`. `zoomTo(target, ms=1400, pad=30)` — a rect, anything with
  `bounds()`, or an array; `wide(ms)`; `caption(text?)` — narrator line, empty hides it.
- Hero factory: `Doctor(st, x, { ...lookOverrides, layer? })` → Person.
- Person: `walkTo(x, speed?)`, `say(text, ms?)` (bubble readable at any zoom), `wave(ms)`, `reachTo(x, y, ms)`,
  `lower()`, `raiseArm()`, `startTyping(x, y)` / `stopTyping()`, `take(prop)` / `put(x, y)`, `setMood("smile"|"sad"|"flat"|"open")`,
  `turn(1|-1)`, `lookAt(other)`, `kick(ms)` (resolves at contact), `jump(height, ms)`, `dive(x, ms)` / `getUp()`,
  `layer(name)` (move to another stage layer), `bounds()`, `face()` (rect for a close-up), `x`, `facing`, `lift`.
- Look: `skin, hair, hairStyle ("short"|"bun"|"long"|"cowlick"|"braids"|"none"), shirt, pants, stockings, coat, dress,
  gown, glasses, tie, blush, bandage, print, scale`; `shoes` (colour; with `gown` the hem is raised so they show);
  doll features: `hairMix` (strand colours for braids), `ribbon`, `buttonEyes` (no blinking, no brows), `arms` (arm
  colour, short sleeve cap), `skirt` + `plaid`, `bow`, `bracelet`.
- Primitives: `el(tag, attrs, parent)`, `text(parent, str, { x, y, size, maxChars, anchor })`, `tween(obj, to, ms, ease)`,
  `wait(ms)`, `rnd(a, b)` (seeded), `ease.{linear, inOut, out, backOut}`, `new Prop(st, g => draw(g), { x, y, layer })`.

## Projects and heroes

A film is a folder, e.g. `~/cartoons/<name>/`: scenes (`*.anime.ts`), `common.ts`, `script.md`, `casting.md`,
`sets/`, `props/`, `heroes/` (one file per hero: a comment line who it is, the look, a voice), `out/*.mp4`.

- `animator.heroes({ project })` (@view) — tile catalogue of the project's heroes, each tile the hero idling;
  a click opens the hero page.
- `animator.hero({ project, name, move? })` (@view) — one hero: move buttons, stage, colours, its spoken lines
  with audio, prev/next, code.
- `animator.heroScene({ project, focus?, move? })` — writes a cached line-up or single-hero scene; moves: idle,
  moods, walk, wave, talk, jump, reach, turn (`move` needs `focus`). `animator.heroLines({ project, name })` —
  the hero's voice cues from the scenes.
- `/animator/play?bare&scene=…` — the player without chrome, for iframes.

## Music and voice

- `animator.music({ prompt, negativePrompt?, seed?, out? })` — instrumental track (~30 s, 48 kHz WAV) from Google
  Lyria via the Nano Banana service account. English prompt: genre, instruments, mood, tempo. No singing. Longer
  piece = several seeds joined. Cached by inputs.
- `animator.voice({ text, voice?, style?, out? })` — one spoken line with Gemini TTS (`secret://tts/gemini_api_key`),
  to audition a hero's voice; any language; `style` is a prose delivery note. Cached by content.
- `style` is passed to `tts.gemini` separately, never mixed into the text: Gemini 3.x reads any prefix aloud
  (director's-notes headers included). Scene voice cues are checked with local Whisper when it is installed and
  regenerated up to 3 times; the cleanest take is kept. Still listen to the key lines.

## Rules

- **Time only through `wait` / `tween`.** Never `setTimeout`, `setInterval`, `Date.now`, `performance.now` or
  `Math.random` in toons: the clock is virtual, the recorder steps it frame by frame — that is why the video is smooth
  and every play is identical.
- Things that run "in the background" while the script goes on: start without `await` (`kid.reachTo(...)`), or
  `Promise.all`.
- A new hero is a file in `heroes/` with one comment line saying who it is; a new set — a function in `sets/`.
- resvg (the video renderer) panics on `opacity` set on a group in some cases; put opacity on shapes when a render
  crashes.
- Scenes execute as code in the browser page; read a `.anime.ts` you did not write before playing it.
