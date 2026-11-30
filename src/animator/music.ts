import { existsSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

/**
 * Generates an instrumental music track for a cartoon with Google Lyria on Vertex AI
 *
 * Use for background music, a theme or a jingle. Lyria returns about 30 seconds of 48 kHz stereo WAV, instrumental
 * only (no singing), and understands English prompts best: name the genre, instruments, mood and tempo
 * ("gentle music box lullaby, celesta and soft strings, slow"). Authenticates with the Nano Banana service account
 * (`nanobanana.accessToken`) and bills the same Google Cloud project. Results are cached by prompt, negative prompt
 * and seed, so a repeated call with the same inputs costs nothing; pass `out` to also copy the track to a file.
 * For a longer piece generate several tracks with different seeds and join them.
 * @param opts.prompt English description of the music.
 * @param opts.negativePrompt What to avoid, e.g. "drums, vocals".
 * @param opts.seed Integer seed for a reproducible variant.
 * @param opts.out Destination .wav path; defaults to the cache file.
 * @param opts.location Vertex AI region. @default us-central1
 */
export default async function (ctx: Context, _session: Session | null, opts: {
    /** English description of the music: genre, instruments, mood, tempo. */
    prompt: string;
    /** What the track must not contain, e.g. "drums, vocals". */
    negativePrompt?: string;
    /** Integer seed for a reproducible variant. */
    seed?: number;
    /** Destination .wav path; defaults to the cache file. */
    out?: string;
    /** Vertex AI region. @default us-central1 */
    location?: string;
}): Promise<{ path: string; bytes: number; seconds: number; cached: boolean }> {
    const prompt = String(opts.prompt ?? "").trim();
    if (!prompt) throw new Error("animator.music: prompt is required");
    const key = new Bun.CryptoHasher("sha1").update(JSON.stringify([prompt, opts.negativePrompt ?? "", opts.seed ?? null])).digest("hex").slice(0, 16);
    const dir = join(homedir(), ".hyper/cache/animator/music");
    mkdirSync(dir, { recursive: true });
    const cache = join(dir, `${key}.wav`);
    let cached = existsSync(cache);
    if (!cached) {
        const t: any = await ctx.fns.nanobanana.accessToken({});
        const token = typeof t === "string" ? t : (t.token ?? t.accessToken);
        const loc = opts.location ?? "us-central1";
        const url = `https://${loc}-aiplatform.googleapis.com/v1/projects/hs-hyper-code/locations/${loc}/publishers/google/models/lyria-002:predict`;
        const instance: Record<string, unknown> = { prompt };
        if (opts.negativePrompt) instance.negative_prompt = opts.negativePrompt;
        if (opts.seed !== undefined) instance.seed = Math.trunc(opts.seed);
        const r = await fetch(url, {
            method: "POST",
            headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
            body: JSON.stringify({ instances: [instance], parameters: opts.seed === undefined ? { sample_count: 1 } : {} }),
        });
        const j: any = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(`animator.music: Lyria ${r.status}: ${String(j?.error?.message ?? "request failed").slice(0, 300)}`);
        const b64 = j?.predictions?.[0]?.bytesBase64Encoded;
        if (!b64) throw new Error("animator.music: Lyria returned no audio (the prompt may have been blocked)");
        await Bun.write(cache, Buffer.from(b64, "base64"));
    }
    let path = cache;
    if (opts.out) {
        mkdirSync(dirname(opts.out), { recursive: true });
        await Bun.write(opts.out, Bun.file(cache));
        path = opts.out;
    }
    const bytes = Bun.file(cache).size;
    return { path, bytes, seconds: Math.round(Math.max(0, bytes - 44) / (48000 * 2 * 2) * 10) / 10, cached };
}
