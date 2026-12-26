import { scene, wait } from "animator";
import Doctor from "animator/heroes/doctor";
import Kid from "animator/heroes/kid";
import clinic from "animator/sets/clinic";
// Example of the directing workflow: written from checkup.plan.json, one comment per shot.

export default scene({
  title: "It won't hurt",
  async play(st) {
    clinic(st);
    const doc = Doctor(st, 640), kid = Kid(st, -60, { bandage: true });
    doc.turn(-1); doc.setMood("smile"); kid.setMood("flat");
    // 1 wide: the place
    await kid.walkTo(470); await wait(400);
    // 2 medium: the doctor promises
    st.shot(doc, "medium", { at: "right" });
    await doc.say("It won't hurt. At all.", 2300);
    // 3 close on the listener, the line is off screen
    st.shot(kid, "close", { at: "left" });
    const line = doc.say("I have done this… once.", 2600);
    await wait(1500); kid.setMood("sad"); await line; await wait(400);
    // 4 close, silence
    st.shot(doc, "close", { at: "right" });
    await wait(800); doc.setMood("sad"); await wait(1200);
    // 5 medium: the boy decides
    st.shot(kid, "medium", { at: "left" });
    await wait(500); kid.setMood("smile");
    await kid.say("First time? I'll help you.", 2400);
    // 6 pull back
    await Promise.all([st.shot(kid, "wide", { ms: 1800 }), kid.reachTo(kid.x + 70, st.floor - 60)]);
    doc.setMood("smile"); await wait(1800);
  },
});
