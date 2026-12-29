// "+ exercise" and "swap" with row kinds (2026-12-27). When the backend says which kinds this person's card may be
// given (`state.kinds`), each form gets one small chooser, "a set is:", and its number boxes follow the choice.
// Without `state.kinds` the forms are the three boxes there always were. Red-first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { out, boot, fixture, climber } from './harness.mjs';

const exBox = (c, label) => [...c.document.querySelectorAll('.ex')].find((b) => b.querySelector('.name span').firstChild.textContent === label);
const addForm = (c) => { c.document.querySelector('.addex .open').click(); return c.document.querySelector('.addex form'); };
const swapForm = (c, label) => { out(c, label).querySelector('.swx').click(); return exBox(c, label).querySelector('form.swap'); };
const labels = (form) => [...form.querySelectorAll('.nums3 label')].map((l) => l.firstChild.textContent);
const field = (form, label) => [...form.querySelectorAll('.nums3 label')].find((l) => l.firstChild.textContent === label).querySelector('input');
const options = (form) => [...form.querySelectorAll('.kinds .kind')].map((b) => b.textContent);
const picked = (form) => [...form.querySelectorAll('.kinds .kind.on')].map((b) => b.textContent);
const pick = (form, name) => [...form.querySelectorAll('.kinds .kind')].find((b) => b.textContent === name).click();
const nameOf = (form) => form.querySelector('input[type=text]');
const units = (form) => [...form.querySelectorAll('.dunits .kind')].map((b) => b.textContent + (b.classList.contains('on') ? '*' : ''));
const unitPick = (form, u) => [...form.querySelectorAll('.dunits .kind')].find((b) => b.textContent === u).click();
const detailOf = (form) => form.querySelector('.detail-in');
const submit = (c, form) => form.dispatchEvent(new c.window.Event('submit', { bubbles: true, cancelable: true }));
const last = (c) => c.wire[c.wire.length - 1];
const ALL = ['load', 'reps', 'added', 'hold', 'dist'];

// ── no kinds offered: the forms there always were ────────────────────────────

test('without state.kinds neither form has a chooser or a detail box', async () => {
  for (const st of [fixture(), fixture({ kinds: [] }), fixture({ kinds: ['carry'] })]) {
    const c = await boot(st);
    try {
      const add = addForm(c);
      assert.equal(add.querySelector('.kinds'), null);
      assert.equal(detailOf(add), null);
      assert.deepEqual(labels(add), ['lb', 'reps', 'sets']);
      const swap = swapForm(c, 'bench press');
      assert.equal(swap.querySelector('.kinds'), null);
      assert.equal(detailOf(swap), null);
      assert.deepEqual(labels(swap), ['lb', 'reps', 'sets']);
    } finally { c.close(); }
  }
});

test('without state.kinds an add is sent as it always was', async () => {
  const c = await boot(fixture());
  try {
    const f = addForm(c);
    nameOf(f).value = 'overhead press'; field(f, 'lb').value = '95'; field(f, 'reps').value = '6';
    submit(c, f);
    await c.settle();
    assert.equal(last(c), 'POST /card/api/exercise {"name":"overhead press","weight":"95","reps":"6","sets":"3"}');
  } finally { c.close(); }
});

// ── the chooser ──────────────────────────────────────────────────────────────

test('with state.kinds each form has one chooser, "a set is:", one option per kind offered, in that order', async () => {
  const c = await boot(climber());   // offered: load, reps, added, hold
  try {
    const f = addForm(c);
    assert.equal(f.querySelectorAll('.kinds').length, 1);
    assert.equal(f.querySelector('.kinds .kl').textContent, 'a set is:');
    assert.deepEqual(options(f), ['weight × reps', 'just reps', 'added weight', 'timed hold']);
    assert.equal(nameOf(f).nextElementSibling, f.querySelector('.kinds'), 'under the name, above the numbers');
    const s = swapForm(c, 'dead hang');
    assert.deepEqual(options(s), ['weight × reps', 'just reps', 'added weight', 'timed hold']);
  } finally { c.close(); }
});

test('the chooser offers distance only when the backend does, follows its order, and skips a kind it does not know', async () => {
  const a = await boot(climber({ kinds: ALL }));
  const b = await boot(climber({ kinds: ['hold', 'carry', 'load', 'hold'] }));
  try {
    assert.deepEqual(options(addForm(a)), ['weight × reps', 'just reps', 'added weight', 'timed hold', 'distance']);
    const f = addForm(b);
    assert.deepEqual(options(f), ['timed hold', 'weight × reps']);
    assert.deepEqual(picked(f), ['weight × reps'], 'weight × reps is the default wherever it sits');
    assert.deepEqual(b.errors, []);
  } finally { a.close(); b.close(); }
});

test('the default is weight × reps, with the boxes there always were and no detail box', async () => {
  const plain = await boot(fixture());
  const c = await boot(climber());
  try {
    const f = addForm(c);
    assert.deepEqual(picked(f), ['weight × reps']);
    assert.equal(f.querySelector('.nums3').outerHTML, addForm(plain).querySelector('.nums3').outerHTML);
    assert.equal(detailOf(f), null);
    const on = f.querySelector('.kinds .kind.on');
    assert.equal(f.querySelector('.kinds').getAttribute('role'), 'radiogroup');
    assert.equal(on.getAttribute('aria-checked'), 'true');
    assert.equal(on.type, 'button', 'an option never submits the form');
  } finally { c.close(); plain.close(); }
});

test('the boxes follow the choice, and every kind but weight × reps has one optional detail box', async () => {
  const c = await boot(climber({ kinds: ALL }));
  try {
    const f = addForm(c);
    nameOf(f).value = 'dead hang';
    field(f, 'sets').value = '6';
    const expect = { 'just reps': ['reps', 'sets'], 'added weight': ['+lb', 'reps', 'sets'], 'timed hold': ['sec', '+lb', 'sets'], 'distance': ['mi', 'time', 'sets'] };
    for (const [name, boxes] of Object.entries(expect)) {
      pick(f, name);
      assert.deepEqual(picked(f), [name]);
      assert.deepEqual(labels(f), boxes, name);
      assert.ok(detailOf(f), name + ' has the detail box');
      assert.equal(detailOf(f).placeholder, 'detail, e.g. 20 mm edge');
      assert.equal(detailOf(f).maxLength, 40);
      assert.equal(detailOf(f).previousElementSibling, f.querySelector('.nums3'), 'right under the numbers');
    }
    assert.ok(f.isConnected, 'choosing redraws the boxes in place');
    assert.equal(nameOf(f).value, 'dead hang', 'the name typed so far is kept');
    assert.equal(field(f, 'sets').value, '6', 'and the sets');
    pick(f, 'timed hold');
    assert.equal(field(f, '+lb').placeholder, 'optional');
    pick(f, 'weight × reps');
    assert.deepEqual(labels(f), ['lb', 'reps', 'sets']);
    assert.equal(detailOf(f), null);
    assert.equal(c.posts().length, 0);
  } finally { c.close(); }
});

// ── what an add sends, kind by kind ──────────────────────────────────────────

// The choice they never touched is not sent. The backend then decides, as it does for the coach: what this lift was
// the last time they did it (a dead hang stays a hold on its edge), else what the library says (push-ups are reps).
// A default sent as "load" would turn a re-added dead hang into weight × reps.
test('add, the choice left alone: today\'s body, no kind (the backend decides)', async () => {
  const c = await boot(climber());
  try {
    const f = addForm(c);
    assert.deepEqual(picked(f), ['weight × reps']);
    nameOf(f).value = 'bench press'; field(f, 'lb').value = '135'; field(f, 'reps').value = '8';
    submit(c, f);
    await c.settle();
    assert.equal(last(c), 'POST /card/api/exercise {"name":"bench press","weight":"135","reps":"8","sets":"3"}');
  } finally { c.close(); }
});

test('add, weight × reps tapped: today\'s body plus the kind', async () => {
  const c = await boot(climber());
  try {
    let f = addForm(c);
    pick(f, 'timed hold'); f = c.document.querySelector('.addex form'); pick(f, 'weight × reps'); f = c.document.querySelector('.addex form');
    nameOf(f).value = 'bench press'; field(f, 'lb').value = '135'; field(f, 'reps').value = '8';
    submit(c, f);
    await c.settle();
    assert.equal(last(c), 'POST /card/api/exercise {"name":"bench press","weight":"135","reps":"8","sets":"3","kind":"load"}');
  } finally { c.close(); }
});

test('add, just reps: reps and sets, no weight', async () => {
  const c = await boot(climber());
  try {
    const f = addForm(c);
    nameOf(f).value = 'push up'; pick(f, 'just reps'); field(f, 'reps').value = '12';
    submit(c, f);
    assert.deepEqual(exBox(c, 'push up').classList.contains('ghost') && [...exBox(c, 'push up').querySelectorAll('.nums')].map((n) => n.firstChild.textContent), ['12', '12', '12'], 'drawn at once as reps');
    await c.settle();
    assert.equal(last(c), 'POST /card/api/exercise {"name":"push up","reps":"12","sets":"3","kind":"reps"}');
    assert.equal(c.text(1000), '12');
  } finally { c.close(); }
});

test('add, added weight: +lb, reps, sets and the detail when one was typed', async () => {
  const c = await boot(climber());
  try {
    const f = addForm(c);
    nameOf(f).value = 'weighted dip'; pick(f, 'added weight');
    field(f, '+lb').value = '25'; field(f, 'reps').value = '6'; field(f, 'sets').value = '2'; detailOf(f).value = '  rings ';
    submit(c, f);
    const ghost = exBox(c, 'weighted dip');
    assert.ok(ghost.classList.contains('ghost'));
    assert.deepEqual([...ghost.querySelectorAll('.nums')].map((n) => n.firstChild.textContent), ['+25 × 6', '+25 × 6']);
    assert.equal(ghost.querySelector('.detail').textContent, 'rings');
    await c.settle();
    assert.equal(last(c), 'POST /card/api/exercise {"name":"weighted dip","weight":"25","reps":"6","sets":"2","kind":"added","detail":"rings"}');
  } finally { c.close(); }
});

test('add, timed hold: seconds as a number, the optional +lb as typed, drawn as a hold from the first frame', async () => {
  const c = await boot(climber());
  try {
    const f = addForm(c);
    nameOf(f).value = 'Half Crimp Hang'; pick(f, 'timed hold');
    field(f, 'sec').value = '7'; field(f, 'sets').value = '6'; detailOf(f).value = '20 mm edge';
    submit(c, f);
    const ghost = exBox(c, 'half crimp hang');
    assert.ok(ghost.classList.contains('ghost'));
    assert.deepEqual([...ghost.querySelectorAll('.nums')].map((n) => n.firstChild.textContent), Array(6).fill('7 s'), 'never "0 × 0"');
    assert.equal(ghost.querySelector('.detail').textContent, '20 mm edge');
    await c.settle();
    assert.equal(last(c), 'POST /card/api/exercise {"name":"Half Crimp Hang","weight":"","sets":"6","kind":"hold","seconds":7,"detail":"20 mm edge"}');
    assert.equal(c.text(1000), '7 s');
    assert.equal(exBox(c, 'half crimp hang').querySelector('.detail').textContent, '20 mm edge');
    assert.ok(!exBox(c, 'half crimp hang').classList.contains('ghost'));
  } finally { c.close(); }
});

test('add, timed hold with weight on it', async () => {
  const c = await boot(climber());
  try {
    const f = addForm(c);
    nameOf(f).value = 'weighted hang'; pick(f, 'timed hold');
    field(f, 'sec').value = '10'; field(f, '+lb').value = '20';
    submit(c, f);
    assert.equal(exBox(c, 'weighted hang').querySelector('.nums').firstChild.textContent, '+20 · 10 s');
    await c.settle();
    assert.equal(last(c), 'POST /card/api/exercise {"name":"weighted hang","weight":"20","sets":"3","kind":"hold","seconds":10}');
  } finally { c.close(); }
});

test('add, distance: metres as a number, the time as seconds whether typed 1:32 or 92', async () => {
  for (const [typed, seconds, reads] of [['1:32', 92, '400 m in 1:32'], ['92', 92, '400 m in 1:32'], ['1:02:05', 3725, '400 m in 1:02:05'], [' 0:45 ', 45, '400 m in 0:45']]) {
    const c = await boot(climber({ kinds: ALL }));
    try {
      const f = addForm(c);
      nameOf(f).value = 'track repeats'; pick(f, 'distance'); unitPick(f, 'm');
      field(f, 'm').value = '400'; field(f, 'time').value = typed; field(f, 'sets').value = '4';
      submit(c, f);
      assert.equal(exBox(c, 'track repeats').querySelector('.nums').firstChild.textContent, reads, typed);
      await c.settle();
      assert.equal(last(c), 'POST /card/api/exercise {"name":"track repeats","sets":"4","kind":"dist","seconds":' + seconds + ',"distance_m":400}', typed);
    } finally { c.close(); }
  }
});

test('add, distance: the time is optional', async () => {
  const c = await boot(climber({ kinds: ALL }));
  try {
    const f = addForm(c);
    nameOf(f).value = 'mile'; pick(f, 'distance'); field(f, 'mi').value = '1'; field(f, 'sets').value = '1';
    submit(c, f);
    assert.equal(exBox(c, 'mile').querySelector('.nums').firstChild.textContent, '1 mi');
    await c.settle();
    assert.equal(last(c), 'POST /card/api/exercise {"name":"mile","sets":"1","kind":"dist","distance_m":1609.344}');
  } finally { c.close(); }
});

test('add, distance: no distance, or a time that is not one, sends nothing and puts the cursor there', async () => {
  const c = await boot(climber({ kinds: ALL }));
  try {
    const f = addForm(c);
    nameOf(f).value = 'track repeats'; pick(f, 'distance'); unitPick(f, 'm');
    submit(c, f);
    assert.equal(c.document.activeElement, field(f, 'm'));
    field(f, 'm').value = '400'; field(f, 'time').value = 'fast';
    submit(c, f);
    assert.equal(c.document.activeElement, field(f, 'time'));
    field(f, 'time').value = '1:75:99x';
    submit(c, f);
    await c.settle();
    assert.equal(c.posts().length, 0);
    assert.ok(f.isConnected && f.classList.contains('show'), 'the form stays open as it was');
  } finally { c.close(); }
});

test('after an add the form closes, and opens next time on weight × reps', async () => {
  const c = await boot(climber());
  try {
    let f = addForm(c);
    nameOf(f).value = 'plank'; pick(f, 'timed hold'); field(f, 'sec').value = '45';
    submit(c, f);
    await c.settle();
    assert.ok(!c.document.querySelector('.addex form').classList.contains('show'));
    f = addForm(c);
    assert.deepEqual(picked(f), ['weight × reps']);
    assert.deepEqual(labels(f), ['lb', 'reps', 'sets']);
  } finally { c.close(); }
});

test('cancel forgets the choice too', async () => {
  const c = await boot(climber());
  try {
    let f = addForm(c);
    pick(f, 'timed hold');
    f.querySelector('.acts .btn.ghost').click();
    f = addForm(c);
    assert.deepEqual(picked(f), ['weight × reps']);
  } finally { c.close(); }
});

test('an add the backend refuses reopens the form on the kind they chose', async () => {
  const c = await boot(climber());
  try {
    const f = addForm(c);
    nameOf(f).value = 'dead hang two'; pick(f, 'timed hold');
    c.refuse('a hold needs seconds (1 to 600): how long each one is held');
    submit(c, f);
    await c.settle();
    assert.equal(exBox(c, 'dead hang two'), undefined, 'the row drawn ahead of the answer is taken back');
    const again = c.document.querySelector('.addex form');
    assert.ok(again.classList.contains('show'));
    assert.deepEqual(picked(again), ['timed hold']);
    assert.deepEqual(labels(again), ['sec', '+lb', 'sets']);
    assert.equal(c.document.getElementById('toast').textContent, 'a hold needs seconds (1 to 600): how long each one is held');
  } finally { c.close(); }
});

// ── swap ─────────────────────────────────────────────────────────────────────

test('swap, the choice left alone: today\'s body, no kind (the backend decides)', async () => {
  const c = await boot(climber());
  try {
    const f = swapForm(c, 'weighted pull up');
    assert.deepEqual(picked(f), ['weight × reps']);
    assert.deepEqual(labels(f), ['lb', 'reps', 'sets']);
    assert.equal(field(f, 'sets').value, '2', 'as many sets as are left, as always');
    nameOf(f).value = 'lat pulldown'; field(f, 'lb').value = '120'; field(f, 'reps').value = '10';
    submit(c, f);
    await c.settle();
    assert.equal(last(c), 'POST /card/api/exercise/weighted_pull_up/swap {"name":"lat pulldown","weight":"120","reps":"10","sets":"2"}');
  } finally { c.close(); }
});

test('swap for a timed hold: the boxes follow the choice and the body carries kind, seconds and detail', async () => {
  const c = await boot(climber());
  try {
    const f = swapForm(c, 'weighted pull up');
    nameOf(f).value = 'bar hang'; pick(f, 'timed hold');
    assert.deepEqual(labels(f), ['sec', '+lb', 'sets']);
    assert.equal(field(f, 'sets').value, '2');
    field(f, 'sec').value = '30'; detailOf(f).value = 'pull-up bar';
    submit(c, f);
    await c.settle();
    assert.equal(last(c), 'POST /card/api/exercise/weighted_pull_up/swap {"name":"bar hang","weight":"","sets":"2","kind":"hold","seconds":30,"detail":"pull-up bar"}');
    assert.equal(c.text(1000), '30 s');
    assert.equal(exBox(c, 'bar hang').querySelector('.detail').textContent, 'pull-up bar');
    assert.equal(c.document.querySelector('form.swap'), null, 'the swap form closed');
  } finally { c.close(); }
});

test('opening swap on another exercise starts from weight × reps again', async () => {
  const c = await boot(climber());
  try {
    pick(swapForm(c, 'weighted pull up'), 'timed hold');
    const f = swapForm(c, 'dead hang');
    assert.deepEqual(picked(f), ['weight × reps']);
    assert.deepEqual(c.errors, []);
  } finally { c.close(); }
});

// ── a distance in miles, kilometres or metres (founder, 2026-12-28: "i cant add 1 mile it only lets me add intervals
// and metres") ─────────────────────────────────────────────────────────────────────────────────────────────────────

test('add, distance: miles on a pound card, kilometres on a kilogram card, metres when picked; sent as metres', async () => {
  for (const [st, want] of [[climber({ kinds: ALL }), 'mi*'], [climber({ kinds: ALL, unit: 'kg' }), 'km*']]) {
    const c = await boot(st);
    try {
      const f = addForm(c);
      assert.equal(f.querySelector('.dunits'), null, 'no unit row until distance is picked');
      pick(f, 'distance');
      assert.deepEqual(units(f), ['mi', 'km', 'm'].map((u) => u + '*' === want ? want : u));
      pick(f, 'just reps');
      assert.equal(f.querySelector('.dunits'), null, 'and gone again with another kind');
    } finally { c.close(); }
  }
  for (const [u, typed, metres, reads] of [['mi', '1', 1609.344, '1 mi'], ['mi', '1.3', 2092.1472, '1.3 mi'], ['mi', '3.1', 4988.9664, '3.1 mi'],
                                           ['km', '5', 5000, '5 km'], ['m', '800', 800, '800 m']]) {
    const c = await boot(climber({ kinds: ALL }));
    try {
      const f = addForm(c);
      nameOf(f).value = 'run'; pick(f, 'distance'); unitPick(f, u);
      assert.deepEqual(units(f).filter((x) => x.endsWith('*')), [u + '*']);
      field(f, u).value = typed; field(f, 'time').value = ''; field(f, 'sets').value = '1';
      submit(c, f);
      assert.equal(exBox(c, 'run').querySelector('.nums').firstChild.textContent, reads, u + typed);
      await c.settle();
      assert.equal(last(c), 'POST /card/api/exercise {"name":"run","sets":"1","kind":"dist","distance_m":' + metres + '}', u + typed);
    } finally { c.close(); }
  }
});

test('add, distance: what was typed stays when the unit changes, and a distance past what the backend takes is refused', async () => {
  const c = await boot(climber({ kinds: ALL }));
  try {
    const f = addForm(c);
    nameOf(f).value = 'run'; pick(f, 'distance');
    field(f, 'mi').value = '2'; unitPick(f, 'km');
    assert.equal(field(f, 'km').value, '2');
    field(f, 'km').value = '200';                 // 200 km: past 100 km
    submit(c, f);
    assert.equal(c.document.activeElement, field(f, 'km'));
    unitPick(f, 'm'); field(f, 'm').value = '5';  // 5 m: under 10 m
    submit(c, f);
    assert.equal(c.document.activeElement, field(f, 'm'));
    await c.settle();
    assert.equal(c.posts().length, 0);
  } finally { c.close(); }
});
