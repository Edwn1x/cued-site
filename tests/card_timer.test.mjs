// The hold timer (2026-12-27). Hangboard sessions run on a clock and a chalky hand is bad at small taps. When the
// backend says the timer is on for them (`state.timer === true`), each hold row not yet done gets a `start`
// control: it counts the hold down, ticks the set at zero, then counts the rest up until the next hold starts.
// `stop` saves the time actually held. One timer at a time; it lives through re-renders and the 5-second poll.
//
// Time here is the test's: boot(..., { clock: true }) gives the page a Date.now() and a setInterval that move only
// on advance(ms) (each interval fires when it falls due) or jump(ms) (the clock alone, as in a backgrounded tab).
// No test sleeps for a hold. Red-first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot, climber, kset } from './harness.mjs';

const timed = (over = {}) => boot(climber({ timer: true, ...over }), { clock: true });
const btn = (c, id) => { const b = c.rowFor(id).querySelector('.tbtn'); return b && !b.hidden ? b : null; };
const clock = (c, id) => { const k = c.rowFor(id).querySelector('.clock'); return k && !k.hidden ? k.textContent : null; };
const shown = (c) => [...c.document.querySelectorAll('.tbtn')].filter((b) => !b.hidden).map((b) => b.closest('.row').dataset.set + ':' + b.textContent);
const sets = (c) => c.wire.filter((w) => w.startsWith('POST /card/api/set/'));
const gets = (c) => c.wire.filter((w) => w.startsWith('GET')).length;
const exBox = (c, label) => [...c.document.querySelectorAll('.ex')].find((b) => b.querySelector('.name span').firstChild.textContent === label);

// ── where the control is ─────────────────────────────────────────────────────

test('without state.timer a hold row has no start control', async () => {
  for (const over of [{ timer: undefined }, { timer: false }, { timer: 'yes' }, { timer: 1 }]) {
    const c = await boot(climber(over), { clock: true });
    try {
      assert.equal(c.document.querySelector('.tbtn, .clock, .tm'), null, JSON.stringify(over));
    } finally { c.close(); }
  }
});

test('with the timer on, every hold row not yet done has a start control, and no other row does', async () => {
  const st = climber({ timer: true, done_count: 1 });
  st.exercises[1].sets[0] = kset(41, { s: 10 }, true);
  const c = await boot(st, { clock: true });
  try {
    assert.deepEqual(shown(c), ['42:start', '43:start', '51:start'], 'not the done hold (41), not the pull-ups (31, 32)');
    assert.equal(c.rowFor(31).querySelector('.tbtn'), null);
    assert.equal(btn(c, 42).type, 'button');
    assert.equal(clock(c, 42), null, 'no clock until one is started');
    const row = c.rowFor(42);
    assert.deepEqual([...row.children].map((el) => el.className.split(' ')[0]), ['nums', 'tm', 'circle', 'swipeact'], 'the numbers, the timer, the tick');
  } finally { c.close(); }
});

test('the start control is big enough for a chalky thumb: at least 44px each way', () => {
  const css = readFileSync(new URL('../card.html', import.meta.url), 'utf8').match(/<style>([\s\S]*?)<\/style>/)[1];
  const rule = (css.match(/(?:^|\})\s*\.tbtn\{([^}]*)\}/) || [, ''])[1];
  const px = (prop) => Number((rule.match(new RegExp('(?:^|;)' + prop + ':(\\d+)px')) || [, 0])[1]);
  assert.ok(px('min-height') >= 44, 'min-height: ' + rule);
  assert.ok(px('min-width') >= 44, 'min-width: ' + rule);
});

test('a finished card has no timer', async () => {
  const st = climber({ timer: true }); st.session.status = 'done';
  const c = await boot(st, { clock: true });
  try { assert.deepEqual(shown(c), []); } finally { c.close(); }
});

test('a hold with no seconds on it has nothing to count: no start', async () => {
  const st = climber({ timer: true });
  st.exercises[2].sets[0] = kset(51, { s: 0 });
  const c = await boot(st, { clock: true });
  try { assert.deepEqual(shown(c), ['41:start', '42:start', '43:start']); } finally { c.close(); }
});

// ── the count ────────────────────────────────────────────────────────────────

test('start counts the hold down from its seconds, large on the row, and the control reads stop', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    assert.equal(clock(c, 41), '10');
    assert.deepEqual(shown(c), ['41:stop'], 'one timer at a time: the other rows\' start is put away while it counts');
    assert.ok(c.rowFor(41).querySelector('.clock').classList.contains('clock') && !c.rowFor(41).querySelector('.clock').classList.contains('rest'));
    c.advance(1000);
    assert.equal(clock(c, 41), '9');
    c.advance(3000);
    assert.equal(clock(c, 41), '6');
    c.advance(5750);
    assert.equal(clock(c, 41), '1');
    assert.equal(c.text(41), '10 s', 'the row still says what the hold is');
    assert.deepEqual(sets(c), [], 'nothing is saved while it counts');
    assert.ok(!c.rowFor(41).classList.contains('done'));
  } finally { c.close(); }
});

test('the count is the clock\'s, not a count of ticks: it reads the time that has really passed', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    c.jump(4200);                 // the tab slept: no tick fired
    c.advance(250);               // one tick, 4.45 s in
    assert.equal(clock(c, 41), '6');
  } finally { c.close(); }
});

test('at zero the set is ticked done, saved as planned, once', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    c.advance(10000);
    assert.ok(c.rowFor(41).classList.contains('done'), 'ticked at once');
    await c.settle();
    assert.deepEqual(sets(c), ['POST /card/api/set/41 {"done":true}']);
    assert.equal(c.text(41), '10 s');
    c.advance(4000);
    await c.settle();
    assert.equal(sets(c).length, 1, 'never a second time');
    assert.deepEqual(c.errors, []);
  } finally { c.close(); }
});

test('a hold edited before it starts counts down from the edited seconds, and zero still saves only "done"', async () => {
  const st = climber({ timer: true });
  st.exercises[1].sets[0] = kset(41, { s: 10 }, false, { actual_seconds: 12, edited: true });
  const c = await boot(st, { clock: true });
  try {
    c.press(btn(c, 41));
    assert.equal(clock(c, 41), '12');
    c.advance(12000);
    await c.settle();
    assert.deepEqual(sets(c), ['POST /card/api/set/41 {"done":true}']);
    assert.equal(c.text(41), '12 s');
  } finally { c.close(); }
});

test('a hold of a minute or more counts down as m:ss', async () => {
  const st = climber({ timer: true });
  st.exercises[2].sets[0] = kset(51, { s: 90 });
  const c = await boot(st, { clock: true });
  try {
    c.press(btn(c, 51));
    assert.equal(clock(c, 51), '1:30');
    c.advance(31000);
    assert.equal(clock(c, 51), '59');
  } finally { c.close(); }
});

// ── the rest ─────────────────────────────────────────────────────────────────

test('after zero the row counts the rest up, for show only, until the next hold is started', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    c.advance(10000);
    await c.settle();
    assert.equal(clock(c, 41), 'rest 0:00');
    assert.ok(c.rowFor(41).querySelector('.clock').classList.contains('rest'));
    assert.deepEqual(shown(c), ['42:start', '43:start', '51:start'], 'the done row has no control; the others have start again');
    c.advance(23000);
    assert.equal(clock(c, 41), 'rest 0:23');
    c.advance(60000);
    assert.equal(clock(c, 41), 'rest 1:23');
    await c.settle();
    assert.equal(sets(c).length, 1, 'the rest saves nothing');

    c.press(btn(c, 42));
    assert.equal(clock(c, 41), null, 'the rest ends when the next hold starts');
    assert.equal(clock(c, 42), '10');
    assert.deepEqual(shown(c), ['42:stop']);
  } finally { c.close(); }
});

// ── stop ─────────────────────────────────────────────────────────────────────

test('stop saves the time actually held, and the set is done', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    c.advance(6400);
    c.press(btn(c, 41));
    assert.ok(c.rowFor(41).classList.contains('done'));
    assert.equal(c.text(41), '6 s', 'the row reads what was held, at once');
    assert.ok(c.rowFor(41).querySelector('.nums').classList.contains('edited'));
    await c.settle();
    assert.deepEqual(sets(c), ['POST /card/api/set/41 {"done":true,"actual_seconds":6}']);
    assert.equal(c.text(41), '6 s');
    assert.equal(clock(c, 41), 'rest 0:00', 'and the rest starts');
    assert.deepEqual(shown(c), ['42:start', '43:start', '51:start']);
    c.advance(5100);              // the face is redrawn four times a second: 11.5 s in, 5.1 s since the stop at 6.4
    assert.equal(clock(c, 41), 'rest 0:05');
  } finally { c.close(); }
});

test('stopped in the first second, one second is saved', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    c.advance(300);
    c.press(btn(c, 41));
    await c.settle();
    assert.deepEqual(sets(c), ['POST /card/api/set/41 {"done":true,"actual_seconds":1}']);
  } finally { c.close(); }
});

test('ticking the set by hand while its hold counts ends the count and starts the rest', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    c.advance(3000);
    c.tap(c.rowFor(41).querySelector('.circle'));
    await c.settle();
    assert.deepEqual(sets(c), ['POST /card/api/set/41 {"done":true}']);
    assert.equal(clock(c, 41), 'rest 0:00');
    c.advance(12000);
    await c.settle();
    assert.equal(sets(c).length, 1, 'zero does not save it again');
    assert.equal(clock(c, 41), 'rest 0:12');
  } finally { c.close(); }
});

test('unticking the set that is resting puts the rest away and start back', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    c.advance(10000);
    await c.settle();
    c.tap(c.rowFor(41).querySelector('.circle'));
    await c.settle();
    assert.equal(clock(c, 41), null);
    assert.deepEqual(shown(c), ['41:start', '42:start', '43:start', '51:start']);
  } finally { c.close(); }
});

// ── it lives through the page's own redraws ──────────────────────────────────

test('a redraw mid-hold does not reset or double the timer', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    c.advance(4000);
    c.rowFor(31).querySelector('.nums').click();                        // opens an edit panel: the whole card is rebuilt
    assert.ok(c.rowFor(31).classList.contains('editing'));
    assert.equal(clock(c, 41), '6');
    assert.deepEqual(shown(c), ['41:stop']);
    c.rowFor(31).querySelector('.edit .acts .btn.ghost').click();        // and again
    c.advance(2000);
    assert.equal(clock(c, 41), '4');
    exBox(c, 'lock off').querySelector('.swx').click();                  // and again
    c.advance(4000);
    await c.settle();
    assert.deepEqual(sets(c), ['POST /card/api/set/41 {"done":true}'], 'one timer reached zero, once');
    assert.equal(clock(c, 41), 'rest 0:00');
  } finally { c.close(); }
});

test('the 5-second refresh waits while a hold counts, so nothing moves under the thumb', async () => {
  const c = await timed();
  try {
    const before = gets(c);
    c.advance(5000);
    await c.settle();
    assert.equal(gets(c), before + 1, 'idle, the page refreshes every 5 seconds');
    c.state.exercises[2].sets[0].planned_seconds = 30;   // lock-off 8 s → 30 s, changed elsewhere
    c.press(btn(c, 41));
    c.advance(9000);
    await c.settle();
    assert.equal(gets(c), before + 1, 'not while a hold counts');
    assert.equal(clock(c, 41), '1');
    assert.equal(c.text(51), '8 s');
  } finally { c.close(); }
});

test('a refresh during the rest brings the news and leaves the rest counting', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    c.advance(10000);
    await c.settle();
    c.state.exercises[2].sets[0].planned_seconds = 30;
    c.state.exercises[1].sets.push(kset(44, { s: 10 }));               // and a set added from the thread: a rebuild
    c.advance(5000);
    await c.settle();
    assert.equal(c.text(51), '30 s', 'the refresh landed');
    assert.ok(c.rowFor(44), 'the card was rebuilt with the new row');
    assert.equal(clock(c, 41), 'rest 0:05', 'the rest kept its count');
    assert.equal(c.document.querySelectorAll('.clock:not([hidden])').length, 1);
    c.advance(5000);
    await c.settle();
    assert.equal(clock(c, 41), 'rest 0:10');
    assert.equal(sets(c).length, 1);
    assert.deepEqual(c.errors, []);
  } finally { c.close(); }
});

test('back from the background after the hold ran out: done as planned, and the rest counts from when it ended', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    c.advance(2000);
    c.jump(58000);                                                       // a minute since start, no tick fired
    c.document.dispatchEvent(new c.window.Event('visibilitychange'));
    assert.ok(c.rowFor(41).classList.contains('done'));
    await c.settle();
    assert.deepEqual(sets(c), ['POST /card/api/set/41 {"done":true}']);
    assert.equal(clock(c, 41), 'rest 0:50');
  } finally { c.close(); }
});

test('a save that fails gives the row back: not done, start again', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    c.refuse('session closed');
    c.advance(10000);
    await c.settle();
    assert.ok(!c.rowFor(41).classList.contains('done'));
    assert.equal(clock(c, 41), null);
    assert.deepEqual(shown(c), ['41:start', '42:start', '43:start', '51:start']);
  } finally { c.close(); }
});

test('removing the set under a running timer just ends it', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    c.advance(2000);
    c.swipe(c.rowFor(41), { dx: -70 });
    c.press(c.rowFor(41).querySelector('.swipeact'));
    await c.settle();
    assert.equal(c.rowFor(41), undefined);
    c.advance(20000);
    await c.settle();
    assert.deepEqual(sets(c), [], 'nothing is saved for a set that is gone');
    assert.deepEqual(shown(c), ['42:start', '43:start', '51:start']);
    assert.deepEqual(c.errors, []);
  } finally { c.close(); }
});

test('a tap on start or stop never ticks the row by itself', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    await c.settle();
    assert.deepEqual(sets(c), []);
    assert.ok(!c.rowFor(41).classList.contains('done'));
  } finally { c.close(); }
});
