// The hold timer (2026-12-27). Hangboard sessions run on a clock and a chalky hand is bad at small taps. When the
// backend says the timer is on for them (`state.timer === true`), each hold row not yet done gets a `start`
// control: a short get-ready count (`ready 5` … `ready 1`: the phone is on the floor and the hands are not on the
// edge yet), then it counts the hold down, ticks the set at zero, and counts the rest up until the next hold starts.
// `stop` saves the time actually held, or, during the get-ready, calls the whole thing off. One timer at a time; it
// lives through re-renders and the 5-second poll.
//
// Time here is the test's: boot(..., { clock: true }) gives the page a Date.now() and a setInterval that move only
// on advance(ms) (each interval fires when it falls due) or jump(ms) (the clock alone, as in a backgrounded tab).
// No test sleeps for a hold. Red-first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot, climber, fixture, kset, out } from './harness.mjs';

const PAGE = readFileSync(new URL('../card.html', import.meta.url), 'utf8');
const READY = 5000;   // the page's READY_S, in ms: the get-ready count before a hold begins
const timed = (over = {}) => boot(climber({ timer: true, ...over }), { clock: true });
// Since 2026-12-28 the count is in the bottom bar, not on the row (card_bar_clock.test.mjs): the row keeps `start`,
// the bar has the number and `stop`. These helpers read both, so the rules below are stated as they always were.
const bar = (c) => c.document.getElementById('now');
// a set's control: its row's `start`, or, for the set the bar is timing, the bar's `stop`
const btn = (c, id) => {
  const b = c.rowFor(id) && c.rowFor(id).querySelector('.tbtn');
  if (b && !b.hidden) return b;
  const n = bar(c), stop = n && n.dataset.set === String(id) ? n.querySelector('[data-act="stop"]') : null;
  return stop && !stop.hidden ? stop : null;
};
// how the clock reads for a set: 'ready 5', '10', 'rest 0:23'; null when the bar is not timing that set
const clock = (c, id) => {
  const n = bar(c); if (!n || n.dataset.set !== String(id)) return null;
  const big = n.querySelector('.nbig').textContent, ph = n.dataset.phase;
  return ph === 'ready' ? 'ready ' + big : ph === 'hold' ? big : 'rest ' + big;
};
// which of the clock's states the bar is in: 'ready', 'hold', 'rest' (or null)
const state = (c) => (bar(c) ? bar(c).dataset.phase : null);
const shown = (c) => {
  const out = [...c.document.querySelectorAll('.row .tbtn')].filter((b) => !b.hidden).map((b) => b.closest('.row').dataset.set + ':' + b.textContent);
  const n = bar(c), stop = n && n.querySelector('[data-act="stop"]');
  if (stop && !stop.hidden) out.push(n.dataset.set + ':' + stop.textContent);
  return out;
};
const sets = (c) => c.wire.filter((w) => w.startsWith('POST /card/api/set/'));
const gets = (c) => c.wire.filter((w) => w.startsWith('GET')).length;
// tap start and wait out the get-ready: the hold begins as this returns
const go = (c, id) => { c.press(btn(c, id)); c.advance(READY); };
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
  const css = PAGE.match(/<style>([\s\S]*?)<\/style>/)[1];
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

// ── get ready ────────────────────────────────────────────────────────────────
// On a hangboard the phone is on the floor or a shelf. A hold that began at the tap had lost two or three seconds
// before the hands were on the edge, and at zero the page ticked the set as the full planned time.

test('start begins a get-ready count, ready 5 down to ready 1, and only then the hold', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    assert.equal(clock(c, 41), 'ready 5');
    assert.equal(state(c), 'ready', 'marked as not the hold yet');
    assert.equal(btn(c, 41).textContent, 'stop');
    c.advance(1000);
    assert.equal(clock(c, 41), 'ready 4');
    c.advance(2000);
    assert.equal(clock(c, 41), 'ready 2');
    c.advance(1750);
    assert.equal(clock(c, 41), 'ready 1', '4.75 s in');
    assert.equal(c.text(41), '10 s', 'the row still says what the hold is');
    assert.ok(!c.rowFor(41).classList.contains('done'));
    await c.settle();
    assert.deepEqual(sets(c), [], 'nothing is saved while it gets ready');

    c.advance(250);
    assert.equal(clock(c, 41), '10', 'at 5 s the hold begins, from its full seconds');
    assert.equal(state(c), 'hold');
    assert.equal(btn(c, 41).textContent, 'stop');
    c.advance(1000);
    assert.equal(clock(c, 41), '9');
    c.advance(9000);
    await c.settle();
    assert.deepEqual(sets(c), ['POST /card/api/set/41 {"done":true}'], 'zero, 15 s after the tap: done as planned');
    assert.deepEqual(c.errors, []);
  } finally { c.close(); }
});

test('the page says how long the get-ready is in one place: READY_S = 5', () => {
  assert.match(PAGE, /const READY_S = 5;/);
});

test('stop during the get-ready calls it off: nothing is sent, nothing is saved, the row is back to start', async () => {
  const c = await timed();
  try {
    const before = gets(c), sent = c.wire.length, writes = () => c.wire.filter((w) => !w.startsWith('GET'));
    c.press(btn(c, 41));
    c.advance(2000);
    assert.equal(clock(c, 41), 'ready 3');
    c.press(btn(c, 41));
    assert.equal(clock(c, 41), null);
    assert.deepEqual(shown(c), ['41:start', '42:start', '43:start', '51:start']);
    assert.ok(!c.rowFor(41).classList.contains('done'));
    assert.equal(c.text(41), '10 s');
    assert.ok(!c.rowFor(41).querySelector('.nums').classList.contains('edited'));
    await c.settle();
    assert.equal(c.wire.length, sent, 'neither tap sent anything at all');
    c.advance(4000);                                        // past where the hold would have begun
    await c.settle();
    assert.deepEqual(writes(), [], 'nothing is saved');
    assert.equal(gets(c), before + 1, 'and the 5-second refresh is running again');
    assert.equal(clock(c, 41), null);
    c.advance(20000);                                       // and past where it would have ended
    await c.settle();
    assert.deepEqual(writes(), []);
    assert.ok(!c.rowFor(41).classList.contains('done'));

    c.press(btn(c, 41));
    assert.equal(clock(c, 41), 'ready 5', 'started again, it gets the whole count again');
  } finally { c.close(); }
});

test('a hold stopped early saves the seconds held since the HOLD began: the get-ready is never counted', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    c.advance(READY + 3200);
    assert.equal(clock(c, 41), '7');
    c.press(btn(c, 41));
    assert.equal(c.text(41), '3 s');
    await c.settle();
    assert.deepEqual(sets(c), ['POST /card/api/set/41 {"done":true,"actual_seconds":3}'], '3, not 8');
    assert.equal(clock(c, 41), 'rest 0:00');
  } finally { c.close(); }
});

test('a tab that slept through the get-ready comes back in the hold, at the right number', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    c.advance(1000);
    assert.equal(clock(c, 41), 'ready 4');
    c.jump(6500);                                           // 7.5 s since the tap: 2.5 s into the hold, and no tick fired
    c.document.dispatchEvent(new c.window.Event('visibilitychange'));
    assert.equal(clock(c, 41), '8');
    assert.equal(state(c), 'hold');
    c.advance(250);
    assert.equal(clock(c, 41), '8', '2.75 s in');
    c.advance(1000);
    assert.equal(clock(c, 41), '7');
    await c.settle();
    assert.deepEqual(sets(c), []);
  } finally { c.close(); }
});

test('a tab that slept through the get-ready AND the hold: done as planned, the rest counts from when the hold ended', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    c.jump(READY + 10000 + 20000);
    c.document.dispatchEvent(new c.window.Event('visibilitychange'));
    assert.ok(c.rowFor(41).classList.contains('done'));
    await c.settle();
    assert.deepEqual(sets(c), ['POST /card/api/set/41 {"done":true}']);
    assert.equal(clock(c, 41), 'rest 0:20');
  } finally { c.close(); }
});

test('one at a time holds for the get-ready too: the other rows\' start is put away, and none can begin', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    assert.deepEqual(shown(c), ['41:stop']);
    c.rowFor(42).querySelector('.tbtn').click();            // a click that reaches the put-away control anyway
    assert.equal(clock(c, 42), null);
    assert.equal(clock(c, 41), 'ready 5');
    assert.deepEqual(shown(c), ['41:stop']);
    c.advance(2000);
    assert.deepEqual(shown(c), ['41:stop']);
  } finally { c.close(); }
});

test('the 5-second refresh waits during the get-ready', async () => {
  const c = await timed();
  try {
    const before = gets(c);
    c.advance(3000);
    c.state.exercises[2].sets[0].planned_seconds = 30;      // lock-off 8 s → 30 s, changed elsewhere
    c.press(btn(c, 41));
    c.advance(2500);                                        // the refresh falls due 2 s into the get-ready
    await c.settle();
    assert.equal(clock(c, 41), 'ready 3');
    assert.equal(gets(c), before, 'no refresh');
    assert.equal(c.text(51), '8 s', 'nothing moved under the thumb');
  } finally { c.close(); }
});

test('a redraw during the get-ready does not reset it', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    c.advance(2000);
    c.rowFor(31).querySelector('.nums').click();                        // opens an edit panel: the whole card is rebuilt
    assert.ok(c.rowFor(31).classList.contains('editing'));
    assert.equal(clock(c, 41), 'ready 3');
    assert.equal(state(c), 'ready');
    assert.deepEqual(shown(c), ['41:stop']);
    c.rowFor(31).querySelector('.edit .acts .btn.ghost').click();        // and again
    c.advance(3000);
    assert.equal(clock(c, 41), '10');
    c.advance(10000);
    await c.settle();
    assert.deepEqual(sets(c), ['POST /card/api/set/41 {"done":true}'], 'one timer reached zero, once');
  } finally { c.close(); }
});

test('ticking the set by hand during the get-ready: done as planned, and the rest starts', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    c.advance(2000);
    c.tap(c.rowFor(41).querySelector('.circle'));
    await c.settle();
    assert.deepEqual(sets(c), ['POST /card/api/set/41 {"done":true}']);
    assert.equal(clock(c, 41), 'rest 0:00');
    c.advance(20000);
    await c.settle();
    assert.equal(sets(c).length, 1, 'the hold that never began does not save it again');
    assert.equal(clock(c, 41), 'rest 0:20');
  } finally { c.close(); }
});

test('calling off a get-ready that was started during a rest brings the rest back, still counting', async () => {
  const c = await timed();
  try {
    go(c, 41);
    c.advance(10000);
    await c.settle();
    c.advance(20000);
    assert.equal(clock(c, 41), 'rest 0:20');
    c.press(btn(c, 42));
    assert.equal(clock(c, 41), null);
    assert.equal(clock(c, 42), 'ready 5');
    c.advance(2000);
    c.press(btn(c, 42));                                                 // stop: not yet
    assert.equal(clock(c, 42), null);
    assert.equal(clock(c, 41), 'rest 0:22', 'the rest never stopped being true');
    assert.deepEqual(shown(c), ['42:start', '43:start', '51:start']);
    await c.settle();
    assert.equal(sets(c).length, 1, 'only the first hold was ever saved');
  } finally { c.close(); }
});

test('the get-ready is said in words beside its number, and never reads as the hold', async () => {
  const c = await timed();
  try {
    c.press(btn(c, 41));
    c.advance(2000);
    assert.equal(bar(c).querySelector('.nlbl').textContent, 'get ready');
    assert.equal(bar(c).querySelector('.nbig').textContent, '3');
    c.advance(3000);
    assert.equal(bar(c).querySelector('.nlbl').textContent, 'hold', 'the word changes with the count');
    assert.equal(bar(c).querySelector('.nbig').textContent, '10');
  } finally { c.close(); }
});

test('with READY_S at 0 a hold begins at the tap, as it did before there was a get-ready', async () => {
  const c = await boot(climber({ timer: true }), { clock: true, html: PAGE.replace('const READY_S = 5;', 'const READY_S = 0;') });
  try {
    c.press(btn(c, 41));
    assert.equal(clock(c, 41), '10');
    assert.equal(state(c), 'hold');
    c.advance(6400);
    c.press(btn(c, 41));
    await c.settle();
    assert.deepEqual(sets(c), ['POST /card/api/set/41 {"done":true,"actual_seconds":6}']);
  } finally { c.close(); }
});

// ── the count ────────────────────────────────────────────────────────────────

test('after the get-ready the hold counts down from its seconds, and the control reads stop', async () => {
  const c = await timed();
  try {
    go(c, 41);
    assert.equal(clock(c, 41), '10');
    assert.deepEqual(shown(c), ['41:stop'], 'one timer at a time: the other rows\' start is put away while it counts');
    assert.equal(state(c), 'hold', 'the count itself: not the get-ready, not the rest');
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
    go(c, 41);
    c.jump(4200);                 // the tab slept: no tick fired
    c.advance(250);               // one tick, 4.45 s in
    assert.equal(clock(c, 41), '6');
  } finally { c.close(); }
});

test('at zero the set is ticked done, saved as planned, once', async () => {
  const c = await timed();
  try {
    go(c, 41);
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
    go(c, 41);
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
    go(c, 51);
    assert.equal(clock(c, 51), '1:30');
    c.advance(31000);
    assert.equal(clock(c, 51), '59');
  } finally { c.close(); }
});

// ── the rest ─────────────────────────────────────────────────────────────────

test('after zero the rest counts up, for show only, until the next hold is started', async () => {
  const c = await timed();
  try {
    go(c, 41);
    c.advance(10000);
    await c.settle();
    assert.equal(clock(c, 41), 'rest 0:00');
    assert.equal(state(c), 'rest');
    assert.deepEqual(shown(c), ['42:start', '43:start', '51:start'], 'the done row has no control; the others have start again');
    c.advance(23000);
    assert.equal(clock(c, 41), 'rest 0:23');
    c.advance(60000);
    assert.equal(clock(c, 41), 'rest 1:23');
    await c.settle();
    assert.equal(sets(c).length, 1, 'the rest saves nothing');

    c.press(btn(c, 42));
    assert.equal(clock(c, 41), null, 'the rest ends when the next hold is started');
    assert.equal(clock(c, 42), 'ready 5');
    assert.deepEqual(shown(c), ['42:stop']);
    c.advance(READY);
    assert.equal(clock(c, 42), '10');
  } finally { c.close(); }
});

// ── stop ─────────────────────────────────────────────────────────────────────

test('stop saves the time actually held, and the set is done', async () => {
  const c = await timed();
  try {
    go(c, 41);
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
    c.advance(5100);              // the face is redrawn four times a second: 5.1 s since the stop, which was 6.4 s into the hold
    assert.equal(clock(c, 41), 'rest 0:05');
  } finally { c.close(); }
});

test('stopped in the first second, one second is saved', async () => {
  const c = await timed();
  try {
    go(c, 41);
    c.advance(300);
    c.press(btn(c, 41));
    await c.settle();
    assert.deepEqual(sets(c), ['POST /card/api/set/41 {"done":true,"actual_seconds":1}']);
  } finally { c.close(); }
});

test('ticking the set by hand while its hold counts ends the count and starts the rest', async () => {
  const c = await timed();
  try {
    go(c, 41);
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
    go(c, 41);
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
    go(c, 41);
    c.advance(4000);
    c.rowFor(31).querySelector('.nums').click();                        // opens an edit panel: the whole card is rebuilt
    assert.ok(c.rowFor(31).classList.contains('editing'));
    assert.equal(clock(c, 41), '6');
    assert.deepEqual(shown(c), ['41:stop']);
    c.rowFor(31).querySelector('.edit .acts .btn.ghost').click();        // and again
    c.advance(2000);
    assert.equal(clock(c, 41), '4');
    out(c, 'lock off').querySelector('.swx').click();                    // and again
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
    go(c, 41);
    c.advance(9000);
    await c.settle();
    assert.equal(gets(c), before + 1, 'not while it gets ready, not while the hold counts');
    assert.equal(clock(c, 41), '1');
    assert.equal(c.text(51), '8 s');
  } finally { c.close(); }
});

test('a refresh during the rest brings the news and leaves the rest counting', async () => {
  const c = await timed();
  try {
    go(c, 41);
    c.advance(10000);
    await c.settle();
    c.state.exercises[2].sets[0].planned_seconds = 30;
    c.state.exercises[1].sets.push(kset(44, { s: 10 }));               // and a set added from the thread: a rebuild
    c.advance(5000);
    await c.settle();
    assert.equal(c.text(51), '30 s', 'the refresh landed');
    assert.ok(c.rowFor(44), 'the card was rebuilt with the new row');
    assert.equal(clock(c, 41), 'rest 0:05', 'the rest kept its count');
    assert.equal(c.document.querySelectorAll('#now').length, 1, 'one clock');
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
    go(c, 41);
    c.advance(2000);
    c.jump(58000);                                                       // a minute since the hold began, no tick fired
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
    go(c, 41);
    c.refuse('session closed');
    c.advance(10000);
    await c.settle();
    assert.ok(!c.rowFor(41).classList.contains('done'));
    assert.equal(clock(c, 41), null);
    assert.deepEqual(shown(c), ['41:start', '42:start', '43:start', '51:start']);
  } finally { c.close(); }
});

test('removing the set under a running timer just ends it, getting ready or holding', async () => {
  for (const wait of [2000, READY + 2000]) {
    const c = await timed();
    try {
      c.press(btn(c, 41));
      c.advance(wait);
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
  }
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

// ── the two beeps ────────────────────────────────────────────────────────────
// A hang is done looking at the edge, not at a phone on the floor: without a sound the only way to know the hold
// began, or ended, was to look down. One short beep at "ready 1" (get on), one longer and higher when the hold
// reaches zero (come off). A page may only make sound after a tap, so the tap on `start` is where the sound is
// opened. A phone or a view with no sound gets the timer as it was: every test above runs with none.
const loud = (over = {}, opts = {}) => boot(climber({ timer: true, ...over }), { clock: true, audio: true, ...opts });
// what has sounded by now, as [ms since `since`, hz, seconds]: a beep stopped before it began was never heard
const heard = (c, since = 0) => c.sound.beeps.filter((b) => !b.cut && b.at <= c.now()).map((b) => [b.at - since, b.hz, b.len]);

// Since 2026-12-28 a hold is counted IN: a short beep at ready 3, 2 and 1 (it was one, at ready 1). An even count
// is something to pull on to; one beep a second before the hold was a surprise each time.
test('a hold is counted in by three short beeps, at ready 3, 2 and 1, and ends on a longer, higher tone', async () => {
  const c = await loud();
  try {
    const tap = c.now();
    c.press(btn(c, 41));
    assert.equal(c.sound.made, 1, 'the sound is opened inside the tap on start, the one moment a page may open it');
    assert.equal(c.sound.resumed, 1);
    c.advance(1750);
    assert.equal(clock(c, 41), 'ready 4');
    assert.deepEqual(heard(c, tap), [], 'ready 5 and ready 4 are quiet');
    c.advance(250);
    assert.equal(clock(c, 41), 'ready 3');
    assert.deepEqual(heard(c, tap).map(([at]) => at), [2000], 'with the number, not a tick after it');
    c.advance(2000);
    assert.equal(clock(c, 41), 'ready 1');
    assert.deepEqual(heard(c, tap).map(([at]) => at), [2000, 3000, 4000], 'one a second: an even count to pull on to');
    c.advance(1000 + 9750);
    assert.equal(heard(c, tap).length, 3, 'the hold itself is quiet');
    c.advance(250);
    const all = heard(c, tap);
    assert.deepEqual(all.map(([at]) => at), [2000, 3000, 4000, 15000], 'zero: the 5 s of ready and the 10 s hold after the tap');
    const [[, hz1, len1], , , [, hz2, len2]] = all;
    assert.equal(new Set(all.slice(0, 3).map(([, hz, len]) => hz + '/' + len)).size, 1, 'the three are the same beep');
    assert.ok(hz2 > hz1, 'the last is higher');
    assert.ok(len2 >= 2 * len1, 'and clearly longer: it cannot be taken for one of the three');
    for (const [, hz, len] of all) {
      assert.ok(hz >= 600 && hz <= 3000, 'a pitch a phone speaker carries: ' + hz);
      assert.ok(len >= 0.1 && len <= 1, 'a beep, not a tone: ' + len);
    }
    c.advance(30000);
    await c.settle();
    assert.equal(c.sound.beeps.length, 4, 'the rest is quiet');
    assert.deepEqual(sets(c), ['POST /card/api/set/41 {"done":true}']);
    assert.deepEqual(c.errors, []);
  } finally { c.close(); }
});

test('every hold gets its own beeps, from the one sound the first tap opened', async () => {
  const c = await loud();
  try {
    go(c, 41);
    c.advance(10000);
    await c.settle();
    c.advance(20000);                                       // resting
    const tap = c.now();
    c.press(btn(c, 42));
    c.advance(READY + 10000);
    await c.settle();
    assert.deepEqual(heard(c, tap).map(([at]) => at).filter((at) => at >= 0), [2000, 3000, 4000, 15000]);
    assert.equal(c.sound.beeps.length, 8);
    assert.equal(c.sound.made, 1);
  } finally { c.close(); }
});

test('a hold of another length: the end beep is at ITS zero', async () => {
  const c = await loud();
  try {
    const tap = c.now();
    c.press(btn(c, 51));                                    // the 8 s lock-off
    c.advance(READY + 8000);
    await c.settle();
    assert.deepEqual(heard(c, tap).map(([at]) => at), [2000, 3000, 4000, 13000]);
  } finally { c.close(); }
});

test('called off before the count-in: no beep, then or later', async () => {
  const c = await loud();
  try {
    c.press(btn(c, 41));
    c.advance(1500);
    c.press(btn(c, 41));
    c.advance(30000);
    await c.settle();
    assert.deepEqual(heard(c), []);
  } finally { c.close(); }
});

test('called off in the last second of the get-ready, after its beeps: the end tone never comes', async () => {
  const c = await loud();
  try {
    const tap = c.now();
    c.press(btn(c, 41));
    c.advance(4500);
    c.press(btn(c, 41));
    c.advance(30000);
    await c.settle();
    assert.deepEqual(heard(c, tap).map(([at]) => at), [2000, 3000, 4000]);
    assert.deepEqual(sets(c), []);
  } finally { c.close(); }
});

test('a hold stopped early never gets the end beep, even stopped a moment before zero', async () => {
  for (const ms of [3200, 9800, 9990]) {
    const c = await loud();
    try {
      const tap = c.now();
      go(c, 41);
      c.advance(ms);
      c.press(btn(c, 41));
      c.advance(30000);
      await c.settle();
      assert.deepEqual(heard(c, tap).map(([at]) => at), [2000, 3000, 4000], 'stopped ' + ms + ' ms into the hold');
      assert.equal(sets(c).length, 1);
    } finally { c.close(); }
  }
});

test('ticking the set by hand ends its beeps too, getting ready or holding', async () => {
  for (const wait of [1800, 2500, READY + 3000]) {   // 1800: the first beep is already on the sound's clock, 200 ms ahead
    const c = await loud();
    try {
      const tap = c.now();
      c.press(btn(c, 41));
      c.advance(wait);
      c.tap(c.rowFor(41).querySelector('.circle'));
      await c.settle();
      c.advance(30000);
      await c.settle();
      assert.deepEqual(heard(c, tap).map(([at]) => at), wait > 4000 ? [2000, 3000, 4000] : wait > 2000 ? [2000] : [], 'ticked ' + wait + ' ms after the tap');
    } finally { c.close(); }
  }
});

test('a tab that slept through both moments does not beep late', async () => {
  const c = await loud();
  try {
    c.press(btn(c, 41));
    c.jump(READY + 10000 + 20000);
    c.document.dispatchEvent(new c.window.Event('visibilitychange'));
    c.advance(5000);
    await c.settle();
    assert.ok(c.rowFor(41).classList.contains('done'));
    assert.deepEqual(c.sound.beeps, [], 'a beep 20 s late is noise');
  } finally { c.close(); }
});

test('back mid-hold after sleeping through the get-ready: only the end beep, at zero', async () => {
  const c = await loud();
  try {
    const tap = c.now();
    c.press(btn(c, 41));
    c.advance(1000);
    c.jump(6500);                                           // 7.5 s since the tap: 2.5 s into the hold
    c.document.dispatchEvent(new c.window.Event('visibilitychange'));
    c.advance(7500);
    await c.settle();
    assert.deepEqual(heard(c, tap).map(([at]) => at), [15000]);
    assert.equal(c.sound.beeps.length, 1, 'the get-on beep it slept through was never made');
  } finally { c.close(); }
});

test('with READY_S at 0 there is no get-ready and so no first beep: only the one at zero', async () => {
  const c = await loud({}, { html: PAGE.replace('const READY_S = 5;', 'const READY_S = 0;') });
  try {
    const tap = c.now();
    c.press(btn(c, 41));
    c.advance(10000);
    await c.settle();
    assert.deepEqual(heard(c, tap).map(([at]) => at), [10000]);
    assert.equal(c.sound.beeps.length, 1);
  } finally { c.close(); }
});

test('a phone that refuses sound gets the timer as it was: silent, and nothing breaks', async () => {
  for (const audio of ['refuses', 'deaf']) {
    const c = await boot(climber({ timer: true }), { clock: true, audio });
    try {
      go(c, 41);
      assert.equal(clock(c, 41), '10', audio);
      c.advance(10000);
      await c.settle();
      assert.deepEqual(sets(c), ['POST /card/api/set/41 {"done":true}'], audio);
      assert.equal(clock(c, 41), 'rest 0:00', audio);
      c.press(btn(c, 42));                                  // and the next one, called off
      c.advance(2000);
      c.press(btn(c, 42));
      await c.settle();
      assert.equal(clock(c, 42), null, audio);
      assert.deepEqual(c.sound.beeps, [], audio);
      assert.deepEqual(c.errors, [], audio);
    } finally { c.close(); }
  }
});

test('a card without the timer never opens sound', async () => {
  for (const state of [climber(), fixture()]) {
    const c = await boot(state, { clock: true, audio: true });
    try {
      for (const row of c.rows().slice(0, 3)) c.tap(row.querySelector('.circle'));
      await c.settle();
      c.advance(20000);
      await c.settle();
      assert.equal(c.sound.made, 0);
      assert.deepEqual(c.errors, []);
    } finally { c.close(); }
  }
});

// ── a hold's seconds are kept over an answer that does not know about them ────
// The tick fix keeps what each unanswered tap asked for over any answer the page takes. For a hold stopped early
// that is the seconds held as well as the tick: an answer to an earlier tap on another set says this one is not
// done, and the row must not go back to its planned seconds (or lose its tick) until its own answer lands.
test('a hold stopped early keeps its tick and its seconds when another set\'s answer lands first', async () => {
  const c = await timed();
  try {
    go(c, 41); c.advance(3200);
    const real = c.window.fetch, gates = []; let sent = 0, answered = 0;
    c.window.fetch = async (...a) => { const mine = sent++; let open; const gate = new Promise((r) => { open = r; }); gates[mine] = open; const res = await real(...a); await gate; return res; };
    const answer = async () => { await c.settle(); gates[answered++](); await c.settle(); };
    c.tap(c.rowFor(31).querySelector('.circle'));     // a tick on another set, still on its way
    c.press(btn(c, 41));                              // the hold, stopped at 3 s, right behind it
    assert.equal(c.text(41), '3 s');
    await answer();                                   // the answer to 31's tick: to it, 41 is not done
    assert.equal(c.rowFor(41).classList.contains('done'), true, 'the hold stays ticked');
    assert.equal(c.text(41), '3 s', 'with the seconds really held');
    await answer();
    assert.equal(c.rowFor(41).classList.contains('done'), true);
    assert.equal(c.text(41), '3 s');
    assert.deepEqual(sets(c), ['POST /card/api/set/31 {"done":true}', 'POST /card/api/set/41 {"done":true,"actual_seconds":3}']);
  } finally { c.close(); }
});
