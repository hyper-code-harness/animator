// "Drive home": an office worker leaves work, drives his red convertible through town and fields at sunset, and gets home.
import { scene, wait } from "animator";
import Commuter from "animator/heroes/commuter";
import commute from "animator/sets/commute";
import Convertible from "animator/props/convertible";

export default scene({
  title: "Drive home",
  async play(st) {
    const road = commute(st);
    const car = new Convertible(st, 330);
    const man = Commuter(st, 80);
    man.setMood("flat");

    // 1. the end of the working day
    st.caption("6 pm. The working day is over.");
    await wait(1500);
    await st.zoomTo([man, car], 1200, 50);
    st.caption();
    await man.say("Finally!");
    man.setMood("smile");
    await man.walkTo(car.x - 140);
    await car.seat(man);
    await man.say("Home, sweet home…");

    // 2. on the road: the camera follows the car, the sky turns to sunset
    await st.wide(900);
    st.follow(car);
    const trip = car.drive(road.house.x - 260, 16000);
    await wait(2500);
    st.caption("Through the town…");
    await wait(4500);
    st.caption("…and out into the fields.");
    await wait(4000);
    st.caption();
    await man.say("What a sunset!");
    await trip;
    st.follow(null);

    // 3. home
    await st.zoomTo({ x: road.house.x - 420, y: st.floor - 290, w: 720, h: 330 }, 1200, 0);
    await car.unseat();
    await man.walkTo(road.house.door, 0.2);
    await man.turn(-1);
    await man.say("I'm home!");
    await man.wave(1400);
    st.caption("Home before dark.");
    await wait(1500);
  },
});
