// "High noon": the outlaw Black Jack calls the sheriff out of his office; a standoff on the main street, the clock strikes twelve, the sheriff is faster. Voiced (Gemini TTS) with sound effects.
import { ease, scene, sfx, tween, wait } from "animator";
import Sheriff from "animator/heroes/sheriff";
import Outlaw from "animator/heroes/outlaw";
import Bartender from "animator/heroes/bartender";
import western from "animator/sets/western";
import Revolver from "animator/props/revolver";
import Tumbleweed from "animator/props/tumbleweed";

export default scene({
  title: "High noon",
  async play(st) {
    western(st);
    const barman = Bartender(st, 135, { layer: "behind" });
    const jack = Outlaw(st, -60);
    const sheriff = Sheriff(st, 860, { layer: "behind" });
    const weed = new Tumbleweed(st, -80);
    const jackGun = new Revolver(st, jack), sheriffGun = new Revolver(st, sheriff);
    sheriff.turn(-1); barman.turn(1); barman.setMood("flat");

    // 1. a dead quiet town
    sfx("desert wind howling across an empty western town, distant crow", { seconds: 8, volume: 0.6 });
    st.caption("Dry Gulch. Five minutes to noon.");
    weed.roll(1100, 5000);
    await wait(2600);
    st.caption();

    // 2. Black Jack walks out of the saloon
    sfx("saloon swinging doors creak open, then heavy cowboy boots with jingling spurs on dirt", { seconds: 4 });
    jack.setMood("flat");
    await jack.walkTo(300, 0.35);
    await st.zoomTo([jack, barman], 900, 60);
    await jack.say("Sheriff! I know you're in there. Come on out!", { style: "menacingly, shouting, in a rough gravelly western drawl" });
    await barman.say("Oh, lordy... not again.", { style: "in a nervous terrified whisper" });

    // 3. the sheriff steps out
    await st.wide(900);
    sheriff.layer("front");
    sfx("wooden door opens slowly with a long creak", { seconds: 2 });
    await sheriff.walkTo(660, 0.3);
    sheriff.setMood("flat");
    await st.zoomTo([jack, sheriff], 1000, 40);
    await sheriff.say("This town ain't big enough for the both of us, Jack.", { style: "slowly and calmly, in a deep tired voice with dry humour" });
    await jack.say("Then one of us is leavin'. In a pine box.", { style: "with a low gravelly sneer" });

    // 4. the standoff: close-ups, the clock strikes twelve
    sfx("spaghetti western harmonica, a slow tense standoff melody", { seconds: 10, volume: 0.7 });
    await st.zoomTo(jack.face(), 700, 14);
    await wait(900);
    await st.zoomTo(sheriff.face(), 700, 14);
    await wait(900);
    sfx("a church bell tolls twelve times slowly in the distance", { seconds: 6, volume: 0.8 });
    await st.zoomTo([jack, sheriff], 600, 30);
    await wait(2200);

    // 5. draw!
    await Promise.all([jackGun.draw(sheriff, 260), sheriffGun.draw(jack, 200)]);
    sfx("single loud revolver gunshot with a long echo in a canyon", { seconds: 3 });
    await sheriffGun.fire();
    await wait(120);
    sfx("revolver gunshot, a bullet ricochet whizzing away", { seconds: 2, volume: 0.8 });
    jackGun.fire();
    jack.setMood("open");
    await wait(300);
    jackGun.holster();
    await jack.say("You... got me...", { style: "weakly, gasping, surprised" });
    sfx("body falls heavily into the dust", { seconds: 1.5 });
    await tween(jack, { tilt: -85, lift: 0 }, 700, ease.out);
    jack.setMood("sad");

    // 6. the sheriff walks away
    await wait(500);
    sheriffGun.holster();
    sheriff.setMood("smile");
    await st.zoomTo([sheriff, barman], 900, 60);
    await sheriff.say("Should've stayed in the saloon, Jack.", { style: "quietly and dryly, almost to himself" });
    await barman.say("Drinks are on the house, Sheriff!", { style: "cheerfully, relieved but a bit shaky" });
    await st.wide(1100);
    sfx("a lonely western whistle melody, ending theme", { seconds: 6, volume: 0.7 });
    st.caption("THE END");
    sheriff.turn(1);
    await sheriff.walkTo(1050, 0.3);
    await wait(1200);
  },
});
