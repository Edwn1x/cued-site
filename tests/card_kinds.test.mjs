// Row kinds (2026-12-27). The card drew every row as weight × reps, which only fits people who lift. The backend
// now gives each exercise a `kind` (load / reps / added / hold / dist) and an optional `detail`, and each set its
// seconds and metres; the page draws, edits and totals a row by its kind. A kind it does not know is drawn as the
// row's own text and a done tick. Red-first for all of it; the lifter's card is held still by card_no_change.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot, fixture, climber, kex, kset, set } from './harness.mjs';

const exBox = (c, label) => [...c.document.querySelectorAll('.ex')].find((b) => b.querySelector('.name span').firstChild.textContent === label);
const openEdit = (c, id) => { c.rowFor(id).querySelector('.nums').click(); return c.rowFor(id).querySelector('.edit'); };
const steppers = (ed) => [...ed.querySelectorAll('.stepper')].map((s) => {
  const [minus, plus] = s.querySelectorAll('button');
  return { label: s.querySelector('.lbl').textContent, input: s.querySelector('input'), minus, plus };
});
const save = (c, id) => c.rowFor(id).querySelector('.edit .acts .btn:not(.ghost)').click();
const type = (c, input, value) => { input.value = value; input.dispatchEvent(new c.window.Event('input', { bubbles: true })); };
const edited = (c, id) => c.rowFor(id).querySelector('.nums').classList.contains('edited');
const vol = (c) => c.document.getElementById('vol');
const last = (c) => c.wire[c.wire.length - 1];

// One exercise of each kind, with the rows that read differently.
function every() {
  return climber({
    kinds: ['load', 'reps', 'added', 'hold', 'dist'],
    exercises: [
      kex('squat', 'load', [kset(1, { w: 185, r: 5 })]),
      kex('push_up', 'reps', [kset(2, { r: 12 })]),
      kex('weighted_pull_up', 'added', [kset(3, { w: 45, r: 5 }), kset(4, { w: 0, r: 5 }), kset(5, { w: 22.5, r: 3 })]),
      kex('dead_hang', 'hold', [kset(6, { s: 10 }), kset(7, { w: 20, s: 10 }), kset(8, { s: 10 }, false, { actual_seconds: 7, edited: true })], '20 mm edge'),
      kex('track_repeats', 'dist', [kset(9, { m: 400, s: 92 }), kset(10, { m: 400 }), kset(11, { m: 1609.344, s: 3725 }), kset(12, { m: 804.672 }),
                                    kset(13, { m: 1000 }), kset(14, { m: 1500 }), kset(15, { m: 1200 }), kset(16, { m: 5000, s: 1500 })]),
    ],
    set_count: 16,
  });
}

// ── how a row reads ──────────────────────────────────────────────────────────

test('a row reads by its kind', async () => {
  const c = await boot(every());
  try {
    const reads = { 1: '185 × 5', 2: '12', 3: '+45 × 5', 4: '5', 5: '+22.5 × 3', 6: '10 s', 7: '+20 · 10 s', 8: '7 s',
                    9: '400 m in 1:32', 10: '400 m', 11: '1 mi in 1:02:05', 12: '0.5 mi', 13: '1 km', 14: '1.5 km', 15: '1200 m', 16: '5 km in 25:00' };
    for (const [id, text] of Object.entries(reads)) assert.equal(c.text(id), text, 'set ' + id);
    assert.deepEqual(c.errors, []);
  } finally { c.close(); }
});

test('the detail sits small under the exercise name, and only where there is one', async () => {
  const c = await boot(climber());
  try {
    const hang = exBox(c, 'dead hang'), pull = exBox(c, 'weighted pull up');
    assert.equal(hang.querySelector('.detail').textContent, '20 mm edge');
    assert.equal(hang.querySelector('.name').nextElementSibling, hang.querySelector('.sub'), 'one gray line right under the name, above the rows');
    assert.equal(hang.querySelector('.sub').firstChild, hang.querySelector('.detail'));
    assert.equal(exBox(c, 'lock off').querySelector('.detail').textContent, '90°, each side');
    assert.equal(pull.querySelector('.detail'), null, 'an empty detail draws nothing');
    assert.equal(pull.querySelector('.sub'), null, 'and no empty line');
  } finally { c.close(); }
});

test('an exercise whose kind is load, with nothing else new, is drawn as the row there always was', async () => {
  const plain = await boot(fixture());
  const st = fixture();
  for (const ex of st.exercises) { ex.kind = 'load'; ex.detail = ''; for (const s of ex.sets) Object.assign(s, { planned_seconds: null, actual_seconds: null, planned_distance_m: null, actual_distance_m: null, text: '135 × 8' }); }
  const c = await boot(st);
  try {
    assert.equal(c.document.getElementById('app').innerHTML, plain.document.getElementById('app').innerHTML);
    assert.equal(c.document.getElementById('footer').outerHTML, plain.document.getElementById('footer').outerHTML);
  } finally { c.close(); plain.close(); }
});

test('ticking a hold keeps its text, and saves only that it was done', async () => {
  const c = await boot(climber());
  try {
    c.tap(c.rowFor(41).querySelector('.circle'));
    assert.ok(c.rowFor(41).classList.contains('done'));
    assert.equal(c.text(41), '10 s', 'right away');
    await c.settle();
    assert.equal(last(c), 'POST /card/api/set/41 {"done":true}');
    assert.equal(c.text(41), '10 s', 'and once the backend has answered');
    assert.ok(c.rowFor(41).classList.contains('done'));
    assert.equal(c.document.getElementById('prog').textContent, '1 of 6 sets');
  } finally { c.close(); }
});

test('unticking a set clears what was held: the row reads the plan again, at once', async () => {
  const st = climber();
  st.exercises[1].sets[0] = kset(41, { s: 10 }, true, { actual_seconds: 7, edited: true });
  st.done_count = 1;
  const c = await boot(st);
  try {
    assert.equal(c.text(41), '7 s');
    assert.ok(edited(c, 41));
    c.tap(c.rowFor(41).querySelector('.circle'));
    assert.equal(c.text(41), '10 s');
    assert.ok(!edited(c, 41));
    assert.ok(!c.rowFor(41).classList.contains('done'));
    await c.settle();
    assert.equal(last(c), 'POST /card/api/set/41 {"done":false}');
    assert.equal(c.text(41), '10 s');
  } finally { c.close(); }
});

// ── a kind the page does not know ────────────────────────────────────────────

test('a kind the page does not know is the row\'s text and a tick: it opens, and a tap ticks it', async () => {
  const st = climber({ exercises: [
    kex('farmer_carry', 'carry', [kset(61, { w: 70 }, false, { text: '40 m' }), kset(62, { w: 70 }, false, { text: '40 m' })], 'each hand'),
    kex('sled_push', 'sled', [kset(71, {}, false, { text: undefined })]),
    kex('dead_hang', 'hold', [kset(41, { s: 10 })]),
  ], set_count: 4 });
  delete st.exercises[1].sets[0].text;
  const c = await boot(st);
  try {
    assert.ok(exBox(c, 'farmer carry'), 'the exercise is on the card');
    assert.equal(exBox(c, 'farmer carry').querySelector('.detail').textContent, 'each hand');
    assert.equal(c.text(61), '40 m');
    assert.equal(c.text(71), '', 'no text sent: an empty row, still a row');
    assert.ok(c.rowFor(71).querySelector('.circle'));
    assert.equal(c.text(41), '10 s', 'the rows it does know are untouched by the one it does not');

    c.press(c.rowFor(61).querySelector('.nums'));           // a finger on the text: there is nothing to edit, so it ticks
    assert.equal(c.document.querySelector('.edit'), null, 'no edit panel');
    assert.ok(c.rowFor(61).classList.contains('done'));
    await c.settle();
    assert.equal(last(c), 'POST /card/api/set/61 {"done":true}');
    assert.equal(c.text(61), '40 m');
    assert.equal(c.document.getElementById('prog').textContent, '1 of 4 sets');

    c.tap(c.rowFor(62).querySelector('.circle'));
    await c.settle();
    assert.equal(last(c), 'POST /card/api/set/62 {"done":true}');
    assert.deepEqual(c.errors, [], 'nothing thrown');
  } finally { c.close(); }
});

test('a kind the page does not know still unticks', async () => {
  const st = climber({ exercises: [kex('farmer_carry', 'carry', [kset(61, { w: 70 }, true, { text: '40 m' })])], set_count: 1, done_count: 1 });
  const c = await boot(st);
  try {
    c.document.querySelector('.ex .fold').click();         // every set done: the exercise is folded to one line until it is opened
    c.tap(c.rowFor(61).querySelector('.circle'));
    await c.settle();
    assert.equal(last(c), 'POST /card/api/set/61 {"done":false}');
    assert.ok(!c.rowFor(61).classList.contains('done'));
    assert.deepEqual(c.errors, []);
  } finally { c.close(); }
});

test('new keys of the wrong shape never break the card', async () => {
  const st = climber({ goal: { not: 'a string' }, benchmarks: 'nope', kinds: 'load', timer: 'yes' });
  st.exercises[0].kind = 7; st.exercises[0].detail = { a: 1 };
  st.exercises[1].sets[0].planned_seconds = undefined;
  const c = await boot(st);
  try {
    assert.equal(c.rows().length, 6);
    assert.equal(c.text(31), '45 × 5', 'a kind that is not a string reads as the row there always was');
    assert.equal(c.document.querySelector('.aim'), null);
    assert.equal(c.document.querySelector('.kinds'), null);
    assert.deepEqual(c.errors, []);
  } finally { c.close(); }
});

// ── the edit panel ───────────────────────────────────────────────────────────

test('edit, weight × reps (kind load): lb in fives and reps, as always', async () => {
  const c = await boot(every());
  try {
    const s = steppers(openEdit(c, 1));
    assert.deepEqual(s.map((x) => x.label), ['lb', 'reps']);
    assert.deepEqual(s.map((x) => x.input.value), ['185', '5']);
    s[0].plus.click();
    assert.equal(s[0].input.value, '190');
    save(c, 1);
    await c.settle();
    assert.equal(last(c), 'POST /card/api/set/1 {"actual_weight":190,"actual_reps":5}');
    assert.equal(c.text(1), '190 × 5');
  } finally { c.close(); }
});

test('edit, just reps: one stepper, and only reps are saved', async () => {
  const c = await boot(every());
  try {
    const s = steppers(openEdit(c, 2));
    assert.deepEqual(s.map((x) => x.label), ['reps']);
    assert.equal(s[0].input.value, '12');
    s[0].plus.click();
    save(c, 2);
    assert.equal(c.text(2), '13', 'the row reads the new number at once');
    assert.ok(edited(c, 2), 'and carries the edited dot');
    await c.settle();
    assert.equal(last(c), 'POST /card/api/set/2 {"actual_reps":13}');
    assert.equal(c.text(2), '13');
    assert.ok(edited(c, 2));
    assert.ok(!c.rowFor(2).classList.contains('done'), 'saving numbers does not tick the set');
  } finally { c.close(); }
});

test('edit, added weight: +lb in 2.5s (never below 0) and reps', async () => {
  const c = await boot(every());
  try {
    let s = steppers(openEdit(c, 3));
    assert.deepEqual(s.map((x) => x.label), ['+lb', 'reps']);
    assert.deepEqual(s.map((x) => x.input.value), ['45', '5']);
    s[0].plus.click();
    assert.equal(s[0].input.value, '47.5');
    save(c, 3);
    assert.equal(c.text(3), '+47.5 × 5');
    assert.ok(edited(c, 3));
    await c.settle();
    assert.equal(last(c), 'POST /card/api/set/3 {"actual_weight":47.5,"actual_reps":5}');

    s = steppers(openEdit(c, 4));              // nothing added yet
    s[0].minus.click();
    assert.equal(s[0].input.value, '0', 'no negative added weight');
    s[1].plus.click();
    save(c, 4);
    assert.equal(c.text(4), '6');
    await c.settle();
    assert.equal(last(c), 'POST /card/api/set/4 {"actual_weight":0,"actual_reps":6}');
  } finally { c.close(); }
});

test('edit, a hold: seconds alone when no weight is on the set', async () => {
  const c = await boot(every());
  try {
    const s = steppers(openEdit(c, 6));
    assert.deepEqual(s.map((x) => x.label), ['sec']);
    assert.equal(s[0].input.value, '10');
    s[0].minus.click(); s[0].minus.click(); s[0].minus.click();
    assert.equal(s[0].input.value, '7');
    save(c, 6);
    assert.equal(c.text(6), '7 s');
    assert.ok(edited(c, 6));
    await c.settle();
    assert.equal(last(c), 'POST /card/api/set/6 {"actual_seconds":7}');
    assert.equal(c.text(6), '7 s');
  } finally { c.close(); }
});

test('edit, a hold with weight on it: seconds and +lb, both saved', async () => {
  const c = await boot(every());
  try {
    const s = steppers(openEdit(c, 7));
    assert.deepEqual(s.map((x) => x.label), ['sec', '+lb']);
    assert.deepEqual(s.map((x) => x.input.value), ['10', '20']);
    s[1].plus.click();
    assert.equal(s[1].input.value, '22.5');
    save(c, 7);
    assert.equal(c.text(7), '+22.5 · 10 s');
    assert.ok(edited(c, 7));
    await c.settle();
    assert.equal(last(c), 'POST /card/api/set/7 {"actual_seconds":10,"actual_weight":22.5}');
  } finally { c.close(); }
});

test('edit, a hold: the weight stepper shows when only the ACTUAL weight is above 0', async () => {
  const st = climber();
  st.exercises[1].sets[0] = kset(41, { s: 10 }, false, { actual_weight: 10, edited: true });
  const c = await boot(st);
  try {
    assert.equal(c.text(41), '+10 · 10 s');
    assert.deepEqual(steppers(openEdit(c, 41)).map((x) => x.label), ['sec', '+lb']);
  } finally { c.close(); }
});

test('edit, a hold saved as it was planned carries no edited dot', async () => {
  const c = await boot(every());
  try {
    openEdit(c, 6);
    save(c, 6);
    assert.ok(!edited(c, 6));
    await c.settle();
    assert.equal(last(c), 'POST /card/api/set/6 {"actual_seconds":10}');
    assert.ok(!edited(c, 6));
  } finally { c.close(); }
});

test('edit, distance + time: the time as min and sec, saved as seconds; the distance is not edited', async () => {
  const c = await boot(every());
  try {
    let s = steppers(openEdit(c, 9));
    assert.deepEqual(s.map((x) => x.label), ['min', 'sec']);
    assert.deepEqual(s.map((x) => x.input.value), ['1', '32']);
    s[1].plus.click(); s[1].plus.click();
    save(c, 9);
    assert.equal(c.text(9), '400 m in 1:34');
    assert.ok(edited(c, 9));
    await c.settle();
    assert.equal(last(c), 'POST /card/api/set/9 {"actual_seconds":94}');

    s = steppers(openEdit(c, 10));             // no time yet
    assert.deepEqual(s.map((x) => x.input.value), ['0', '0']);
    type(c, s[0].input, '1'); type(c, s[1].input, '30');
    save(c, 10);
    assert.equal(c.text(10), '400 m in 1:30');
    await c.settle();
    assert.equal(last(c), 'POST /card/api/set/10 {"actual_seconds":90}');
    assert.equal(c.text(10), '400 m in 1:30');
  } finally { c.close(); }
});

// ── a reps row can be given weight ───────────────────────────────────────────
// A bodyweight row (push-ups, dips) used to have a weight stepper. As a `reps` row it shows reps only, so someone
// doing weighted push-ups would have nowhere to put the plate. '+ add weight' in its edit panel is the way: saved
// above 0, the backend turns the exercise into added weight and the card redraws from its answer.
const addWeight = (c, id) => c.rowFor(id).querySelector('.edit .addw');

test('edit, just reps: "+ add weight" is there under the reps stepper, and the weight stepper is not', async () => {
  const c = await boot(every());
  try {
    const ed = openEdit(c, 2);
    assert.deepEqual(steppers(ed).map((x) => x.label), ['reps']);
    assert.equal(addWeight(c, 2).textContent, '+ add weight');
    assert.equal(addWeight(c, 2).type, 'button');
    assert.deepEqual([...ed.children].map((el) => el.className), ['stepper', 'addw', 'acts'], 'under the stepper, above remove / cancel / done');
  } finally { c.close(); }
});

test('+ add weight shows the +lb stepper at 0, in 2.5s, and sends nothing; saved at 45 the body carries actual_reps and actual_weight', async () => {
  const c = await boot(every());
  try {
    openEdit(c, 2);
    addWeight(c, 2).click();
    assert.equal(addWeight(c, 2), null, 'the button gave way to the stepper');
    let s = steppers(c.rowFor(2).querySelector('.edit'));
    assert.deepEqual(s.map((x) => x.label), ['reps', '+lb']);
    assert.deepEqual(s.map((x) => x.input.value), ['12', '0']);
    s[1].plus.click();
    assert.equal(s[1].input.value, '2.5');
    s[1].minus.click(); s[1].minus.click();
    assert.equal(s[1].input.value, '0', 'never below 0');
    assert.ok(c.rowFor(2).classList.contains('editing'), 'the panel stayed open');
    assert.equal(c.posts().length, 0, 'nothing is sent until they save');

    type(c, s[1].input, '45');
    save(c, 2);
    assert.equal(c.text(2), '+45 × 12', 'the row reads the weight at once');
    assert.ok(edited(c, 2));
    await c.settle();
    assert.equal(last(c), 'POST /card/api/set/2 {"actual_reps":12,"actual_weight":45}');
    assert.deepEqual(c.posts()[0].body, { actual_reps: 12, actual_weight: 45 });
    assert.equal(c.posts().length, 1);
  } finally { c.close(); }
});

test('the backend answers with the exercise as added weight: the card redraws from that, and the row edits as an added row', async () => {
  const c = await boot(every());
  try {
    openEdit(c, 2);
    addWeight(c, 2).click();
    type(c, steppers(c.rowFor(2).querySelector('.edit'))[1].input, '45');
    save(c, 2);
    await c.settle();
    assert.equal(c.state.exercises[1].kind, 'added', '(the stub backend did its half)');
    assert.equal(c.text(2), '+45 × 12');
    const ed = openEdit(c, 2);
    assert.deepEqual(steppers(ed).map((x) => x.label), ['+lb', 'reps']);
    assert.deepEqual(steppers(ed).map((x) => x.input.value), ['45', '12']);
    assert.equal(addWeight(c, 2), null, 'an added row has its weight stepper already');
    assert.deepEqual(c.errors, []);
  } finally { c.close(); }
});

test('a save that never touched + add weight carries no actual_weight', async () => {
  const c = await boot(every());
  try {
    openEdit(c, 2);
    save(c, 2);
    await c.settle();
    assert.equal(last(c), 'POST /card/api/set/2 {"actual_reps":12}');
    assert.ok(!('actual_weight' in c.posts()[0].body));
    assert.equal(c.text(2), '12');
    assert.equal(c.state.exercises[1].kind, 'reps');
  } finally { c.close(); }
});

test('weight shown and left at 0, or taken back to 0, is not sent: the row stays just reps', async () => {
  const c = await boot(every());
  try {
    openEdit(c, 2);
    addWeight(c, 2).click();
    const s = steppers(c.rowFor(2).querySelector('.edit'));
    s[1].plus.click(); s[1].minus.click();
    s[0].plus.click();
    save(c, 2);
    assert.equal(c.text(2), '13', 'never "+0 × 13"');
    await c.settle();
    assert.equal(last(c), 'POST /card/api/set/2 {"actual_reps":13}');
    assert.equal(c.text(2), '13');
  } finally { c.close(); }
});

test('a just-reps row with a weight of 0 on it reads as the reps alone', async () => {
  const st = every();
  st.exercises[1].sets = [kset(2, { r: 12 }, true), kset(20, { r: 12 }, false, { actual_weight: 0, actual_reps: 10, edited: true })];
  const c = await boot(st);
  try {
    assert.equal(c.text(2), '12');
    assert.equal(c.text(20), '10');
  } finally { c.close(); }
});

test('+ add weight is only on a just-reps row: not weight × reps, added weight, a hold, a distance, or a legacy row', async () => {
  const c = await boot(every());
  const legacy = await boot(fixture({ exercises: [{ slug: 'push_up', label: 'push up', bodyweight: true, sets: [set(11, 0, 12)] }], volume_lb: 0, done_count: 0, set_count: 1 }));
  try {
    for (const id of [1, 3, 4, 6, 7, 9]) {
      const ed = openEdit(c, id);
      assert.equal(ed.querySelector('.addw'), null, 'set ' + id);
      ed.querySelector('.acts .btn.ghost').click();
    }
    const ed = openEdit(legacy, 11);    // no kinds on the state: the bodyweight row keeps the lb stepper it always had
    assert.equal(ed.querySelector('.addw'), null);
    assert.deepEqual(steppers(ed).map((x) => x.label), ['lb', 'reps']);
    assert.equal(c.document.querySelector('.addw'), null);
  } finally { c.close(); legacy.close(); }
});

test('every edit panel keeps remove set, cancel and done', async () => {
  const c = await boot(every());
  try {
    for (const id of [2, 3, 6, 9]) {
      const ed = openEdit(c, id);
      assert.deepEqual([...ed.querySelectorAll('.acts button')].map((b) => b.textContent), ['remove set', 'cancel', 'done'], 'set ' + id);
      ed.querySelector('.acts .btn.ghost').click();
      assert.equal(c.document.querySelector('.edit'), null);
    }
    assert.equal(c.posts().length, 0, 'cancel saves nothing');
    openEdit(c, 6).querySelector('.rm').click();
    await c.settle();
    assert.deepEqual(c.deletes().map((d) => d.path), ['/card/api/set/6']);
  } finally { c.close(); }
});

// ── totals ───────────────────────────────────────────────────────────────────

function mixed() {   // a climber who also benches: one lift (135 × 8 done = 1,080 lb) beside pull-ups and hangs
  const st = climber();
  st.exercises.unshift(kex('bench_press', 'load', [kset(71, { w: 135, r: 8 }, true), kset(72, { w: 135, r: 8 })]));
  return Object.assign(st, { volume_lb: 1080, done_count: 1, set_count: 8 });
}

// The bar at the bottom says what the session adds up to in the measure of the work done (2026-12-28): pounds for
// weight × reps rows, the distance covered, the seconds held, the reps of body-weight rows. The first two that have
// anything in them, in the order their rows come on the card.
test('pounds count weight × reps rows only: added weight adds reps, never pounds', async () => {
  const c = await boot(mixed());
  try {
    assert.equal(vol(c).innerHTML, '<b>1,080 lb</b> so far');
    c.tap(c.rowFor(31).querySelector('.circle'));          // +45 × 5: not a 225 lb lift
    assert.equal(vol(c).innerHTML, '<b>1,080 lb</b> · <b>5 reps</b> so far', 'at once');
    assert.equal(c.document.getElementById('prog').textContent, '2 of 8 sets');
    await c.settle();
    assert.equal(vol(c).innerHTML, '<b>1,080 lb</b> · <b>5 reps</b> so far');
  } finally { c.close(); }
});

test('a lift on a mixed card still adds its pounds', async () => {
  const c = await boot(mixed());
  try {
    c.tap(c.rowFor(72).querySelector('.circle'));
    assert.equal(vol(c).innerHTML, '<b>2,160 lb</b> so far', 'at once');
    await c.settle();
    assert.equal(vol(c).innerHTML, '<b>2,160 lb</b> so far');
  } finally { c.close(); }
});

test('a card with no weight × reps rows says what was held, never "0 lb"', async () => {
  const c = await boot(climber());
  try {
    assert.equal(vol(c).textContent, 'nothing logged yet');
    c.tap(c.rowFor(41).querySelector('.circle'));
    assert.equal(vol(c).innerHTML, '<b>10 s held</b> so far', 'at once');
    await c.settle();
    assert.equal(vol(c).innerHTML, '<b>10 s held</b> so far');
    assert.ok(c.document.getElementById('slide').classList.contains('show'), 'slide to finish is offered as always');
  } finally { c.close(); }
});

test('seconds held so far, and · done once the card is finished; a minute and over reads as a clock', async () => {
  const st = climber({ done_count: 2 });
  st.exercises[1].sets[0] = kset(41, { s: 10 }, true); st.exercises[1].sets[1] = kset(42, { s: 10 }, true);
  const open = await boot(st);
  const shut = structuredClone(st); shut.session.status = 'done';
  const c = await boot(shut);
  const long = structuredClone(st); long.exercises[1].sets[1] = kset(42, { s: 60 }, true);
  const l = await boot(long);
  try {
    assert.equal(vol(open).innerHTML, '<b>20 s held</b> so far');
    assert.equal(vol(c).innerHTML, '<b>20 s held</b> · done');
    assert.ok(!/lb/.test(vol(c).textContent));
    assert.equal(vol(l).innerHTML, '<b>1:10 held</b> so far');
  } finally { c.close(); open.close(); l.close(); }
});

test('a run adds up its distance; two measures at most, in the order their rows come', async () => {
  const run = (sets) => climber({ kinds: ['load', 'reps', 'hold', 'dist'], exercises: sets, set_count: sets.reduce((n, ex) => n + ex.sets.length, 0),
                                  done_count: sets.reduce((n, ex) => n + ex.sets.filter((st) => st.done).length, 0), volume_lb: 500 });
  const a = await boot(run([kex('repeats', 'dist', [kset(1, { m: 400, s: 92 }, true), kset(2, { m: 400, s: 92 }, true), kset(3, { m: 400, s: 92 })])]));
  const b = await boot(run([kex('long_run', 'dist', [kset(1, { m: 1609.344, s: 600 }, true)])]));
  const d = await boot(run([kex('repeats', 'dist', [kset(1, { m: 1200, s: 300 }, true), kset(2, { m: 1200, s: 300 }, true)]),
                            kex('lunge', 'reps', [kset(3, { r: 14 }, true)]), kex('plank', 'hold', [kset(4, { s: 45 }, true)]),
                            kex('squat', 'load', [kset(5, { w: 100, r: 5 }, true)])]));
  try {
    assert.equal(vol(a).innerHTML, '<b>800 m</b> so far');
    assert.equal(vol(b).innerHTML, '<b>1 mi</b> so far');
    assert.equal(vol(d).innerHTML, '<b>2.4 km</b> · <b>14 reps</b> so far', 'the first two, of four');
  } finally { a.close(); b.close(); d.close(); }
});

test('a card of rows this page does not know counts sets', async () => {
  const c = await boot(climber({ exercises: [kex('sled', 'push', [kset(1, {}, true, { text: '40 m' }), kset(2, {}, false, { text: '40 m' })])], done_count: 1, set_count: 2 }));
  try { assert.equal(vol(c).innerHTML, '<b>1 set</b> so far'); } finally { c.close(); }
});

test('a finished mixed card says its pounds, from the lifts', async () => {
  const st = mixed(); st.session.status = 'done';
  const c = await boot(st);
  try { assert.equal(vol(c).innerHTML, '<b>1,080 lb</b> · done'); } finally { c.close(); }
});

test('a card whose rows all have kind load totals pounds as always', async () => {
  const st = climber({ exercises: [kex('squat', 'load', [kset(1, { w: 185, r: 5 }, true), kset(2, { w: 185, r: 5 })])], volume_lb: 925, done_count: 1, set_count: 2 });
  const c = await boot(st);
  try { assert.equal(vol(c).innerHTML, '<b>925 lb</b> so far'); } finally { c.close(); }
});

// ── the goal, and the bests ──────────────────────────────────────────────────
// (2026-12-28) The top of the card is the day, the count, and at most three quiet lines: their goal as a quote, any
// best that has no row on today's card, and, on a card nobody has touched, how it works. A best that has a row
// today sits beside its exercise, where it is of use.

const GOAL = 'Move my body weight around easier for rock climbing';
const MARKS = [{ label: 'weighted pull-up', best: '+45 × 5' }, { label: 'dead hang', best: '10 s' }, { label: 'lock-off', best: '8 s' }];
const goalOf = (c) => c.document.querySelector('.goal');
const aim = (c) => c.document.querySelector('.aim');
const bestOf = (c, label) => { const b = exBox(c, label).querySelector('.best'); return b && b.textContent; };

test('the goal is one line under the header, and each best sits beside its exercise', async () => {
  const c = await boot(climber({ goal: GOAL, benchmarks: MARKS }));
  try {
    assert.equal(c.document.querySelector('.hdr').nextElementSibling, goalOf(c));
    assert.equal(goalOf(c).textContent, GOAL);
    assert.ok(goalOf(c).nextElementSibling.classList.contains('lead'), 'then how the card works, on a card nobody has touched');
    assert.equal(aim(c), null, 'no list of bests on top when each has a row today');
    assert.equal(bestOf(c, 'weighted pull up'), 'best +45 × 5', '"weighted pull-up" is the row called "weighted pull up"');
    assert.equal(bestOf(c, 'dead hang'), 'best 10 s');
    assert.equal(bestOf(c, 'lock off'), 'best 8 s');
    assert.equal(exBox(c, 'dead hang').querySelector('.sub').textContent, '20 mm edgebest 10 s', 'the detail, then the best, on the one gray line');
    assert.equal(exBox(c, 'weighted pull up').querySelector('.name').nextElementSibling, exBox(c, 'weighted pull up').querySelector('.sub'));
  } finally { c.close(); }
});

test('a best is put beside the exercise the backend names by slug, whatever its label says', async () => {
  const c = await boot(climber({ benchmarks: [{ label: 'Hangs (20 mm)', slug: 'dead_hang', best: '12 s' }] }));
  try {
    assert.equal(bestOf(c, 'dead hang'), 'best 12 s');
    assert.equal(aim(c), null);
  } finally { c.close(); }
});

test('a best that has no row on today\'s card stays on top, on one line', async () => {
  const c = await boot(climber({ goal: GOAL, benchmarks: [{ label: 'squat', best: '185 × 5' }, MARKS[1], { label: 'plank', best: '90 s' }] }));
  try {
    assert.equal(goalOf(c).nextElementSibling, aim(c));
    assert.equal(aim(c).textContent, 'best squat 185 × 5 · plank 90 s');
    assert.equal(bestOf(c, 'dead hang'), 'best 10 s');
  } finally { c.close(); }
});

test('no goal and no bests: nothing is drawn there', async () => {
  const c = await boot(climber());
  try {
    assert.equal(goalOf(c), null);
    assert.equal(aim(c), null);
    assert.equal(c.document.querySelector('.best'), null);
    assert.ok(c.document.querySelector('.hdr').nextElementSibling.classList.contains('lead'));
  } finally { c.close(); }
});

test('a goal alone, bests alone, and an empty list', async () => {
  const a = await boot(climber({ goal: GOAL, benchmarks: [] }));
  const b = await boot(climber({ benchmarks: MARKS.slice(0, 1) }));
  const e = await boot(climber({ goal: '   ', benchmarks: [] }));
  try {
    assert.equal(goalOf(a).textContent, GOAL);
    assert.equal(a.document.querySelector('.best'), null);
    assert.equal(goalOf(b), null);
    assert.equal(bestOf(b, 'weighted pull up'), 'best +45 × 5');
    assert.equal(goalOf(e), null);
    assert.equal(aim(e), null);
  } finally { a.close(); b.close(); e.close(); }
});

test('at most three bests, and one that is not a label and a best is left out', async () => {
  const c = await boot(climber({ benchmarks: [null, { label: 'plank' }, ...MARKS, { label: 'squat', best: '185 × 5' }] }));
  try {
    assert.equal([...c.document.querySelectorAll('.best')].length, 3);
    assert.equal(aim(c), null, 'the fourth is not shown anywhere');
    assert.ok(!c.document.getElementById('app').textContent.includes('185'));
    assert.deepEqual(c.errors, []);
  } finally { c.close(); }
});

test('the goal and the bests are text, never markup', async () => {
  const c = await boot(climber({ goal: 'lift <b>more</b> & hang', benchmarks: [{ label: '<i>hang</i>', best: '<u>10 s</u>' }, { label: 'dead hang', best: '<s>9 s</s>' }] }));
  try {
    assert.equal(goalOf(c).textContent, 'lift <b>more</b> & hang');
    assert.equal(aim(c).textContent, 'best <i>hang</i> <u>10 s</u>');
    assert.equal(bestOf(c, 'dead hang'), 'best <s>9 s</s>');
    assert.equal(c.document.querySelector('.goal b, .aim i, .aim u, .best s'), null);
  } finally { c.close(); }
});

test('a finished card keeps the goal on top', async () => {
  const st = climber({ goal: GOAL }); st.session.status = 'done';
  const c = await boot(st);
  try { assert.equal(goalOf(c).textContent, GOAL); } finally { c.close(); }
});

test('a refresh that brings a new best, or a new detail, redraws it', async () => {
  const c = await boot(climber({ goal: GOAL, benchmarks: MARKS }));
  try {
    c.state.benchmarks = [{ label: 'dead hang', best: '12 s' }];
    c.state.exercises[1].detail = '15 mm edge';
    c.document.dispatchEvent(new c.window.Event('visibilitychange'));   // the page refreshes when it comes back into view
    await c.settle();
    assert.equal(goalOf(c).textContent, GOAL);
    assert.equal(bestOf(c, 'dead hang'), 'best 12 s');
    assert.equal(bestOf(c, 'weighted pull up'), null);
    assert.equal(exBox(c, 'dead hang').querySelector('.detail').textContent, '15 mm edge');
  } finally { c.close(); }
});

test('how the card works is said on a card nobody has touched, and stays put for that opening', async () => {
  const fresh = await boot(climber());
  const st = climber({ done_count: 1 }); st.exercises[1].sets[0] = kset(41, { s: 10 }, true);
  const mid = await boot(st);
  const shut = climber(); shut.session.status = 'done';
  const done = await boot(shut);
  try {
    const lead = (c) => c.document.querySelector('.lead');
    assert.equal(lead(fresh).textContent, 'tap a set when it’s done. tap its numbers to change them.');
    assert.equal(lead(mid), null, 'someone back mid-session knows');
    assert.equal(lead(done), null);
    fresh.tap(fresh.rowFor(41).querySelector('.circle'));
    fresh.rowFor(31).querySelector('.nums').click();        // a full redraw
    await fresh.settle();
    assert.ok(lead(fresh), 'the line does not jump away under a thumb once a set is ticked');
  } finally { fresh.close(); mid.close(); done.close(); }
});

// A lifter with nothing new on the state: the guard in one line (card_no_change.test.mjs holds the whole card).
test('a state with none of the new keys has no goal, no best, no detail, no chooser, no timer, no unit switch', async () => {
  const c = await boot(fixture({ exercises: [{ slug: 'bench_press', label: 'bench press', bodyweight: false, sets: [set(11, 135, 8)] }] }));
  try {
    assert.equal(c.document.querySelector('.goal, .aim, .sub, .best, .detail, .kinds, .tm, .tbtn, .clock, .detail-in, .plain, .units'), null);
    assert.equal(c.text(11), '135 × 8');
  } finally { c.close(); }
});
