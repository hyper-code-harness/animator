import { existsSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

/**
 * Speaks one line for a cartoon with Gemini TTS and returns the audio file
 *
 * Use to try a hero's voice or to make a single clip outside a scene (inside a scene `hero.say` with a `voice`
 * does this itself through `animator.sounds`). `style` is a plain-prose delivery note ("shy, whispering",
 * "cheerful little girl"); `voice` is a prebuilt Gemini voice (Kore, Puck, Leda, Aoede, Zephyr, Charon, Fenrir…).
 * Any language works. Clips share the cache of `animator.sounds` by content, so a repeated call costs nothing.
 * @param opts.text What to say.
 * @param opts.voice Prebuilt Gemini voice. @default Kore
 * @param opts.style Delivery note in plain prose.
 * @param opts.out Destination .wav path; defaults to the cache file.
 */
export default async function (ctx: Context, _session: Session | null, opts: {
    /** What to say. */
    text: string;
    /** Prebuilt Gemini voice. @default Kore */
    voice?: string;
    /** Delivery note in plain prose, e.g. "shy, whispering". */
    style?: string;
    /** Destination .wav path; defaults to the cache file. */
    out?: string;
}): Promise<{ path: string; cached: boolean }> {
    const text = String(opts.text ?? "").trim();
    if (!text) throw new Error("animator.voice: text is required");
    const voice = opts.voice ?? "Kore";
    const style = opts.style?.trim();
    const key = new Bun.CryptoHasher("sha1").update(JSON.stringify(["voice", text, voice, style ?? ""])).digest("hex").slice(0, 16);
    const dir = join(homedir(), ".hyper/cache/animator/sounds");
    mkdirSync(dir, { recursive: true });
    const cache = join(dir, `v-${key}.wav`);
    const cached = existsSync(cache);
    if (!cached) {
        const prompt = style ? `### DIRECTOR'S NOTES\nStyle: ${style}.\n\n### TRANSCRIPT\n${text}` : text;
        await ctx.fns.tts.gemini({ text: prompt, voice, out: cache, strip: false } as any);
    }
    if (!opts.out) return { path: cache, cached };
    mkdirSync(dirname(opts.out), { recursive: true });
    await Bun.write(opts.out, Bun.file(cache));
    return { path: opts.out, cached };
}
