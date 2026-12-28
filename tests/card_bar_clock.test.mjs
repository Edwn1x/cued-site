// The clock in the bottom bar (2026-12-28). On a card that keeps time (`state.timer === true`) the bar carries the
// one clock there is:
//   - after ANY set is ticked, the rest: counting up, or down from the rest the coach planned for that exercise
//     (`exercises[].rest_seconds`), with `+15 s` and `skip`, and a tone when it runs out;
//   - a hold and its get-ready take the bar over: the count large enough to read from the floor, the bar a
//     different colour for get ready, hold and rest, and one big `stop`;
//   - a hold exercise with a planned rest runs on by itself: hold, rest, get ready, the next hold, to its last set.
// The rows keep `start`; the count is no longer on the row. (card_timer.test.mjs holds the timer's own rules and
// reads the count from the bar too.) A card that does not keep time has none of this: its bar is the bar
// card_no_change.test.mjs pins. Time is the test's (see harness.mjs). Red-first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot, climber, fixture, kex, kset } from './harness.mjs';

const READY = 5000;
const bar = (c) => c.document.getElementById('now');
const phase = (c) => (bar(c) ? bar(c).dataset.phase : null);
const big = (c) => bar(c).querySelector('.nbig').textContent;
const label = (c) => bar(c).querySelector('.nlbl').textContent;
const of = (c) => bar(c).querySelector('.nof').textContent;
const act = (c, name) => { const b = bar(c) && bar(c).querySelector('[data-act="' + name + '"]'); return b && !b.hidden ? b : null; };
const foot = (c) => c.document.getElementById('footer');
const start = (c, id) => { const b = c.rowFor(id).querySelector('.tbtn'); return b && !b.hidden ? b : null; };
const tick = (c, id) => c.tap(c.rowFor(id).querySelector('.circle'));
const sets = (c) => c.wire.filter((w) => w.startsWith('POST /card/api/set/'));
const gets = (c) => c.wire.filter((w) => w.startsWith('GET')).length;
// every test ends with its saves answered: a page closed mid-save would answer into a window that is gone
const end = async (c) => { await c.settle(); c.close(); };
const heard = (c, from) => c.sound.beeps.filter((b) => !b.cut).map((b) => [b.at - from, b.hz, b.len]);

// A lifter on a card that keeps time: bench (one set to do, one done) and cable fly (one to do).
const lifter = (over = {}) => fixture({ timer: true, kinds: ['load'], ...over });
// A climber whose dead hangs (three of 10 s) have a planned rest between them.
const hangs = (rest = 30, over = {}) => { const st = climber({ timer: true, ...over }); st.exercises[1].rest_seconds = rest; return st; };

// ── the rest after any set ───────────────────────────────────────────────────

test('a set ticked on a card that keeps time starts the rest in the bar, counting up', async () => {
  const c = await boot(lifter(), { clock: true });
  try {
    assert.equal(bar(c), null, 'no clock until a set is ticked');
    tick(c, 11);
    assert.equal(phase(c), 'rest');
    assert.equal(label(c), 'rest');
    assert.equal(big(c), '0:00');
    assert.equal(bar(c).querySelector('.nbig').getAttribute('role'), 'timer');
    assert.equal(bar(c).parentNode, foot(c), 'in the bar');
    assert.ok(foot(c).classList.contains('resting') && !foot(c).classList.contains('takeover'));
    c.advance(42000);
    assert.equal(big(c), '0:42');
    c.advance(60000);
    assert.equal(big(c), '1:42');
    assert.equal(act(c, 'add'), null, 'nothing to add to or skip: it only counts');
    assert.equal(act(c, 'skip'), null);
    assert.equal(act(c, 'stop'), null);
    await c.settle();
    assert.deepEqual(sets(c), ['POST /card/api/set/11 {"done":true}'], 'the rest saves nothing');
    assert.deepEqual(c.errors, []);
  } finally { await end(c); }
});

test('the bar still says what the session adds up to while it rests', async () => {
  const c = await boot(lifter(), { clock: true });
  try {
    tick(c, 11); await c.settle();
    assert.match(c.document.getElementById('vol').textContent, /2,160 lb so far/);
    assert.equal(c.document.getElementById('save').textContent, 'saved');
  } finally { await end(c); }
});

test('the next set ticked starts the rest again, from zero', async () => {
  const st = lifter(); st.exercises[1].sets.push({ ...st.exercises[1].sets[0], id: 22 }); st.set_count = 4;
  const c = await boot(st, { clock: true });
  try {
    tick(c, 11); c.advance(50000);
    assert.equal(big(c), '0:50');
    tick(c, 21);
    assert.equal(big(c), '0:00');
    assert.equal(bar(c).dataset.set, '21', 'the rest is the one after the set just done');
  } finally { await end(c); }
});

test('unticking the set puts its rest away', async () => {
  const c = await boot(lifter(), { clock: true });
  try {
    tick(c, 11); c.advance(8000); await c.settle();
    assert.equal(big(c), '0:08');
    tick(c, 11); await c.settle(); c.advance(250);
    assert.equal(bar(c), null);
    assert.ok(!foot(c).classList.contains('resting'));
  } finally { await end(c); }
});

test('the last set of the card starts no rest: nothing comes after it', async () => {
  const c = await boot(lifter(), { clock: true });
  try {
    tick(c, 11); tick(c, 21);
    assert.equal(bar(c), null);
    await c.settle(); c.advance(1000);
    assert.equal(bar(c), null);
  } finally { await end(c); }
});

test('a card that does not keep time has no clock in the bar, whatever is ticked', async () => {
  for (const over of [{}, { timer: false }, { timer: 'yes' }, { kinds: ['load'] }]) {
    const c = await boot(fixture(over), { clock: true });
    try {
      tick(c, 11); c.advance(3000); await c.settle();
      assert.equal(bar(c), null, JSON.stringify(over));
      assert.equal(foot(c).className, 'footer');
    } finally { await end(c); }
  }
});

test('a finished card has no clock', async () => {
  const c = await boot(lifter(), { clock: true });
  try {
    tick(c, 11); await c.settle();
    assert.equal(phase(c), 'rest');
    c.state.session.status = 'done'; c.state.updated_at = 'closed';
    c.advance(5000); await c.settle(); c.advance(250);
    assert.equal(bar(c), null);
  } finally { await end(c); }
});

test('a save that fails takes the rest back with the tick', async () => {
  const c = await boot(lifter(), { clock: true });
  try {
    c.refuse('nope');
    tick(c, 11);
    assert.equal(phase(c), 'rest');
    await c.settle(); c.advance(250);
    assert.ok(!c.rowFor(11).classList.contains('done'));
    assert.equal(bar(c), null);
  } finally { await end(c); }
});

test('a refresh during the rest leaves it counting', async () => {
  const c = await boot(lifter(), { clock: true });
  try {
    tick(c, 11); await c.settle();
    const before = gets(c);
    c.advance(5000); await c.settle();
    assert.ok(gets(c) > before, 'the 5-second refresh runs during a rest');
    c.advance(5000);
    assert.equal(big(c), '0:10');
  } finally { await end(c); }
});

test('any kind of row starts the rest: a pull-up, a run, a hold ticked by hand', async () => {
  const st = climber({ timer: true, kinds: ['load', 'reps', 'added', 'hold', 'dist'] });
  st.exercises.push(kex('track_repeats', 'dist', [kset(61, { m: 400, s: 92 }), kset(62, { m: 400, s: 92 })]));
  const c = await boot(st, { clock: true });
  try {
    for (const id of [31, 41, 61]) {
      tick(c, id);
      assert.equal(phase(c), 'rest', 'after set ' + id);
      assert.equal(bar(c).dataset.set, String(id));
      c.advance(2000);
    }
  } finally { await end(c); }
});

// ── a rest the coach planned ─────────────────────────────────────────────────

test('a rest the coach planned counts down, with + 15 s and skip beside it', async () => {
  const st = lifter(); st.exercises[0].rest_seconds = 90;
  const c = await boot(st, { clock: true });
  try {
    tick(c, 11);
    assert.equal(phase(c), 'rest');
    assert.equal(big(c), '1:30');
    c.advance(1000);
    assert.equal(big(c), '1:29');
    c.advance(59000);
    assert.equal(big(c), '0:30');
    assert.equal(act(c, 'add').textContent, '+15 s');
    assert.equal(act(c, 'skip').textContent, 'skip');
    assert.equal(act(c, 'stop'), null);
    for (const b of [act(c, 'add'), act(c, 'skip')]) assert.equal(b.type, 'button');
  } finally { await end(c); }
});

test('+15 s adds fifteen seconds to the rest; skip puts it away', async () => {
  const st = lifter(); st.exercises[0].rest_seconds = 60;
  const c = await boot(st, { clock: true });
  try {
    tick(c, 11); c.advance(20000);
    assert.equal(big(c), '0:40');
    c.press(act(c, 'add'));
    assert.equal(big(c), '0:55');
    c.press(act(c, 'add'));
    assert.equal(big(c), '1:10');
    c.press(act(c, 'skip'));
    assert.equal(bar(c), null);
    c.advance(90000); await c.settle();
    assert.equal(bar(c), null, 'and it does not come back');
    assert.ok(c.rowFor(11).classList.contains('done'), 'skipping the rest leaves the set done');
    assert.equal(sets(c).length, 1, 'neither is saved: they are the clock\'s');
  } finally { await end(c); }
});

test('when a planned rest runs out the bar says so, and counts how far over', async () => {
  const st = lifter(); st.exercises[0].rest_seconds = 30;
  const c = await boot(st, { clock: true });
  try {
    tick(c, 11); c.advance(29000);
    assert.equal(big(c), '0:01');
    c.advance(1000);
    assert.equal(phase(c), 'over');
    assert.equal(label(c), 'rest over');
    assert.equal(big(c), '+0:00');
    c.advance(12000);
    assert.equal(big(c), '+0:12');
    assert.equal(act(c, 'add'), null, 'nothing left to add to');
    assert.equal(act(c, 'skip'), null);
    tick(c, 21);
    assert.equal(bar(c), null, 'the last set: no rest after it');
  } finally { await end(c); }
});

test('the rest is the one planned for the exercise whose set was just done', async () => {
  const st = lifter(); st.exercises[0].rest_seconds = 120; st.exercises[1].sets.push({ ...st.exercises[1].sets[0], id: 22 }); st.set_count = 4;
  const c = await boot(st, { clock: true });
  try {
    tick(c, 21);
    assert.equal(big(c), '0:00', 'cable fly has no planned rest: it counts up');
    tick(c, 11);
    assert.equal(big(c), '2:00', 'bench has two minutes');
  } finally { await end(c); }
});

test('a planned rest that is not a number of seconds from 5 to 600 is no plan: the rest counts up', async () => {
  for (const r of ['90', 0, 4, 601, -30, null, NaN, {}, true]) {
    const st = lifter(); st.exercises[0].rest_seconds = r;
    const c = await boot(st, { clock: true });
    try {
      tick(c, 11);
      assert.equal(big(c), '0:00', JSON.stringify(r));
      assert.equal(act(c, 'skip'), null);
    } finally { await end(c); }
  }
});

test('a planned rest that runs out sounds once, the long tone, from the sound the tick opened', async () => {
  const st = lifter(); st.exercises[0].rest_seconds = 30;
  const c = await boot(st, { clock: true, audio: true });
  try {
    const t = c.now();
    tick(c, 11);
    assert.equal(c.sound.made, 1, 'opened inside the tap that ticked the set');
    c.advance(29500);
    assert.deepEqual(heard(c, t), []);
    c.advance(500);
    const all = heard(c, t);
    assert.deepEqual(all.map(([at]) => at), [30000]);
    assert.ok(all[0][2] >= 0.5, 'the long tone: ' + all[0][2]);
    c.advance(60000);
    assert.equal(c.sound.beeps.length, 1, 'once');
  } finally { await end(c); }
});

test('a rest that only counts up never opens the sound; a skipped rest never sounds', async () => {
  const a = await boot(lifter(), { clock: true, audio: true });
  try { tick(a, 11); a.advance(60000); assert.equal(a.sound.made, 0); } finally { await end(a); }
  const st = lifter(); st.exercises[0].rest_seconds = 30;
  const b = await boot(st, { clock: true, audio: true });
  try {
    tick(b, 11); b.advance(29800); b.press(act(b, 'skip')); b.advance(5000);
    assert.deepEqual(heard(b, 0), []);
  } finally { await end(b); }
});

// ── a hold takes the bar over ────────────────────────────────────────────────

test('a hold counts in the bar: get ready, hold, rest; the row itself has no count', async () => {
  const c = await boot(climber({ timer: true }), { clock: true });
  try {
    c.press(start(c, 41));
    assert.equal(phase(c), 'ready');
    assert.equal(label(c), 'get ready');
    assert.equal(big(c), '5');
    assert.equal(of(c), 'dead hang · 1 of 3');
    assert.equal(bar(c).dataset.set, '41');
    assert.ok(foot(c).classList.contains('takeover') && foot(c).classList.contains('ready'));
    assert.equal(act(c, 'stop').textContent, 'stop');
    assert.equal(act(c, 'add'), null);
    assert.equal(act(c, 'skip'), null);
    assert.equal(c.rowFor(41).querySelector('.clock'), null, 'the count is in the bar, not on the row');
    assert.equal(start(c, 41), null, 'and so is stop');
    assert.ok(c.rowFor(41).classList.contains('timing'), 'the row being timed is marked');

    c.advance(READY);
    assert.equal(phase(c), 'hold');
    assert.equal(label(c), 'hold');
    assert.equal(big(c), '10');
    assert.ok(foot(c).classList.contains('hold') && !foot(c).classList.contains('ready'));
    c.advance(3000);
    assert.equal(big(c), '7');

    c.advance(7000); await c.settle();
    assert.equal(phase(c), 'rest');
    assert.equal(big(c), '0:00');
    assert.equal(bar(c).dataset.set, '41');
    assert.ok(!foot(c).classList.contains('takeover') && !foot(c).classList.contains('hold'), 'the bar is the bar again');
    assert.ok(!c.rowFor(41).classList.contains('timing'));
    assert.ok(c.rowFor(41).classList.contains('done'));
  } finally { await end(c); }
});

test('the bar\'s stop calls a get-ready off, and stops a hold early with the seconds held', async () => {
  const c = await boot(climber({ timer: true }), { clock: true });
  try {
    c.press(start(c, 41)); c.advance(2000);
    c.press(act(c, 'stop'));
    assert.equal(bar(c), null, 'called off: nothing began');
    assert.ok(start(c, 41), 'start is back');
    await c.settle();
    assert.deepEqual(sets(c), []);

    c.press(start(c, 41)); c.advance(READY + 6200);
    c.press(act(c, 'stop')); await c.settle();
    assert.deepEqual(sets(c), ['POST /card/api/set/41 {"done":true,"actual_seconds":6}']);
    assert.equal(phase(c), 'rest');
  } finally { await end(c); }
});

test('the count is sized to be read from the floor, and each state of the bar has its own colour', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../card.html', import.meta.url), 'utf8').match(/<style>([\s\S]*?)<\/style>/)[1].replace(/\/\*[\s\S]*?\*\//g, '');
  const rule = (sel) => { const m = css.match(new RegExp('(?:^|\\})\\s*' + sel.replace(/[.[\]=]/g, '\\$&') + '\\{([^}]*)\\}')); return m ? m[1] : ''; };
  const size = rule('.footer.takeover .nbig').match(/font-size:clamp\((\d+)px,\s*([\d.]+)vw,\s*(\d+)px\)/);
  assert.ok(size, 'a size that follows the screen: ' + rule('.footer.takeover .nbig'));
  // digits about 0.7 of the font size; 9.3 mm (56 px) is the least that reads at 2 m, 11.6 mm (70 px) the size to aim for
  assert.ok(Number(size[1]) * 0.7 >= 56, 'on the narrowest phone: ' + size[1]);
  assert.ok(390 * Number(size[2]) / 100 * 0.7 >= 70, 'on a 390 px phone: ' + size[2] + 'vw');
  assert.match(rule('.footer.takeover .nbig'), /font-variant-numeric:tabular-nums|font-variant-numeric:inherit/, 'digits that do not shift as they change');
  const bg = (sel) => (rule(sel).match(/background:([^;]+)/) || [, ''])[1];
  assert.ok(bg('.footer.hold') && bg('.footer.ready') && bg('.footer.hold') !== bg('.footer.ready'), 'hold and get ready are told apart by the bar itself');
  assert.match(rule('.footer.takeover .top,.footer.takeover .slide'), /display:none/, 'the total and the slide give way to the clock');
  const stop = rule('.footer.takeover .nbtn');
  assert.ok(Number((stop.match(/min-height:(\d+)px/) || [, 0])[1]) >= 56, 'a stop a chalky thumb cannot miss: ' + stop);
});

// ── hang sets that run on ────────────────────────────────────────────────────

test('a hold exercise with a planned rest runs on by itself: hold, rest, get ready, the next hold', async () => {
  const c = await boot(hangs(30), { clock: true });
  try {
    c.press(start(c, 41)); c.advance(READY + 10000); await c.settle();
    assert.ok(c.rowFor(41).classList.contains('done'));
    assert.equal(phase(c), 'wait', 'the rest before a hold the page starts itself');
    assert.equal(label(c), 'rest');
    assert.equal(big(c), '0:30');
    assert.equal(of(c), 'next: dead hang · 2 of 3');
    assert.equal(bar(c).dataset.set, '42');
    assert.ok(foot(c).classList.contains('takeover') && foot(c).classList.contains('wait'), 'still the clock alone: the phone is on the floor');
    assert.ok(act(c, 'add') && act(c, 'skip') && act(c, 'stop'));
    assert.equal(start(c, 42), null, 'nothing else can be started meanwhile');
    assert.equal(start(c, 51), null);

    c.advance(24000);
    assert.equal(big(c), '0:06');
    c.advance(1000);
    assert.equal(phase(c), 'ready', 'the last five seconds of the rest are the get-ready');
    assert.equal(big(c), '5');
    assert.ok(c.rowFor(42).classList.contains('timing'));
    c.advance(READY);
    assert.equal(phase(c), 'hold');
    assert.equal(big(c), '10');
    assert.equal(of(c), 'dead hang · 2 of 3');

    c.advance(10000); await c.settle();
    assert.equal(phase(c), 'wait');
    assert.equal(bar(c).dataset.set, '43');
    c.advance(30000 + 10000); await c.settle();
    assert.deepEqual(sets(c), [41, 42, 43].map((id) => 'POST /card/api/set/' + id + ' {"done":true}'), 'each set saved once, as planned');

    assert.equal(phase(c), 'rest', 'after the last hang: the planned rest, and nothing starts by itself');
    assert.equal(big(c), '0:30');
    assert.ok(!foot(c).classList.contains('takeover'));
    assert.ok(start(c, 51), 'the next exercise waits for its own start');
    c.advance(60000); await c.settle();
    assert.equal(sets(c).length, 3);
    assert.ok(!c.rowFor(51).classList.contains('done'));
    assert.deepEqual(c.errors, []);
  } finally { await end(c); }
});

test('without a planned rest a hold exercise does not run on', async () => {
  const c = await boot(climber({ timer: true }), { clock: true });
  try {
    c.press(start(c, 41)); c.advance(READY + 10000); await c.settle();
    assert.equal(phase(c), 'rest');
    c.advance(120000); await c.settle();
    assert.equal(sets(c).length, 1);
    assert.ok(start(c, 42));
  } finally { await end(c); }
});

test('stop during the rest between sets ends the run: the rest counts on, nothing starts', async () => {
  const c = await boot(hangs(30), { clock: true });
  try {
    c.press(start(c, 41)); c.advance(READY + 10000); await c.settle();
    c.advance(12000);
    c.press(act(c, 'stop'));
    assert.equal(phase(c), 'rest');
    assert.equal(big(c), '0:18', 'the same rest, still counting from when the hold ended');
    assert.equal(bar(c).dataset.set, '41');
    assert.ok(!foot(c).classList.contains('takeover'));
    assert.ok(start(c, 42), 'start is back on the next set');
    c.advance(60000); await c.settle();
    assert.equal(sets(c).length, 1);
    assert.ok(!c.rowFor(42).classList.contains('done'));
  } finally { await end(c); }
});

test('stop in the get-ready of a set the page started ends the run the same way', async () => {
  const c = await boot(hangs(30), { clock: true });
  try {
    c.press(start(c, 41)); c.advance(READY + 10000); await c.settle();
    c.advance(27000);
    assert.equal(phase(c), 'ready');
    c.press(act(c, 'stop'));
    assert.equal(phase(c), 'rest');
    c.advance(20000); await c.settle();
    assert.equal(phase(c), 'over');
    assert.equal(sets(c).length, 1);
  } finally { await end(c); }
});

test('skip goes straight to the get-ready; +15 s pushes the next hold back', async () => {
  const c = await boot(hangs(60), { clock: true });
  try {
    c.press(start(c, 41)); c.advance(READY + 10000); await c.settle();
    c.advance(10000);
    assert.equal(big(c), '0:50');
    c.press(act(c, 'add'));
    assert.equal(big(c), '1:05');
    c.press(act(c, 'skip'));
    assert.equal(phase(c), 'ready');
    assert.equal(big(c), '5');
    c.advance(READY);
    assert.equal(phase(c), 'hold');
    assert.equal(bar(c).dataset.set, '42');
  } finally { await end(c); }
});

test('a set ticked by hand during the rest ends the run, and its own rest starts', async () => {
  const c = await boot(hangs(30), { clock: true });
  try {
    c.press(start(c, 41)); c.advance(READY + 10000); await c.settle();
    c.advance(5000);
    tick(c, 31);                                   // a pull-up
    assert.equal(phase(c), 'rest');
    assert.equal(bar(c).dataset.set, '31');
    assert.equal(big(c), '0:00');
    c.advance(60000); await c.settle();
    assert.ok(!c.rowFor(42).classList.contains('done'), 'the next hang did not start by itself');
  } finally { await end(c); }
});

test('unticking the hang the run came from ends the run', async () => {
  const c = await boot(hangs(30), { clock: true });
  try {
    c.press(start(c, 41)); c.advance(READY + 10000); await c.settle();
    tick(c, 41); await c.settle(); c.advance(250);
    assert.equal(bar(c), null);
    c.advance(60000); await c.settle();
    assert.ok(!c.rowFor(42).classList.contains('done'));
  } finally { await end(c); }
});

test('a run slept through does not go on by itself: the hold that was counting is done, the next waits for a tap', async () => {
  const c = await boot(hangs(30), { clock: true });
  try {
    c.press(start(c, 41)); c.advance(READY + 4000);
    c.jump(90000);                                 // the screen was off for a minute and a half
    c.advance(250); await c.settle();
    assert.ok(c.rowFor(41).classList.contains('done'), 'as before: a hold that ran out while away is done as planned');
    assert.equal(phase(c), 'over', 'the rest it would have had is long over');
    c.advance(60000); await c.settle();
    assert.equal(sets(c).length, 1, 'no set was held by a phone nobody was looking at');
    assert.ok(start(c, 42));
  } finally { await end(c); }
});

test('a short sleep during the rest between sets changes nothing: the next hold begins on time', async () => {
  const c = await boot(hangs(30), { clock: true });
  try {
    c.press(start(c, 41)); c.advance(READY + 10000); await c.settle();
    c.jump(20000); c.advance(250);
    assert.equal(phase(c), 'wait');
    assert.equal(big(c), '0:10');
    c.advance(9750);
    assert.equal(phase(c), 'hold');
  } finally { await end(c); }
});

test('the refresh waits while a hold counts or gets ready, and runs during the rest between sets', async () => {
  const c = await boot(hangs(60), { clock: true });
  try {
    c.press(start(c, 41)); await c.settle();
    const a = gets(c);
    c.advance(READY + 9900); await c.settle();
    assert.equal(gets(c), a, 'none from the tap to the end of the hold');
    c.advance(100); await c.settle();
    const b = gets(c);
    c.advance(50000); await c.settle();
    assert.ok(gets(c) > b, 'the rest between sets is long: the card keeps up with the thread');
    const d = gets(c);
    c.advance(10000 + 9000); await c.settle();
    assert.equal(gets(c), d, 'and waits again from the get-ready');
  } finally { await end(c); }
});

test('the sounds of a run: three short beeps into each hold, the long tone as it ends, two quick ones ten seconds before a long rest is up', async () => {
  const c = await boot(hangs(30), { clock: true, audio: true });
  try {
    const t = c.now();
    c.press(start(c, 41));
    c.advance(READY + 10000 + 30000 + 10000); await c.settle();
    const all = heard(c, t);
    assert.deepEqual(all.map(([at]) => at), [2000, 3000, 4000, 15000, 35000, 35250, 42000, 43000, 44000, 55000]);
    const short = all.filter(([at]) => ![15000, 55000].includes(at)), long = all.filter(([at]) => [15000, 55000].includes(at));
    assert.equal(new Set(short.map(([, hz, len]) => hz + '/' + len)).size, 1, 'one short beep, always the same');
    assert.equal(new Set(long.map(([, hz, len]) => hz + '/' + len)).size, 1, 'one long tone, always the same');
    assert.ok(long[0][2] >= 2 * short[0][2] && long[0][1] > short[0][1], 'which cannot be taken for a short one');
  } finally { await end(c); }
});

// ── the screen stays on while something counts down ──────────────────────────

test('a countdown asks the phone to keep its screen on, and lets go when it is over', async () => {
  const c = await boot(hangs(30), { clock: true, wake: true });
  try {
    assert.equal(c.lock.asked, 0);
    c.press(start(c, 41)); await c.settle();
    assert.equal(c.lock.held, 1, 'from the tap on start');
    c.advance(READY + 10000); await c.settle();
    assert.equal(c.lock.held, 1, 'through the rest between sets');
    c.advance(30000 + 10000); await c.settle();
    c.advance(30000 + 10000); await c.settle();
    assert.equal(c.lock.held, 1, 'and the planned rest after the last hang');
    c.advance(31000); await c.settle();
    assert.equal(c.lock.held, 0, 'the rest ran out: the screen is the phone\'s again');
    assert.deepEqual(c.errors, []);
  } finally { await end(c); }
});

test('a rest that only counts up never holds the screen', async () => {
  const c = await boot(lifter(), { clock: true, wake: true });
  try {
    tick(c, 11); c.advance(120000); await c.settle();
    assert.equal(c.lock.asked, 0);
  } finally { await end(c); }
});

test('the lock is asked for again when the page comes back into view', async () => {
  const c = await boot(hangs(60), { clock: true, wake: true });
  try {
    c.press(start(c, 41)); c.advance(READY + 10000); await c.settle();
    const asked = c.lock.asked;
    c.document.dispatchEvent(new c.window.Event('visibilitychange')); await c.settle();
    assert.equal(c.lock.held, 1, 'never two at once');
    assert.ok(c.lock.asked >= asked);
  } finally { await end(c); }
});

test('a phone with no lock, or one that refuses, is told the screen may go dark; the timer still runs', async () => {
  for (const wake of [false, 'refuses']) {
    const c = await boot(hangs(30), { clock: true, wake });
    try {
      c.press(start(c, 41)); await c.settle(); c.advance(READY + 10000); await c.settle(); c.advance(250);
      assert.equal(phase(c), 'wait', String(wake));
      const note = bar(c).querySelector('.nnote');
      assert.ok(!note.hidden && /screen/.test(note.textContent), String(wake) + ': ' + note.textContent);
      c.advance(30000);
      assert.equal(phase(c), 'hold');
      assert.deepEqual(c.errors, []);
    } finally { await end(c); }
  }
});

test('with the screen held on, nothing is said about it', async () => {
  const c = await boot(hangs(30), { clock: true, wake: true });
  try {
    c.press(start(c, 41)); await c.settle(); c.advance(READY + 10000); await c.settle(); c.advance(250);
    assert.ok(bar(c).querySelector('.nnote').hidden);
  } finally { await end(c); }
});
