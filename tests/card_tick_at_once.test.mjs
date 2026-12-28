// A tap shows at once, every time (2026-12-28).
//
// The card fills a circle the moment the finger lifts and tells the server after. Only the FIRST tap after the card
// opened did that. Each row's handlers held the set (and each exercise's, the exercise) of the state they were drawn
// from; a server answer replaces the state with new objects and the rows are redrawn in place, so every later tap
// changed an object the page no longer draws from, and nothing moved until the server answered. On a gym's
// connection that is a second or more of a dead-looking tap, and a second tap in that gap un-ticks the set.
// The actions now look up the set or exercise they are about by id, in the state as it is when they run.
//
// The stub server answers on the next tick of the event loop, so "before the answer" is the line right after the tap.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot, fixture, set, until, out } from './harness.mjs';

const circle = (c, id) => c.rowFor(id).querySelector('.circle');
const done = (c, id) => c.rowFor(id).classList.contains('done');
const prog = (c) => c.document.getElementById('prog').textContent;
const two = () => { const st = fixture(); st.exercises[1].sets.push(set(22, 30, 12)); st.set_count = 4; return st; };

test('the first tick after the card opens shows at once (as it always did)', async () => {
  const c = await boot(two());
  try {
    c.tap(circle(c, 11));
    assert.equal(done(c, 11), true);
    assert.equal(prog(c), '2 / 4 sets');
    await c.settle();
    assert.equal(done(c, 11), true);
  } finally { c.close(); }
});

test('a tick after the server answered an earlier one shows at once too', async () => {
  const c = await boot(two());
  try {
    c.tap(circle(c, 11)); await c.settle();        // the answer replaces the page's state
    c.tap(circle(c, 21));
    assert.equal(done(c, 21), true, 'the circle fills before the server answers');
    assert.equal(prog(c), '3 / 4 sets', 'and the count moves with it');
    assert.match(c.document.getElementById('vol').textContent, /2,520 lb/, 'and the pounds: two sets of 135 × 8 on file, 30 × 12 shown now');
    await c.settle();
    c.tap(circle(c, 22));
    assert.equal(done(c, 22), true, 'and the one after that');
    await c.settle();
    assert.deepEqual(c.posts().map((p) => [p.path, p.body.done]), [['/card/api/set/11', true], ['/card/api/set/21', true], ['/card/api/set/22', true]], 'one save each, nothing sent twice');
  } finally { c.close(); }
});

test('an untick after an answer shows at once', async () => {
  const c = await boot(two());
  try {
    c.tap(circle(c, 11)); await c.settle();
    c.tap(circle(c, 11));
    assert.equal(done(c, 11), false);
    assert.equal(prog(c), '1 / 4 sets');
    await c.settle();
    assert.equal(done(c, 11), false);
  } finally { c.close(); }
});

// A save that does not land takes back what the tap showed: the circle (it always did) and, with it, the count and
// the pounds in the bar, which used to stay as if the save had landed until the next answer.
test('a save that fails takes the tick back, and the count and the pounds with it', async () => {
  const c = await boot(two());
  try {
    c.window.fetch = async () => ({ ok: false, status: 500, json: async () => ({ ok: false, error: 'try again' }) });
    c.tap(circle(c, 11));
    assert.equal(prog(c), '2 / 4 sets', 'shown at once');
    await c.settle();
    assert.equal(done(c, 11), false);
    assert.equal(prog(c), '1 / 4 sets');
    assert.match(c.document.getElementById('vol').textContent, /1,080 lb/);
  } finally { c.close(); }
});

test('a save that fails after an earlier answer takes the tick back', async () => {
  const c = await boot(two());
  try {
    c.tap(circle(c, 11)); await c.settle();
    c.window.fetch = async () => ({ ok: false, status: 500, json: async () => ({ ok: false, error: 'try again' }) });
    c.tap(circle(c, 21));
    assert.equal(done(c, 21), true, 'shown at once');
    await c.settle();
    assert.equal(done(c, 21), false, 'and taken back when the save did not land');
    assert.equal(prog(c), '2 / 4 sets');
  } finally { c.close(); }
});

test('"+ set" after an answer shows the new row at once', async () => {
  const c = await boot(two());
  try {
    c.tap(circle(c, 11)); await c.settle();
    const before = c.rows().length;
    [...c.document.querySelectorAll('.addset')][1].click();        // cable fly
    assert.equal(c.rows().length, before + 1, 'the new row is there before the server answers');
    await c.settle();
  } finally { c.close(); }
});

// 'remove' waits behind the button at the right of the lift's name on this page; out() brings it out.
const rmxOf = (c, label) => out(c, label).querySelector('.rmx');

test('a finger held on remove after an answer takes the lift off at once', async () => {
  const c = await boot(two());
  try {
    c.tap(circle(c, 11)); await c.settle();
    // The server holds its answer until told, so what the page shows meanwhile is the page's own doing.
    const real = c.window.fetch; let answer; const held = new Promise((r) => { answer = r; });
    c.window.fetch = async (...a) => { await held; return real(...a); };
    c.touch(rmxOf(c, 'cable fly'), 'touchstart', 50, 50);
    await until(() => !c.rowFor(21), { timeout: 2000 });           // the hold completes (650 ms) and the lift is gone
    assert.equal(c.rows().length, 2, 'bench press is all that is left, before the server has said a word');
    assert.equal(c.deletes().length, 0, 'the answer is still held');
    answer(); await c.settle();
    assert.equal(c.deletes()[0].path, '/card/api/exercise/cable_fly');
  } finally { c.close(); }
});

test('a mouse on remove (remove, then sure?) after an answer takes the lift off at once, as it did', async () => {
  const c = await boot(two());
  try {
    c.tap(circle(c, 11)); await c.settle();
    rmxOf(c, 'cable fly').click(); rmxOf(c, 'cable fly').click();
    assert.equal(c.rowFor(21), undefined, 'its rows are gone before the server answers');
    assert.equal(c.rows().length, 2);
    await c.settle();
  } finally { c.close(); }
});

// ── a tick the server has not answered yet is not taken back by an earlier answer ──
// Two ticks inside one round trip (catching up on sets after the fact, or a slow gym connection): the first tick's
// answer was written before the second tick reached the server, so it does not know about it. Taking that answer
// as the whole state un-ticked the second set until its own answer came: a tick, a blink off, a tick again.
// The page now keeps what each unanswered tap asked for over any answer it takes.
//
// `slow` lets the stub server handle a request the moment it arrives and holds each answer until `answer()`.
function slow(c, { failing = [] } = {}) {
  const real = c.window.fetch, gates = []; let sent = 0, answered = 0;
  c.window.fetch = async (...a) => {
    const mine = sent++; let open; const gate = new Promise((r) => { open = r; }); gates[mine] = open;
    const res = failing.includes(mine + 1) ? { ok: false, status: 500, json: async () => ({ ok: false, error: 'try again' }) } : await real(...a);
    await gate;
    return res;
  };
  return { answer: async () => { await c.settle(); gates[answered++](); await c.settle(); } };   // answers come back in the order sent
}
const shown = (c) => [11, 12, 21, 22].map((id) => (done(c, id) ? 'x' : '.')).join('');

test('two ticks inside one round trip: the first answer does not take the second tick back', async () => {
  const c = await boot(two());                       // 12 is done
  try {
    c.tap(circle(c, 11)); await c.settle();          // past the first answer, as mid-session
    const net = slow(c);
    c.tap(circle(c, 21)); c.tap(circle(c, 22));
    assert.equal(shown(c), 'xxxx');
    await net.answer();                              // the answer to 21's tick: it knows nothing of 22's
    assert.equal(shown(c), 'xxxx', 'the second tick stays shown');
    assert.equal(prog(c), '4 / 4 sets', 'and so does the count');
    await net.answer();
    assert.equal(shown(c), 'xxxx');
    assert.equal(prog(c), '4 / 4 sets');
  } finally { c.close(); }
});

test('an untick waiting for its answer is not put back by an earlier answer either', async () => {
  const c = await boot(two());
  try {
    c.tap(circle(c, 11)); await c.settle();
    const net = slow(c);
    c.tap(circle(c, 21)); c.tap(circle(c, 12));      // a tick, then an untick of the set that was done
    assert.equal(shown(c), 'x.x.');
    await net.answer();                              // 21's answer still has 12 as done
    assert.equal(shown(c), 'x.x.', 'the untick stays shown');
    await net.answer();
    assert.equal(shown(c), 'x.x.');
    assert.equal(prog(c), '2 / 4 sets');
  } finally { c.close(); }
});

test('a tick and its untick inside one round trip end unticked, with no flip in between', async () => {
  const c = await boot(two());
  try {
    c.tap(circle(c, 11)); await c.settle();
    const net = slow(c);
    c.tap(circle(c, 21)); c.tap(circle(c, 21));      // changed their mind
    assert.equal(done(c, 21), false);
    await net.answer();                              // the tick's answer says done
    assert.equal(done(c, 21), false, 'the later tap is what stands');
    await net.answer();
    assert.equal(done(c, 21), false);
    assert.deepEqual(c.posts().slice(-2).map((p) => p.body.done), [true, false]);
  } finally { c.close(); }
});

test('a later tick whose save fails is taken back, even after an earlier answer came in between', async () => {
  const c = await boot(two());
  try {
    c.tap(circle(c, 11)); await c.settle();
    const net = slow(c, { failing: [2] });
    c.tap(circle(c, 21)); c.tap(circle(c, 22));
    await net.answer();                              // 21 saved; 22 still waiting and still shown
    assert.equal(shown(c), 'xxxx');
    await net.answer();                              // 22's save did not land
    assert.equal(shown(c), 'xxx.', 'only the one that failed goes back');
    assert.equal(prog(c), '3 / 4 sets');
  } finally { c.close(); }
});

test('an earlier save that fails leaves a later tap on the same set alone', async () => {
  const c = await boot(two());
  try {
    c.tap(circle(c, 11)); await c.settle();
    const net = slow(c, { failing: [1] });
    c.tap(circle(c, 21)); c.tap(circle(c, 21));      // tick (will fail), then untick
    await net.answer();
    assert.equal(done(c, 21), false, 'the later tap stands; the failed one takes nothing back');
    await net.answer();
    assert.equal(done(c, 21), false);
  } finally { c.close(); }
});
