// "The last minute": a striker of the Reds beats a defender, shoots, the keeper dives — goal; the crowd and the referee react.
import { scene, wait } from "animator";
import Striker from "animator/heroes/striker";
import Defender from "animator/heroes/defender";
import Goalkeeper from "animator/heroes/goalkeeper";
import Referee from "animator/heroes/referee";
import stadium, { goal } from "animator/sets/stadium";
import Ball from "animator/props/ball";

export default scene({
  title: "Football: the last minute",
  async play(st) {
    const pitch = stadium(st, { home: "REDS 0", away: "0 BLUES" });
    const ref = Referee(st, 300, { layer: "behind" });
    const keeper = Goalkeeper(st, 815);
    const def = Defender(st, 620);
    const striker = Striker(st, 80);
    const ball = new Ball(st, 120);
    keeper.turn(-1); def.turn(-1); ref.turn(1);

    // 1. wide: the last minute
    st.caption("90th minute. 0 : 0.");
    await wait(1800);
    st.caption();

    // 2. the striker dribbles towards the defender
    await st.zoomTo([striker, ball, def], 1200, 60);
    for (const x of [220, 330, 440]) {
      await Promise.all([striker.walkTo(x - 30, 0.32), (async () => { await striker.kick(260); await ball.roll(x + 10, 500); })()]);
    }
    await def.say("You shall not pass!");
    await def.walkTo(520, 0.3);

    // 3. the trick: the ball goes over the defender
    await striker.kick();
    await Promise.all([ball.kick(600, st.floor - 9, 90, 700), def.jump(30, 600)]);
    def.setMood("sad");
    await striker.walkTo(575, 0.4);

    // 4. face to face with the keeper
    await st.zoomTo([striker, keeper, ball], 1000, 50);
    keeper.setMood("flat");
    await keeper.say("Come on, then.");

    // 5. the shot — slow camera on the goal
    await striker.kick(380);
    const shot = ball.kick(goal.x + 38, goal.y + 40, 60, 650);
    await wait(150);
    const dive = keeper.dive(keeper.x - 45, 450);          // dives the wrong way
    await st.zoomTo(goal, 600, 40);
    await Promise.all([shot, dive]);
    await ball.drop();

    // 6. goal!
    st.caption("GOAL! 1 : 0");
    pitch.score("REDS 1  —  0 BLUES");
    await st.zoomTo([striker, keeper], 900, 50);
    striker.setMood("open");
    await Promise.all([striker.jump(50, 600), striker.say("GOOOAL!")]);
    await keeper.getUp();
    keeper.setMood("sad");
    await keeper.say("Next time…");
    st.caption();

    // 7. the referee blows the final whistle
    await st.wide(1200);
    await ref.walkTo(420, 0.3);
    await ref.raiseArm();
    await ref.say("Full time!");
    striker.setMood("smile");
    st.caption("REDS win 1 : 0");
    await Promise.all([striker.wave(1800), ref.lower()]);
    await wait(800);
  },
});
