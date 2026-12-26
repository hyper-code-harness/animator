/** The plan of one scene, written before its code: `<scene>.plan.json` next to `<scene>.anime.ts`. */
export type ScenePlan = {
    title: string;
    /** What the scene is about, in one sentence. */
    about: string;
    /** The story in four lines. */
    story: { situation: string; conflict: string; change: string; ending: string };
    viewer: { understands: string; feels: string; leavesWith: string };
    /** Whose experience leads the scene. */
    pov: string;
    /** What the viewer learns and when: together with the hero, or before the hero. */
    reveal: string;
    /** Conditions true in every shot: light, colour, place, direction of movement, number of people. */
    constants?: string[];
    /** Samples, each with a role. */
    references?: { name: string; path?: string; role: string; take: string; ignore?: string }[];
    shots: PlanShot[];
    /** What must not appear. */
    bans?: string[];
    /** Exact state of the last frame. */
    finalFrame: string;
};
export type PlanShot = {
    id: string;
    size: "wide" | "full" | "medium" | "close" | "detail";
    /** Who or what the camera looks at. */
    on: string;
    /** The one clear change of this shot. */
    action: string;
    start: string;
    end: string;
    seconds: number;
    /** Camera position and move; omitted = static. */
    camera?: string;
    /** Position of the subject in the frame. */
    at?: "left" | "center" | "right";
    speaker?: string;
    line?: string;
    sound?: string;
    /** Why this shot is needed. */
    why?: string;
};
