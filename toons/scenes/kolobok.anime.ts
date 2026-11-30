// «Колобок»: дед просит испечь колобок, баба печёт, колобок убегает с окошка и по очереди встречает зайца, волка и медведя, а лиса его хитростью съедает. По-русски, с голосами (Gemini TTS) и звуками.
import { scene, sfx, sound, tween, wait, ease, type Stage } from "animator";
import Grandpa from "animator/heroes/grandpa";
import Granny from "animator/heroes/granny";
import forest from "animator/sets/forest";
import Critter from "animator/props/critter";

const SONG = "Я Колобок, Колобок! По амбару метён, по сусекам скребён, на сметане мешён, на окошке стужён. Я от дедушки ушёл, я от бабушки ушёл";
const STORY = "slowly and warmly, like a kind grandmother telling a Russian fairy tale to children";

// narrator: caption + voice; waits for the clip
async function tell(st: Stage, str: string) {
  const c = sound.cue({ kind: "voice", text: str, voice: "Kore", style: STORY });
  st.caption(str);
  const len = sound.length(c.id);
  await wait(len != null ? len * 1000 + 300 : 1200 + str.length * 50);
  st.caption();
}

export default scene({
  title: "Колобок",
  async play(st) {
    forest(st);
    const F = st.floor;
    const ded = Grandpa(st, 380), baba = Granny(st, 470, { voice: "Leda" });
    ded.turn(1); baba.turn(-1);
    const kolo = new Critter(st, "kolobok", 252, { y: F - 150, scale: 0.8, voice: "Puck", layer: "props" });
    kolo.hide();
    const hare = new Critter(st, "hare", 1000, { facing: -1, voice: "Fenrir", scale: 0.9 });
    const wolf = new Critter(st, "wolf", 1550, { facing: -1, voice: "Algenib" });
    const bear = new Critter(st, "bear", 2150, { facing: -1, voice: "Orus" });
    const fox = new Critter(st, "fox", 2750, { facing: -1, voice: "Aoede" });

    // 1. дед и баба
    sfx("peaceful russian village morning, birds singing, a rooster crows far away", { seconds: 8, volume: 0.5 });
    await st.zoomTo([ded, baba], 1, 70);
    await tell(st, "Жили-были дед да баба.");
    await ded.say("Испеки-ка мне, старая, колобок!", { style: "kindly, in an old man's warm voice" });
    await baba.say("Да из чего испечь-то? Муки нет.", { style: "a bit grumbling, in an old woman's voice" });
    await ded.say("По амбару помети, по сусекам поскреби — вот и наберётся.", { style: "kindly, with a smile, old man" });
    baba.setMood("smile");
    await tell(st, "Баба так и сделала: намела муки, замесила тесто на сметане и испекла колобок.");

    // 2. колобок на окошке
    await st.zoomTo({ x: 150, y: F - 260, w: 360, h: 200 }, 1100, 10);
    kolo.g.setAttribute("visibility", "visible");
    sfx("magical soft sparkle chime", { seconds: 2, volume: 0.6 });
    await tell(st, "Положила его на окошко остудиться.");
    await kolo.say("Скучно мне тут лежать!", { style: "cheerful, playful child-like voice" });
    sfx("small bouncy cartoon boing", { seconds: 1.5 });
    await kolo.hop(345, F, 70, 800);
    await st.zoomTo([ded, baba, kolo], 800, 60);
    ded.setMood("open"); baba.setMood("open");
    await baba.say("Ой, куда ты, колобок?!", { style: "surprised and worried, old woman" });
    sfx("cheerful russian folk balalaika tune, light and bouncy", { seconds: 12, volume: 0.45 });
    await tell(st, "А колобок покатился — с окна на завалинку, с завалинки на травку, да по дорожке в лес.");

    // 3. заяц
    st.follow(kolo);
    await kolo.roll(880, 0.32);
    st.follow(null);
    await st.zoomTo([kolo, hare], 700, 50);
    await hare.say("Колобок, колобок, я тебя съем!", { style: "fast, eager, a little silly hare" });
    await kolo.say("Не ешь меня, заинька, я тебе песенку спою!", { style: "cheerful, playful child-like voice" });
    await kolo.say("Я Колобок, Колобок! Я от дедушки ушёл, я от бабушки ушёл…", { text: SONG + ", и от тебя, зайца, не хитро уйти!", style: "singing a bouncy folk song, cheerful child voice" });
    hare.turn(1);
    st.follow(kolo);
    await Promise.all([kolo.roll(1430, 0.32), hare.hop(hare.x + 40, F, 25, 400)]);

    // 4. волк
    st.follow(null);
    await st.zoomTo([kolo, wolf], 700, 50);
    await wolf.say("Колобок, колобок, я тебя съем!", { style: "low, growling, hungry wolf" });
    await kolo.say("Не ешь меня, серый волк! Я от зайца ушёл — и от тебя, волк, уйду!", { text: SONG + ", я от зайца ушёл, и от тебя, волк, не хитро уйти!", style: "singing a bouncy folk song, cheerful child voice" });
    sfx("wolf howls once in a forest, cartoonish", { seconds: 3, volume: 0.6 });
    st.follow(kolo);
    await kolo.roll(2010, 0.34);

    // 5. медведь
    st.follow(null);
    await st.zoomTo([kolo, bear], 700, 50);
    await bear.say("Колобок, колобок, я тебя съем!", { style: "very deep, slow, sleepy bear voice" });
    await kolo.say("Где тебе, косолапому! Я от волка ушёл — и от тебя, медведь, уйду!", { text: SONG + ", я от зайца ушёл, я от волка ушёл, и от тебя, медведь, не хитро уйти!", style: "singing a bouncy folk song, cheerful and boastful child voice" });
    sfx("bear grumbling growl, cartoonish", { seconds: 2, volume: 0.6 });
    st.follow(kolo);
    await kolo.roll(2600, 0.34);

    // 6. лиса
    st.follow(null);
    await st.zoomTo([kolo, fox], 800, 50);
    await fox.say("Здравствуй, колобок! Какой ты пригоженький, румяненький!", { style: "sweet, flattering, sly fox voice" });
    await kolo.say("Я от зайца ушёл, я от волка ушёл, от медведя ушёл — и от тебя, лиса, уйду!", { text: SONG + ", я от зайца ушёл, я от волка ушёл, от медведя ушёл, от тебя, лиса, и подавно уйду!", style: "singing a bouncy folk song, proud child voice" });
    await fox.say("Ах, какая песенка! Да стара я, плохо слышу. Сядь ко мне на носок да спой ещё разок!", { style: "sweet, sly, pretending to be old and deaf" });
    sfx("small bouncy cartoon boing", { seconds: 1.5 });
    await kolo.hop(fox.x - 80, F - 72, 60, 700);
    await st.zoomTo(fox.bounds(), 600, 30);
    await kolo.say("Я Колобок, Колобок!", { style: "singing loudly and happily, child voice" });
    sfx("cartoon snap and a big gulp", { seconds: 1.5 });
    await tween(kolo, { scale: 0.05, x: fox.x - 60 }, 250, ease.inOut);
    kolo.hide();
    await wait(500);
    await fox.say("Ам! Вкусно!", { style: "smug, satisfied sly fox" });

    // 7. конец
    await st.zoomTo({ x: fox.x - 480, y: 0, w: 960, h: 540 }, 1200, 0);
    sfx("gentle russian folk melody on balalaika, ending theme", { seconds: 6, volume: 0.6 });
    await tell(st, "Тут и сказке конец, а кто слушал — молодец!");
    st.caption("КОНЕЦ");
    await wait(2000);
  },
});
