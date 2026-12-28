// The card, decluttered and better made (2026-12-28, founder: "a lot of this is clutter that we can remove and
// format better", "the make of the cards can be better", and "some sort of way to switch between lb system and kg
// system"). What changed for everyone who opens a card:
//   - each exercise is one block; swap and remove wait behind one button at the right of its name
//   - a done set has a check in its circle, and the set that is up next has a blue ring
//   - a PR is a small chip on the set that made it (it used to be on the exercise's name as well)
//   - the bar at the bottom says whether things are saved, in place of a save button that saved nothing
//   - − and + in an edit panel land on the next multiple of their step
// and, for people the backend keeps a unit for (`state.unit`), a pounds / kilograms switch at the end of the card.
// The goal line, the bests and the session's total are in card_kinds.test.mjs; the room under the card for the
// bottom bar is in card_footer_room.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot, fixture, climber, kex, kset, set, out } from './harness.mjs';

const exBox = (c, label) => [...c.document.querySelectorAll('.ex')].find((b) => b.querySelector('.name span').textContent === label);
const saved = (c) => c.document.getElementById('save');
const shown = (el) => el.style.display !== 'none';
const vol = (c) => c.document.getElementById('vol');
const picked = (c) => [...c.document.querySelectorAll('.units button')].filter((b) => b.getAttribute('aria-checked') === 'true').map((b) => b.textContent);
const unitBtn = (c, u) => c.document.querySelector('.units button[data-unit="' + u + '"]');
const steppers = (c, id) => [...c.rowFor(id).querySelectorAll('.edit .stepper')].map((s) => ({ label: s.querySelector('.lbl').textContent, input: s.querySelector('input'), minus: s.querySelectorAll('button')[0], plus: s.querySelectorAll('button')[1] }));
const untouched = () => fixture({ exercises: [{ slug: 'squat', label: 'squat', bodyweight: false, sets: [set(11, 225, 5), set(12, 225, 5)] }], volume_lb: 0, done_count: 0, set_count: 2 });

// ── swap and remove, behind one button ───────────────────────────────────────

test('swap and remove wait behind one button per exercise, one exercise at a time', async () => {
  const c = await boot(fixture());
  try {
    const more = (label) => exBox(c, label).querySelector('.more');
    assert.equal(c.document.querySelector('.swx, .rmx, .menu'), null, 'nothing is out when the card opens');
    assert.equal(more('bench press').getAttribute('aria-expanded'), 'false');
    assert.equal(more('bench press').getAttribute('aria-label'), 'swap or remove bench press');
    more('bench press').click();
    assert.equal(more('bench press').getAttribute('aria-expanded'), 'true');
    assert.deepEqual([...exBox(c, 'bench press').querySelectorAll('.menu button')].map((b) => b.textContent), ['swap', 'remove']);
    assert.equal(exBox(c, 'cable fly').querySelector('.menu'), null);
    more('cable fly').click();
    assert.equal(exBox(c, 'bench press').querySelector('.menu'), null, 'the first is put away');
    assert.ok(exBox(c, 'cable fly').querySelector('.menu'));
    more('cable fly').click();
    assert.equal(c.document.querySelector('.menu'), null);
    assert.equal(c.calls.filter((x) => x.method !== 'GET').length, 0, 'none of that sends anything');
  } finally { c.close(); }
});

test('putting the button away puts an open swap form away with it', async () => {
  const c = await boot(fixture());
  try {
    out(c, 'bench press').querySelector('.swx').click();
    assert.ok(exBox(c, 'bench press').querySelector('form.swap'));
    assert.equal(exBox(c, 'bench press').querySelector('.swx').textContent, 'cancel');
    exBox(c, 'bench press').querySelector('.more').click();
    assert.equal(c.document.querySelector('form.swap, .menu'), null);
  } finally { c.close(); }
});

test('after a swap goes through its buttons are put away; a finished card has none', async () => {
  const c = await boot(fixture());
  const st = fixture(); st.session.status = 'done';
  const shut = await boot(st);
  try {
    out(c, 'cable fly').querySelector('.swx').click();
    const form = exBox(c, 'cable fly').querySelector('form.swap');
    form.querySelector('input[type=text]').value = 'pec deck';
    form.dispatchEvent(new c.window.Event('submit', { bubbles: true, cancelable: true }));
    await c.settle();
    assert.ok(exBox(c, 'pec deck'));
    assert.equal(c.document.querySelector('.menu, form.swap'), null);
    assert.equal(shut.document.querySelector('.more'), null);
  } finally { c.close(); shut.close(); }
});

// ── the tick, the set that is up next, the PR chip ───────────────────────────

test('the first set not yet done has the blue ring, and it moves as sets are ticked', async () => {
  const c = await boot(fixture());       // 11 not done, 12 done, 21 not done
  const st = fixture(); st.session.status = 'done';
  const shut = await boot(st);
  try {
    const next = () => c.rows().filter((r) => r.classList.contains('next')).map((r) => r.dataset.set);
    assert.deepEqual(next(), ['11']);
    c.tap(c.rowFor(11).querySelector('.circle'));
    assert.deepEqual(next(), ['21'], 'at once');
    await c.settle();
    assert.deepEqual(next(), ['21']);
    c.tap(c.rowFor(21).querySelector('.circle'));
    await c.settle();
    assert.deepEqual(next(), [], 'everything is done');
    c.tap(c.rowFor(12).querySelector('.circle'));
    await c.settle();
    assert.deepEqual(next(), ['12'], 'unticked: it is up again');
    assert.equal(shut.document.querySelector('.row.next'), null, 'a finished card marks none');
  } finally { c.close(); shut.close(); }
});

test('a PR is a chip on the set that made it, and not on the exercise\'s name', async () => {
  const c = await boot(fixture({ exercises: [{ slug: 'bench_press', label: 'bench press', bodyweight: false,
    sets: [set(11, 140, 8, true, { pr: '140 × 8 is a PR 🎉 last time was 135 × 8.' }), set(12, 140, 8)] }], volume_lb: 1120, done_count: 1, set_count: 2 }));
  try {
    assert.equal(c.document.querySelectorAll('.medal').length, 1);
    assert.equal(c.rowFor(11).querySelector('.nums .medal').textContent, 'PR');
    assert.equal(exBox(c, 'bench press').querySelector('.name .medal'), null);
    c.rowFor(11).querySelector('.medal').click();
    assert.equal(c.document.getElementById('toast').textContent, '140 × 8 is a PR 🎉 last time was 135 × 8.');
    assert.equal(c.posts().length, 0, 'tapping the chip ticks nothing');
  } finally { c.close(); }
});

// ── saved ────────────────────────────────────────────────────────────────────

test('the bar says where saving stands, and says nothing on a card nobody has touched', async () => {
  const c = await boot(untouched());
  try {
    assert.ok(!shown(saved(c)), 'nothing to say yet');
    c.tap(c.rowFor(11).querySelector('.circle'));
    assert.equal(saved(c).textContent, 'saving…');
    assert.ok(shown(saved(c)));
    await c.settle();
    assert.equal(saved(c).textContent, 'saved');
    assert.ok(!saved(c).classList.contains('bad'));
    saved(c).click();
    assert.equal(c.document.getElementById('toast').textContent, 'saved — swipe down to close');
    assert.equal(c.posts().length, 1, 'tapping the word sends nothing');
  } finally { c.close(); }
});

test('a save that did not go through is said, until one does', async () => {
  const c = await boot(untouched());
  try {
    c.refuse('could not save that');
    c.tap(c.rowFor(11).querySelector('.circle'));
    await c.settle();
    assert.equal(saved(c).textContent, 'not saved');
    assert.ok(saved(c).classList.contains('bad'));
    assert.ok(!c.rowFor(11).classList.contains('done'), 'and the set is back as it was');
    c.tap(c.rowFor(11).querySelector('.circle'));
    await c.settle();
    assert.equal(saved(c).textContent, 'saved');
    assert.ok(!saved(c).classList.contains('bad'));
  } finally { c.close(); }
});

test('tapping "not saved" says to try again, and never that it saved', async () => {
  const c = await boot(untouched());
  try {
    c.refuse('could not save that');
    c.tap(c.rowFor(11).querySelector('.circle'));
    await c.settle();
    const sent = c.posts().length;
    saved(c).click();
    assert.equal(c.document.getElementById('toast').textContent, 'that didn’t save. try it again.');
    assert.equal(c.posts().length, sent, 'tapping the word sends nothing');
  } finally { c.close(); }
});

test('a tap on the slide says how to finish, and points at no save button', async () => {
  const c = await boot(fixture());
  try {
    c.document.getElementById('slide').click();
    assert.equal(c.document.getElementById('toast').textContent, 'drag the knob across to finish');
  } finally { c.close(); }
});

test('the + exercise form paints its chips without painting over the chosen one', () => {
  // seen in a real browser: the form's own background rule out-ranked `.kind.on`, so the chosen chip was white on cream
  const css = readFileSync(new URL('../card.html', import.meta.url), 'utf8').split('<style>')[1].split('</style>')[0];
  const rules = css.split('}').map((r) => r.split('{')[0]).filter((sel) => /\.addex form \.kinds \.kind/.test(sel));
  assert.ok(rules.length, 'the form still paints its chips');
  for (const sel of rules) for (const one of sel.split(',')) if (/\.addex form \.kinds \.kind/.test(one)) assert.match(one, /\.kind:not\(\.on\)/);
});

test('a card opened with sets already logged says saved; a finished card says nothing', async () => {
  const c = await boot(fixture());
  const st = fixture(); st.session.status = 'done';
  const shut = await boot(st);
  try {
    assert.equal(saved(c).textContent, 'saved');
    assert.ok(shown(saved(c)));
    assert.ok(!shown(saved(shut)));
  } finally { c.close(); shut.close(); }
});

// ── − and + ──────────────────────────────────────────────────────────────────

test('− and + land on the next multiple of the step; from a multiple they are the step, as always', async () => {
  const c = await boot(fixture({ exercises: [{ slug: 'bench_press', label: 'bench press', bodyweight: false, sets: [set(11, 137, 8), set(12, 135, 8)] }], volume_lb: 0, done_count: 0, set_count: 2 }));
  try {
    c.rowFor(11).querySelector('.nums').click();
    let [w] = steppers(c, 11);
    w.plus.click(); assert.equal(w.input.value, '140');
    w.plus.click(); assert.equal(w.input.value, '145');
    w.input.value = '137'; w.input.dispatchEvent(new c.window.Event('input', { bubbles: true }));
    w.minus.click(); assert.equal(w.input.value, '135');
    w.minus.click(); assert.equal(w.input.value, '130');
    w.input.value = '2'; w.input.dispatchEvent(new c.window.Event('input', { bubbles: true }));
    w.minus.click(); assert.equal(w.input.value, '0');
    w.minus.click(); assert.equal(w.input.value, '0', 'never below nothing');
  } finally { c.close(); }
});

// ── pounds or kilograms ──────────────────────────────────────────────────────

const metric = () => fixture({ unit: 'kg', volume: 488, volume_lb: 1076, exercises: [
  { slug: 'bench_press', label: 'bench press', bodyweight: false, sets: [set(11, 61, 8, false), set(12, 61, 8, true)] },
  { slug: 'cable_fly', label: 'cable fly', bodyweight: false, sets: [set(21, 13.5, 12, false)] }] });

test('no unit in the state: pounds as always, and no switch', async () => {
  const c = await boot(fixture());
  try {
    assert.equal(c.document.querySelector('.units'), null);
    assert.equal(vol(c).innerHTML, '<b>1,080 lb</b> so far');
    c.rowFor(11).querySelector('.nums').click();
    assert.deepEqual(steppers(c, 11).map((s) => s.label), ['lb', 'reps']);
  } finally { c.close(); }
});

test('with a unit, the switch sits at the end of the card with theirs picked', async () => {
  const c = await boot(fixture({ unit: 'lb', volume: 1080 }));
  const st = fixture({ unit: 'lb', volume: 1080 }); st.session.status = 'done';
  const shut = await boot(st);
  try {
    const units = c.document.querySelector('.units');
    assert.equal(c.document.querySelector('.addex').nextElementSibling, units, 'after "+ exercise"');
    assert.equal(units.querySelector('#unitslbl').textContent, 'weights in');
    assert.equal(units.querySelector('[role=radiogroup]').getAttribute('aria-labelledby'), 'unitslbl');
    assert.deepEqual([...units.querySelectorAll('button')].map((b) => b.textContent), ['lb', 'kg']);
    assert.deepEqual(picked(c), ['lb']);
    assert.equal(vol(c).innerHTML, '<b>1,080 lb</b> so far');
    assert.equal(shut.document.querySelector('.units'), null, 'a finished card has none');
  } finally { c.close(); shut.close(); }
});

test('on a kilogram card everything names kilograms, and steps by what a kilogram gym loads', async () => {
  const c = await boot(metric());
  try {
    assert.deepEqual(picked(c), ['kg']);
    assert.equal(c.text(11), '61 × 8', 'the numbers are the backend\'s, already in kilograms');
    assert.equal(vol(c).innerHTML, '<b>488 kg</b> so far');
    c.rowFor(11).querySelector('.nums').click();
    const [w] = steppers(c, 11);
    assert.equal(w.label, 'kg');
    w.minus.click(); assert.equal(w.input.value, '60', '61 (which is 135 lb) lands on a number a gym loads');
    w.plus.click(); assert.equal(w.input.value, '62.5');
    c.rowFor(11).querySelector('.edit .acts .btn:not(.ghost)').click();
    assert.equal(c.wire[c.wire.length - 1], 'POST /card/api/set/11 {"actual_weight":62.5,"actual_reps":8}', 'sent in their unit: the backend reads it as kilograms');
    await c.settle();
    c.document.querySelector('.addex .open').click();
    assert.deepEqual([...c.document.querySelectorAll('.addex .nums3 label')].map((l) => l.firstChild.textContent), ['kg', 'reps', 'sets']);
    out(c, 'cable fly').querySelector('.swx').click();
    assert.deepEqual([...exBox(c, 'cable fly').querySelectorAll('form.swap .nums3 label')].map((l) => l.firstChild.textContent), ['kg', 'reps', 'sets']);
  } finally { c.close(); }
});

test('kilograms on added weight and weighted holds: "+kg", one kilogram a step', async () => {
  const st = climber({ unit: 'kg', volume: 0 });
  st.exercises[1].sets[0] = kset(41, { w: 9, s: 10 });
  const c = await boot(st);
  try {
    c.rowFor(31).querySelector('.nums').click();
    let [w, r] = steppers(c, 31);
    assert.deepEqual([w.label, r.label], ['+kg', 'reps']);
    w.plus.click(); assert.equal(w.input.value, '46');
    c.rowFor(31).querySelector('.edit .acts .btn.ghost').click();
    c.rowFor(41).querySelector('.nums').click();
    assert.deepEqual(steppers(c, 41).map((s) => s.label), ['sec', '+kg']);
  } finally { c.close(); }
});

test('the total on a kilogram card is added up set by set, as the backend adds it (workouts/units.py: moved)', async () => {
  const c = await boot(fixture({ unit: 'kg', volume: 0, volume_lb: 0, done_count: 0, exercises: [
    { slug: 'squat', label: 'squat', bodyweight: false, sets: [set(11, 60.5, 5), set(12, 61.5, 5)] }], set_count: 2 }));
  try {
    c.tap(c.rowFor(11).querySelector('.circle')); c.tap(c.rowFor(12).querySelector('.circle'));
    assert.equal(vol(c).innerHTML, '<b>611 kg</b> so far', '302.5 and 307.5 each go up to a whole number: 303 + 308');
    await c.settle();
    assert.equal(vol(c).innerHTML, '<b>611 kg</b> so far', 'and the answer says the same, so the number never flickers');
  } finally { c.close(); }
});

test('tapping the other unit asks the backend, and the card is redrawn from its answer', async () => {
  const c = await boot(fixture({ unit: 'lb', volume: 1080 }));
  try {
    c.rowFor(11).querySelector('.nums').click();            // an edit panel is open
    unitBtn(c, 'kg').click();
    assert.equal(c.wire[c.wire.length - 1], 'POST /card/api/unit {"unit":"kg"}');
    assert.deepEqual(picked(c), ['kg'], 'the switch moves at once');
    assert.equal(c.document.querySelector('.edit'), null, 'an open edit panel is put away: its numbers were in the other unit');
    assert.equal(c.text(11), '135 × 8', 'no number is relabelled before the backend has converted it');
    assert.equal(vol(c).innerHTML, '<b>1,080 lb</b> so far');
    await c.settle();
    assert.deepEqual(picked(c), ['kg']);
    assert.equal(c.text(11), '61 × 8');
    assert.equal(c.text(21), '13.5 × 12');
    assert.equal(vol(c).innerHTML, '<b>488 kg</b> so far');
    unitBtn(c, 'lb').click();
    await c.settle();
    assert.equal(c.text(11), '135 × 8');
    assert.equal(vol(c).innerHTML, '<b>1,080 lb</b> so far');
    assert.deepEqual(c.errors, []);
  } finally { c.close(); }
});

test('a switch the backend refuses changes nothing; tapping the unit that is on asks nothing', async () => {
  const c = await boot(fixture({ unit: 'lb', volume: 1080 }));
  try {
    unitBtn(c, 'lb').click();
    assert.equal(c.posts().length, 0);
    c.refuse('not right now');
    unitBtn(c, 'kg').click();
    await c.settle();
    assert.deepEqual(picked(c), ['lb']);
    assert.equal(c.text(11), '135 × 8');
    assert.equal(c.document.getElementById('toast').textContent, 'not right now');
  } finally { c.close(); }
});

test('a value this page does not know as a unit draws pounds and no switch', async () => {
  const c = await boot(fixture({ unit: 'stone', volume: 1080 }));
  try {
    assert.equal(c.document.querySelector('.units'), null);
    assert.equal(vol(c).innerHTML, '<b>1,080 lb</b> so far');
    assert.deepEqual(c.errors, []);
  } finally { c.close(); }
});
