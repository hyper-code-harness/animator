// «Приём у терапевта»: бабушка с давлением и Петя с ушибом у терапевта; доктор заполняет медкарту.
import { scene, wait } from "animator";
import Doctor from "animator/heroes/doctor";
import Granny from "animator/heroes/granny";
import Mom from "animator/heroes/mom";
import Kid from "animator/heroes/kid";
import clinic from "animator/sets/clinic";
import MedCard from "animator/props/medcard";

export default scene({
  title: 'Приём у терапевта',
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

  // 1. общий план: очередь собирается
  st.caption('Поликлиника. Утро, кабинет терапевта.');
  await wait(1600);
  st.caption('');
  await Promise.all([granny.walkTo(250), (async () => { await wait(1200); await mom.walkTo(175); })(), (async () => { await wait(1500); await kid.walkTo(118); })()]);
  kid.facing = 1;
  await doc.say('Следующий, проходите!');
  await granny.say('Это я, милок!');
  await granny.walkTo(495); granny.facing = 1;

  // 2. крупно: бабушка и доктор
  await st.zoomTo([granny, doc], 1300, 40);
  await doc.say('Здравствуйте! Как вас зовут?');
  await granny.say('Смирнова Валентина Петровна');
  card.open('0412');
  await st.zoomTo(card, 1200, 14);                       // 3. крупно: монитор
  await typeIn('name', 'Смирнова Валентина Петровна');
  await typeIn('age', '76 лет');
  await st.zoomTo([granny, doc], 1100, 40);
  await doc.say('Что беспокоит?');
  granny.setMood('sad');
  await st.zoomTo(granny.face(), 1000, 45);              // 4. совсем крупно: лицо
  await granny.say('Голова кружится, давление скачет…');
  await st.zoomTo([granny, doc], 1000, 40);
  await doc.say('Давайте измерим.');
  await doc.reachTo(granny.x + 30, st.floor - 95, 500);
  await wait(900);
  await doc.lower();
  await doc.say('150 на 95. Высоковато.');
  await st.zoomTo(card, 1100, 14);
  await typeIn('complaint', 'головокружение, скачки давления');
  await typeIn('vitals', 'АД 150/95, пульс 78');
  await typeIn('diagnosis', 'Гипертензия, 1 ст.');
  await card.save();
  await st.zoomTo([granny, doc], 1100, 40);
  granny.setMood('smile');
  await doc.say('Таблетки утром и на контроль через неделю.');
  await granny.say('Спасибо, доктор!');
  await st.wide(1200);
  await granny.walkTo(-70);

  // 5. второй визит: мама и сын
  await doc.say('Следующий!');
  kid.setMood('sad');
  await Promise.all([mom.walkTo(470), (async () => { await wait(300); await kid.walkTo(520); })()]);
  mom.facing = 1; kid.facing = 1;
  await st.zoomTo([mom, kid, doc], 1300, 35);
  await mom.say('Здравствуйте, это Петя Иванов.');
  await kid.say('Я упал с велика!');
  await st.zoomTo(kid, 1000, 25);                        // крупно: Петя
  kid.reachTo(kid.x + 70, st.floor - 60, 500);        // показывает больную руку
  await kid.say('Рука болит, вот тут…');
  await kid.lower();
  card.open('0413');
  await st.zoomTo(card, 1200, 14);
  await typeIn('name', 'Иванов Пётр');
  await typeIn('age', '7 лет');
  await typeIn('complaint', 'ушиб предплечья после падения');
  await st.zoomTo([mom, kid, doc], 1100, 35);
  await doc.say('Пошевели пальцами. Отлично!');
  kid.setMood('smile');
  await doc.say('Перелома нет — просто ушиб.');
  await st.zoomTo(card, 1000, 14);
  await typeIn('vitals', 'отёк небольшой, движения сохранены');
  await typeIn('diagnosis', 'Ушиб левого предплечья');
  await card.save();
  await st.zoomTo([mom, kid, doc], 1100, 35);
  await mom.say('Спасибо большое!');
  await kid.wave(1100);

  // 6. финал
  await st.wide(1400);
  await Promise.all([mom.walkTo(-80), (async () => { await wait(150); await kid.walkTo(-40); })()]);
  doc.facing = -1;
  st.caption('Каждый визит — новая запись в медкарте.');
  await doc.wave(1500);
  },
});

