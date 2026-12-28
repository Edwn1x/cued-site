// Warm-up sets (2026-12-28, founder: "can we actually add these", on warm-up tags). The lifting logs people know
// do it this way: Strong tags a set as a warm-up from the set and leaves warm-ups out of its charts and metrics, and
// adds a ramp of them in one go; StrongLifts builds the ramp itself and starts the rest clock only after the last
// one. On this card, for someone the backend sends `warmups: true`:
//   - "warm-ups" in an exercise's ··· menu puts a ramp in front of its working sets (the backend writes it)
//   - a set's edit panel can mark it a warm-up, or a working set again
//   - a warm-up row says so, is ticked like any set, and counts nowhere: not in the count at the top, the total or
//     the folded line
//   - a warm-up ticked with another warm-up still to come starts no rest; the last one does
//   - "+ set" adds a working set
// Without the key nothing of this is drawn and nothing is sent.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot, fixture, set, out } from './harness.mjs';

const W = (id, w, r, done = false) => set(id, w, r, done, { warmup: true });
// A lifter's card with warm-ups on: bench 185 × 5 for three, after two warm-ups (45 × 8, 115 × 5).
const warm = (over = {}) => fixture({
  warmups: true, kinds: ['load'],
  exercises: [
    { slug: 'bench_press', label: 'bench press', bodyweight: false, kind: 'load', detail: '',
      sets: [W(1, 45, 8), W(2, 115, 5), set(11, 185, 5), set(12, 185, 5), set(13, 185, 5)] },
    { slug: 'cable_fly', label: 'cable fly', bodyweight: false, kind: 'load', detail: '', sets: [set(21, 30, 12)] },
  ],
  volume_lb: 0, done_count: 0, set_count: 4, ...over,
});
const plain = () => fixture({ kinds: ['load'], exercises: [
  { slug: 'bench_press', label: 'bench press', bodyweight: false, kind: 'load', detail: '', sets: [set(11, 185, 5), set(12, 185, 5)] },
], volume_lb: 0, done_count: 0, set_count: 2 });
const exBox = (c, label) => [...c.document.querySelectorAll('.ex')].find((b) => b.querySelector('.name span, .fname').textContent === label);
const prog = (c) => c.document.getElementById('prog').textContent;
const tick = (c, id) => c.tap(c.rowFor(id).querySelector('.circle'));
const bar = (c) => c.document.getElementById('now');
const openEdit = (c, id) => c.rowFor(id).querySelector('.nums').click();
const wuBtn = (c, id) => c.rowFor(id).querySelector('.edit .wu');
const sent = (c, method, path) => { const x = c.calls.filter((k) => k.method === method && k.path === path).pop(); return x ? x.body : undefined; };

test('a warm-up row says it is one; a working set says nothing new', async () => {
  const c = await boot(warm());
  try {
    for (const id of [1, 2]) {
      assert.ok(c.rowFor(id).classList.contains('warm'));
      assert.equal(c.rowFor(id).querySelector('.wtag').textContent, 'warm-up');
    }
    for (const id of [11, 12, 13, 21]) {
      assert.ok(!c.rowFor(id).classList.contains('warm'));
      assert.equal(c.rowFor(id).querySelector('.wtag'), null);
    }
    assert.equal(c.rowFor(1).querySelector('.nums span').textContent, '45 × 8');
    assert.ok(c.rowFor(1).classList.contains('next'), 'the first warm-up is up next');
  } finally { c.close(); }
});

test('warm-ups are ticked like any set and count nowhere', async () => {
  const c = await boot(warm());
  try {
    assert.equal(prog(c), '0 of 4 sets', 'the count is the working sets');
    tick(c, 1); tick(c, 2); await c.settle();
    assert.ok(c.rowFor(1).classList.contains('done') && c.rowFor(2).classList.contains('done'));
    assert.equal(prog(c), '0 of 4 sets');
    assert.equal(c.document.getElementById('vol').textContent, 'nothing logged yet', 'nothing lifted yet');
    tick(c, 11); await c.settle();
    assert.equal(prog(c), '1 of 4 sets');
    assert.match(c.document.getElementById('vol').textContent, /^925 lb/, '185 × 5, and not the warm-ups');
  } finally { c.close(); }
});

test('the ··· menu adds a ramp of warm-ups, and takes the ones not done off', async () => {
  const c = await boot(warm());
  try {
    const box = out(c, 'cable fly');
    assert.deepEqual([...box.querySelectorAll('.menu button')].map((b) => b.textContent), ['warm-ups', 'swap', 'remove']);
    box.querySelector('.menu .wux').click(); await c.settle();
    assert.deepEqual(sent(c, 'POST', '/card/api/exercise/cable_fly/warmups'), {});
    assert.ok(exBox(c, 'cable fly').querySelector('.row.warm'), 'the answer is drawn');
    assert.equal(exBox(c, 'cable fly').querySelector('.menu'), null, 'and the menu is put away');
    const bench = out(c, 'bench press');
    assert.equal(bench.querySelector('.menu .wux').textContent, 'no warm-ups', 'a lift with warm-ups to do offers to take them off');
    bench.querySelector('.menu .wux').click(); await c.settle();
    assert.deepEqual(sent(c, 'POST', '/card/api/exercise/bench_press/warmups'), { sets: 0 });
    assert.equal(exBox(c, 'bench press').querySelector('.row.warm'), null);
  } finally { c.close(); }
});

test('a set can be marked a warm-up from its panel, and back', async () => {
  const c = await boot(warm());
  try {
    openEdit(c, 21);
    const b = wuBtn(c, 21);
    assert.equal(b.textContent, 'warm-up');
    assert.equal(b.getAttribute('aria-pressed'), 'false');
    b.click(); await c.settle();
    assert.deepEqual(sent(c, 'POST', '/card/api/set/21'), { warmup: true });
    assert.ok(c.rowFor(21).classList.contains('warm'));
    assert.equal(prog(c), '0 of 3 sets');
    openEdit(c, 1);
    assert.equal(wuBtn(c, 1).getAttribute('aria-pressed'), 'true');
    wuBtn(c, 1).click(); await c.settle();
    assert.deepEqual(sent(c, 'POST', '/card/api/set/1'), { warmup: false });
    assert.ok(!c.rowFor(1).classList.contains('warm'));
    assert.equal(prog(c), '0 of 4 sets');
  } finally { c.close(); }
});

test('+ set adds a working set, never another warm-up', async () => {
  const st = warm(); st.exercises[0].sets = [W(1, 45, 8), W(2, 115, 5)];   // warm-ups only so far
  st.exercises[0].sets.push(set(11, 185, 5)); st.exercises[0].sets.push(W(3, 135, 3));   // a warm-up marked last
  st.set_count = 2;
  const c = await boot(st);
  try {
    exBox(c, 'bench press').querySelector('.addset').click(); await c.settle();
    const rows = [...exBox(c, 'bench press').querySelectorAll('.row')];
    const added = rows[rows.length - 1];
    assert.ok(!added.classList.contains('warm'));
    assert.equal(added.querySelector('.nums span').textContent, '185 × 5');
    assert.equal(prog(c), '0 of 3 sets');
  } finally { c.close(); }
});

test('a folded lift says how many working sets it had', async () => {
  const st = warm();
  for (const s of st.exercises[0].sets) { s.done = true; s.actual_weight = s.planned_weight; s.actual_reps = s.planned_reps; }
  st.done_count = 3; st.volume_lb = 2775;
  const c = await boot(st);
  try {
    assert.equal(exBox(c, 'bench press').querySelector('.fsum').textContent, '3 sets');
  } finally { c.close(); }
});

test('no rest between warm-ups; the last one starts it', async () => {
  const st = warm({ timer: true }); st.exercises[0].rest_seconds = 90;
  const c = await boot(st, { clock: true });
  try {
    tick(c, 1);
    assert.equal(bar(c), null, 'another warm-up is next: no clock');
    tick(c, 2);
    assert.ok(bar(c), 'the last warm-up: the rest before the first working set');
    assert.equal(bar(c).querySelector('.nbig').textContent, '1:30');
  } finally { await c.settle(); c.close(); }
});

test('without the key nothing of this is drawn', async () => {
  const c = await boot(plain());
  try {
    assert.equal(c.document.querySelector('.wtag, .row.warm, .wux'), null);
    const box = out(c, 'bench press');
    assert.deepEqual([...box.querySelectorAll('.menu button')].map((b) => b.textContent), ['swap', 'remove']);
    openEdit(c, 11);
    assert.equal(c.document.querySelector('.edit .wu'), null);
  } finally { c.close(); }
});
