// "At the doctor's": a grandmother with high blood pressure and Pete with a bruised arm; the doctor fills in their records.
import { scene, wait } from "animator";
import Doctor from "animator/heroes/doctor";
import Granny from "animator/heroes/granny";
import Mom from "animator/heroes/mom";
import Kid from "animator/heroes/kid";
import clinic from "animator/sets/clinic";
import MedCard from "animator/props/medcard";

export default scene({
  title: "At the doctor's",
  async play(st) {
  clinic(st);
  const card = new MedCard(st);
  const doc = Doctor(st, 812);
  const granny = Granny(st, -60);
  const mom = Mom(st, -80);
  const kid = Kid(st, -130, { bandage: true });
  const key = card.keyboard();
  doc.facing = -1;
  const typeIn = async (field: string, val: string) => { doc.facing = -1; doc.startTyping(key.x, key.y); await card.type(field, val); doc.stopTyping(); };

  // 1. wide shot: the queue gathers
  st.caption('A clinic. Morning, the physician\'s office.');
  await wait(1600);
  st.caption('');
  await Promise.all([granny.walkTo(250), (async () => { await wait(1200); await mom.walkTo(175); })(), (async () => { await wait(1500); await kid.walkTo(118); })()]);
  kid.facing = 1;
  await doc.say('Next, please come in!');
  await granny.say('That\'s me, dear!');
  await granny.walkTo(495); granny.facing = 1;

  // 2. close: grandmother and doctor
  await st.zoomTo([granny, doc], 1300, 40);
  await doc.say('Hello! What is your name?');
  await granny.say('Valentina Smith');
  card.open('0412');
  await st.zoomTo(card, 1200, 14);                       // 3. close: the monitor
  await typeIn('name', 'Valentina Smith');
  await typeIn('age', '76');
  await st.zoomTo([granny, doc], 1100, 40);
  await doc.say('What seems to be the trouble?');
  granny.setMood('sad');
  await st.zoomTo(granny.face(), 1000, 45);              // 4. extreme close-up: the face
  await granny.say('I feel dizzy, my blood pressure jumps…');
  await st.zoomTo([granny, doc], 1000, 40);
  await doc.say('Let\'s measure it.');
  await doc.reachTo(granny.x + 30, st.floor - 95, 500);
  await wait(900);
  await doc.lower();
  await doc.say('150 over 95. A bit high.');
  await st.zoomTo(card, 1100, 14);
  await typeIn('complaint', 'dizziness, BP spikes');
  await typeIn('vitals', 'BP 150/95, pulse 78');
  await typeIn('diagnosis', 'Hypertension, stage 1');
  await card.save();
  await st.zoomTo([granny, doc], 1100, 40);
  granny.setMood('smile');
  await doc.say('Pills in the morning, check-up in a week.');
  await granny.say('Thank you, doctor!');
  await st.wide(1200);
  await granny.walkTo(-70);

  // 5. second visit: mother and son
  await doc.say('Next!');
  kid.setMood('sad');
  await Promise.all([mom.walkTo(470), (async () => { await wait(300); await kid.walkTo(520); })()]);
  mom.facing = 1; kid.facing = 1;
  await st.zoomTo([mom, kid, doc], 1300, 35);
  await mom.say('Hello, this is Pete Johnson.');
  await kid.say('I fell off my bike!');
  await st.zoomTo(kid, 1000, 25);                        // close: Pete
  kid.reachTo(kid.x + 70, st.floor - 60, 500);        // shows the sore arm
  await kid.say('My arm hurts, right here…');
  await kid.lower();
  card.open('0413');
  await st.zoomTo(card, 1200, 14);
  await typeIn('name', 'Pete Johnson');
  await typeIn('age', '7');
  await typeIn('complaint', 'forearm bruise after a fall');
  await st.zoomTo([mom, kid, doc], 1100, 35);
  await doc.say('Wiggle your fingers. Great!');
  kid.setMood('smile');
  await doc.say('No fracture — just a bruise.');
  await st.zoomTo(card, 1000, 14);
  await typeIn('vitals', 'mild swelling, full movement');
  await typeIn('diagnosis', 'Bruised left forearm');
  await card.save();
  await st.zoomTo([mom, kid, doc], 1100, 35);
  await mom.say('Thank you so much!');
  await kid.wave(1100);

  // 6. ending
  await st.wide(1400);
  await Promise.all([mom.walkTo(-80), (async () => { await wait(150); await kid.walkTo(-40); })()]);
  doc.facing = -1;
  st.caption('Every visit is a new entry in the record.');
  await doc.wave(1500);
  },
});

