// Layouts that fit the session (2026-12-28). Three of them live here: the card's name, pace beside a run's time, and
// finished exercises folding out of the way. (The clock in the bottom bar is in card_bar_clock.test.mjs.)
//
// Each is drawn only from a key the backend sends to people the row-kinds build is on for (`session.title`, a
// `dist` row, `kinds`), so a lifter's card with none of them is the card card_no_change.test.mjs pins. Red-first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot, climber, fixture, kex, kset, set } from './harness.mjs';

const title = (c) => c.document.querySelector('.hdr h1').textContent;
const pace = (c, id) => { const p = c.rowFor(id).querySelector('.pace'); return p ? p.textContent : null; };
const run = (sets, over = {}) => climber({
  kinds: ['load', 'reps', 'hold', 'dist'], exercises: [kex('track_repeats', 'dist', sets)], set_count: sets.length, ...over,
});

// ── the card's name ──────────────────────────────────────────────────────────
// A card was named for its template: a runner's interval day read "legs · sat". The coach can now name the card
// (`session.title`), and the page says that name where the template's stood.

test('a card the coach named says that name, then the day', async () => {
  const st = climber(); st.session.title = 'Track Repeats';
  const c = await boot(st);
  try { assert.equal(title(c), 'Track Repeats · sat'); } finally { c.close(); }
});

test('a card with no name, or a name that is not one, keeps the template\'s', async () => {
  for (const t of [undefined, null, '', '   ', 7, {}, ['hangs']]) {
    const st = climber(); st.session.title = t;
    const c = await boot(st);
    try { assert.equal(title(c), 'climb strength · sat', JSON.stringify(t)); } finally { c.close(); }
  }
});

test('the name is text, never markup', async () => {
  const st = climber(); st.session.title = '<img src=x onerror=1>';
  const c = await boot(st);
  try {
    assert.equal(title(c), '<img src=x onerror=1> · sat');
    assert.equal(c.document.querySelector('.hdr img'), null);
  } finally { c.close(); }
});

test('a refresh that brings a new name redraws it', async () => {
  const c = await boot(climber(), { clock: true });
  try {
    assert.equal(title(c), 'climb strength · sat');
    c.state.session.title = 'hangboard';
    c.state.updated_at = 'renamed';
    c.advance(5000); await c.settle();
    assert.equal(title(c), 'hangboard · sat');
  } finally { c.close(); }
});

// ── pace beside a run's time ─────────────────────────────────────────────────
// "400 m in 1:32" is a time; a runner reads a pace. Where a row has a distance and a time, the pace sits small
// beside it. It is said per mile on a row written in miles, per kilometre on a row written in kilometres, and on a
// row written in metres per kilometre for someone whose card is in kilograms, else per mile.

test('a run with a time says its pace: per mile on a pounds card', async () => {
  const c = await boot(run([kset(1, { m: 400, s: 92 }), kset(2, { m: 5000, s: 1650 }), kset(3, { m: 3218.688, s: 1080 })]));
  try {
    assert.equal(c.text(1), '400 m in 1:32', 'the row itself reads as it did');
    assert.equal(pace(c, 1), '6:10 /mi');
    assert.equal(pace(c, 2), '5:30 /km', 'written in kilometres: per kilometre');
    assert.equal(pace(c, 3), '9:00 /mi', 'written in miles: per mile');
  } finally { c.close(); }
});

test('metres on a kilogram card are paced per kilometre', async () => {
  const c = await boot(run([kset(1, { m: 400, s: 92 }), kset(2, { m: 3218.688, s: 1080 })], { unit: 'kg', volume: 0 }));
  try {
    assert.equal(pace(c, 1), '3:50 /km');
    assert.equal(pace(c, 2), '9:00 /mi', 'a row written in miles is still per mile');
  } finally { c.close(); }
});

test('no pace where it would say nothing: no time yet, one mile or one kilometre exactly, or a sprint', async () => {
  const c = await boot(run([kset(1, { m: 400 }), kset(2, { m: 1609.344, s: 510 }), kset(3, { m: 1000, s: 290 }), kset(4, { m: 100, s: 15 }), kset(5, { m: 0, s: 60 })]));
  try {
    assert.equal(pace(c, 1), null, 'no time');
    assert.equal(pace(c, 2), null, '1 mi in 8:30 is its own pace');
    assert.equal(pace(c, 3), null, '1 km in 4:50 is its own pace');
    assert.equal(pace(c, 4), null, 'a 100 m sprint is read in seconds');
    assert.equal(pace(c, 5), null, 'no distance');
  } finally { c.close(); }
});

test('the pace follows the time: what was run, once it is logged, and an edit', async () => {
  const c = await boot(run([kset(1, { m: 400, s: 92 })]), { clock: true });
  try {
    assert.equal(pace(c, 1), '6:10 /mi');
    c.rowFor(1).querySelector('.nums').click();
    const sec = [...c.rowFor(1).querySelectorAll('.edit .stepper')].find((s) => s.querySelector('.lbl').textContent === 'sec');
    const minus = sec.querySelector('button');
    minus.click(); minus.click();   // 1:30
    c.rowFor(1).querySelector('.edit .acts .btn:not(.ghost)').click();
    await c.settle();
    assert.equal(c.text(1), '400 m in 1:30');
    assert.equal(pace(c, 1), '6:02 /mi');
  } finally { c.close(); }
});

// A row is one line. On a narrow phone a long one (a time, its pace, the edited dot, a PR) has no room for all of
// it, and the tick wraps under the numbers (seen in a real browser at 320px, 2026-12-28). The pace is what gives
// way. jsdom lays nothing out, so the test says where the pieces sit: a row whose tick starts below its numbers
// has wrapped.
test('a row with no room for its pace drops the pace, not the tick', async () => {
  const c = await boot(run([kset(1, { m: 400, s: 92 }), kset(2, { m: 400, s: 95 })]));
  try {
    assert.equal(pace(c, 1), '6:10 /mi');
    const shown = (id) => { const p = c.rowFor(id).querySelector('.pace'); return !!p && !p.hidden; };
    assert.ok(shown(1) && shown(2), 'nothing is laid out: both stand');
    // Row 1 is too long with its pace showing: the tick sits on a second line until the pace is put away.
    const proto = c.window.HTMLElement.prototype;
    const wrapped = (el) => { const row = el.closest('.row'); return !!row && row.dataset.set === '1' && !row.querySelector('.pace').hidden; };
    Object.defineProperty(proto, 'offsetHeight', { configurable: true, get(){ return this.classList.contains('nums') ? 44 : this.classList.contains('circle') ? 34 : 0; } });
    Object.defineProperty(proto, 'offsetTop', { configurable: true, get(){ return this.classList.contains('nums') ? 8 : this.classList.contains('circle') ? (wrapped(this) ? 56 : 13) : 0; } });
    c.window.dispatchEvent(new c.window.Event('resize'));
    assert.equal(shown(1), false, 'the long row lost its pace');
    assert.equal(shown(2), true, 'a row with room keeps it');
    assert.equal(pace(c, 1), '6:10 /mi', 'put away, not thrown away: it is back when there is room');
  } finally { c.close(); }
});

test('only a distance row has a pace', async () => {
  const c = await boot(climber());
  try { assert.equal(c.document.querySelector('.pace'), null); } finally { c.close(); }
  const d = await boot(fixture());
  try { assert.equal(d.document.querySelector('.pace'), null); } finally { d.close(); }
});

// ── finished exercises fold out of the way ───────────────────────────────────
// Once every set of an exercise is done it folds to one line, so the exercise being done is near the top and the
// card gets shorter as the session goes. Three rules keep it from ever moving a row under a thumb: it folds only
// after the exercise's LAST set, only once the card has been left alone for a moment (FOLD_MS), and a tap that
// lands just after a fold is ignored. A tap on the line opens it again, and what was opened by hand stays open.
// Only on an open card, and only for people the build is on for (`kinds` is in their state).
const FOLD = 1200;
const box = (c, label) => [...c.document.querySelectorAll('.ex')].find((b) => (b.querySelector('.name span, .fold .fname') || {}).textContent === label);
const line = (c, label) => { const b = box(c, label); return b ? b.querySelector('.fold') : null; };
const rowsIn = (c, label) => box(c, label).querySelectorAll('.row').length;
const tickRow = (c, id) => c.tap(c.rowFor(id).querySelector('.circle'));
const end = async (c) => { await c.settle(); c.close(); };
// a climber who has done both pull-up sets already
const pulled = (over = {}) => { const st = climber({ done_count: 2, ...over }); st.exercises[0].sets = [kset(31, { w: 45, r: 5 }, true), kset(32, { w: 45, r: 5 }, true)]; return st; };

test('an exercise that is already finished when the card opens is one line: its name and what was done', async () => {
  const c = await boot(pulled(), { clock: true });
  try {
    const f = line(c, 'weighted pull up');
    assert.ok(f, 'folded');
    assert.equal(f.tagName, 'BUTTON');
    assert.equal(f.getAttribute('aria-expanded'), 'false');
    assert.equal(f.querySelector('.fname').textContent, 'weighted pull up');
    assert.equal(f.querySelector('.fsum').textContent, '2 sets');
    assert.equal(rowsIn(c, 'weighted pull up'), 0, 'its rows are put away');
    assert.equal(box(c, 'weighted pull up').querySelector('.more, .addset'), null, 'and its controls with them');
    assert.equal(line(c, 'dead hang'), null, 'an exercise with sets to do is open');
    assert.equal(rowsIn(c, 'dead hang'), 3);
    assert.equal(c.document.getElementById('prog').textContent.includes('2'), true, 'the count still counts its sets');
    assert.deepEqual(c.errors, []);
  } finally { await end(c); }
});

test('one set reads "1 set"', async () => {
  const st = pulled(); st.exercises[0].sets.pop(); st.done_count = 1; st.set_count = 5;
  const c = await boot(st);
  try { assert.equal(line(c, 'weighted pull up').querySelector('.fsum').textContent, '1 set'); } finally { await end(c); }
});

test('a tap on the line opens it, and it stays open', async () => {
  const c = await boot(pulled(), { clock: true });
  try {
    c.press(line(c, 'weighted pull up'));
    assert.equal(line(c, 'weighted pull up'), null);
    assert.equal(rowsIn(c, 'weighted pull up'), 2);
    assert.ok(c.rowFor(31).classList.contains('done'));
    c.advance(10000); await c.settle();
    assert.equal(rowsIn(c, 'weighted pull up'), 2, 'what was opened by hand is not folded again');
  } finally { await end(c); }
});

// Founder, 2026-12-28: "when an exercise is done and it closes, if i open it back up i cant close it again".
test('an opened finished exercise folds back with the chevron beside its name, and opens again from its line', async () => {
  const c = await boot(pulled(), { clock: true });
  try {
    c.press(line(c, 'weighted pull up'));
    const rf = box(c, 'weighted pull up').querySelector('.name .refold');
    assert.ok(rf, 'a fold button on the open finished exercise');
    assert.equal(rf.tagName, 'BUTTON');
    assert.equal(rf.getAttribute('aria-expanded'), 'true');
    assert.equal(rf.getAttribute('aria-label'), 'fold weighted pull up');
    c.press(rf);
    assert.ok(line(c, 'weighted pull up'), 'folded again');
    assert.equal(rowsIn(c, 'weighted pull up'), 0);
    c.press(line(c, 'weighted pull up'));
    assert.equal(rowsIn(c, 'weighted pull up'), 2, 'and it opens again');
    assert.deepEqual(c.errors, []);
  } finally { await end(c); }
});

test('an exercise with sets to do has no fold button; once finished, folded and opened again it has one', async () => {
  const st = pulled(); st.exercises[0].sets[1] = kset(32, { w: 45, r: 5 }); st.done_count = 1;
  const c = await boot(st, { clock: true });
  try {
    assert.equal(box(c, 'weighted pull up').querySelector('.refold'), null, 'a set still to do: nothing to fold');
    assert.equal(box(c, 'dead hang').querySelector('.refold'), null);
    tickRow(c, 32); await c.settle();
    c.advance(FOLD + 300);
    c.press(line(c, 'weighted pull up'));
    c.press(box(c, 'weighted pull up').querySelector('.refold'));
    assert.ok(line(c, 'weighted pull up'), 'folded by hand');
  } finally { await end(c); }
});

test('a card without the build, and a finished card, have no fold button', async () => {
  for (const st of [(() => { const x = pulled(); delete x.kinds; return x; })(), (() => { const x = pulled(); x.session.status = 'done'; return x; })()]) {
    const c = await boot(st);
    try { assert.equal(c.document.querySelector('.refold'), null); } finally { await end(c); }
  }
});

test('ticking an exercise\'s last set folds it, but only once the card has been left alone for a moment', async () => {
  const st = pulled(); st.exercises[0].sets[1] = kset(32, { w: 45, r: 5 }); st.done_count = 1;
  const c = await boot(st, { clock: true });
  try {
    assert.equal(line(c, 'weighted pull up'), null, 'one set still to do: open');
    tickRow(c, 32); await c.settle();
    assert.equal(rowsIn(c, 'weighted pull up'), 2, 'nothing moves at the tick');
    c.advance(FOLD - 250);
    assert.equal(rowsIn(c, 'weighted pull up'), 2, 'nor a second after it');
    c.advance(500);
    assert.ok(line(c, 'weighted pull up'), 'left alone for ' + FOLD + ' ms: folded');
    assert.equal(rowsIn(c, 'dead hang'), 3);
  } finally { await end(c); }
});

test('a touch on the card starts the wait again: nothing folds under a moving thumb', async () => {
  const st = pulled(); st.exercises[0].sets[1] = kset(32, { w: 45, r: 5 }); st.done_count = 1;
  const c = await boot(st, { clock: true });
  try {
    tickRow(c, 32); await c.settle();
    c.advance(1000);
    c.touch(c.document.body, 'touchstart', 100, 300);        // a thumb comes down, to scroll or to tap
    c.advance(1000);
    assert.equal(line(c, 'weighted pull up'), null, 'a second after the touch: still open');
    c.advance(500);
    assert.ok(line(c, 'weighted pull up'));
  } finally { await end(c); }
});

test('a tap that lands just after a fold is ignored: the row under it is not the row it was aimed at', async () => {
  const st = pulled(); st.exercises[0].sets[1] = kset(32, { w: 45, r: 5 }); st.done_count = 1;
  const c = await boot(st, { clock: true });
  try {
    tickRow(c, 32); await c.settle();
    c.advance(FOLD + 250);
    assert.ok(line(c, 'weighted pull up'));
    const before = c.posts().length;
    tickRow(c, 41);                                           // a finger that was already on its way down
    await c.settle();
    assert.equal(c.posts().length, before, 'nothing was ticked');
    assert.ok(!c.rowFor(41).classList.contains('done'));
    c.advance(600);
    tickRow(c, 41); await c.settle();
    assert.ok(c.rowFor(41).classList.contains('done'), 'a moment later the card answers as always');
  } finally { await end(c); }
});

test('nothing folds while a save is on its way, and a tick whose save fails folds nothing', async () => {
  const st = pulled(); st.exercises[0].sets[1] = kset(32, { w: 45, r: 5 }); st.done_count = 1;
  const c = await boot(st, { clock: true });
  try {
    c.refuse('nope');
    tickRow(c, 32);
    c.advance(FOLD + 500);
    assert.equal(line(c, 'weighted pull up'), null, 'the save has not answered yet');
    await c.settle(); c.advance(FOLD + 500);
    assert.equal(line(c, 'weighted pull up'), null);
    assert.ok(!c.rowFor(32).classList.contains('done'), 'the tick came back');
  } finally { await end(c); }
});

test('nothing folds while an edit panel or a form is open', async () => {
  const st = pulled(); st.exercises[0].sets[1] = kset(32, { w: 45, r: 5 }); st.done_count = 1;
  const c = await boot(st, { clock: true });
  try {
    tickRow(c, 32); await c.settle();
    c.rowFor(41).querySelector('.nums').click();              // an edit panel on another row
    c.advance(FOLD * 3);
    assert.equal(line(c, 'weighted pull up'), null);
    c.rowFor(41).querySelector('.edit .acts .btn.ghost').click();
    c.advance(FOLD + 250);
    assert.ok(line(c, 'weighted pull up'), 'closed: it folds');
  } finally { await end(c); }
});

test('a folded exercise that gets a set to do opens by itself', async () => {
  const c = await boot(pulled(), { clock: true });
  try {
    assert.ok(line(c, 'weighted pull up'));
    c.state.exercises[0].sets.push(kset(33, { w: 45, r: 5 }));   // the coach added a set from the thread
    c.state.set_count = 7; c.state.updated_at = 'more';
    c.advance(5000); await c.settle();
    assert.equal(line(c, 'weighted pull up'), null);
    assert.equal(rowsIn(c, 'weighted pull up'), 3);
  } finally { await end(c); }
});

test('a finished card is not folded: it is the record of the session', async () => {
  const st = pulled(); st.session.status = 'done';
  const c = await boot(st);
  try {
    assert.equal(c.document.querySelector('.fold'), null);
    assert.equal(rowsIn(c, 'weighted pull up'), 2);
  } finally { await end(c); }
});

test('a card without the build never folds', async () => {
  const st = fixture({ done_count: 2 }); st.exercises[0].sets = [set(11, 135, 8, true), set(12, 135, 8, true)];
  const c = await boot(st, { clock: true });
  try {
    assert.equal(c.document.querySelector('.fold'), null);
    tickRow(c, 21); await c.settle(); c.advance(FOLD * 3);
    assert.equal(c.document.querySelector('.fold'), null);
    assert.equal(c.rows().length, 3);
  } finally { await end(c); }
});

test('a record made in a folded exercise still shows on its line', async () => {
  const st = pulled(); st.exercises[0].sets[1].pr = 'PR: +45 × 5, up from +35 × 5';
  const c = await boot(st);
  try { assert.ok(line(c, 'weighted pull up').querySelector('.medal')); } finally { await end(c); }
});

// ── last time ────────────────────────────────────────────────────────────────
// What they did at this exercise last time, written by the backend (`exercises[].last`), on the quiet line under
// its name with the detail and their best.

test('last time is said under the exercise name, between the detail and the best', async () => {
  const st = climber({ benchmarks: [{ label: 'dead hang', best: '12 s' }] });
  st.exercises[1].last = '10 s, 10 s, 8 s';
  const c = await boot(st);
  try {
    const sub = box(c, 'dead hang').querySelector('.sub');
    assert.deepEqual([...sub.children].map((el) => el.className + ': ' + el.textContent), ['detail: 20 mm edge', 'last: last 10 s, 10 s, 8 s', 'best: best 12 s']);
    assert.equal(box(c, 'weighted pull up').querySelector('.last'), null, 'only where the backend sent one');
  } finally { await end(c); }
});

test('last time is text, and anything that is not a line of text is left out', async () => {
  for (const v of [undefined, null, '', '   ', 7, {}, ['135 × 8']]) {
    const st = climber(); st.exercises[1].last = v;
    const c = await boot(st);
    try { assert.equal(c.document.querySelector('.last'), null, JSON.stringify(v)); } finally { await end(c); }
  }
  const st = climber(); st.exercises[1].last = '<b>135</b>';
  const c = await boot(st);
  try { assert.equal(box(c, 'dead hang').querySelector('.last').textContent, 'last <b>135</b>'); assert.equal(box(c, 'dead hang').querySelector('.last b'), null); } finally { await end(c); }
});

test('a refresh that brings a new last time redraws it', async () => {
  const c = await boot(climber(), { clock: true });
  try {
    c.state.exercises[1].last = '10 s, 9 s'; c.state.updated_at = 'last';
    c.advance(5000); await c.settle();
    assert.equal(box(c, 'dead hang').querySelector('.last').textContent, 'last 10 s, 9 s');
  } finally { await end(c); }
});

// ── a run of hangs says so before it starts ──────────────────────────────────

test('a hold exercise that will run on says its rest under the name', async () => {
  const st = climber({ timer: true }); st.exercises[1].rest_seconds = 150;
  const c = await boot(st);
  try {
    assert.equal(box(c, 'dead hang').querySelector('.sub .rest').textContent, '2:30 rest');
    assert.equal(box(c, 'lock off').querySelector('.rest'), null, 'no planned rest: nothing said');
  } finally { await end(c); }
  const off = climber(); off.exercises[1].rest_seconds = 150;      // the card does not keep time: nothing runs on
  const d = await boot(off);
  try { assert.equal(d.document.querySelector('.sub .rest'), null); } finally { await end(d); }
});

// ── the count at the top ─────────────────────────────────────────────────────
// What is said about progress is whichever is the smaller number: sets done in the first half ("3 of 12 sets"),
// sets left in the second ("4 sets left"). The smaller number is the one that moves, and the one people act on.
const prog = (c) => c.document.getElementById('prog').textContent;
const six = (done) => { const st = climber({ done_count: done }); let n = 0; for (const ex of st.exercises) for (const s of ex.sets) if (n++ < done) Object.assign(s, { done: true, actual_weight: s.planned_weight, actual_reps: s.planned_reps, actual_seconds: s.planned_seconds }); return st; };

test('the count says sets done in the first half, sets left in the second, and when all are done', async () => {
  const want = ['0 of 6 sets', '1 of 6 sets', '2 of 6 sets', '3 of 6 sets', '2 sets left', '1 set left', 'all 6 sets done'];
  for (let done = 0; done <= 6; done++) {
    const c = await boot(six(done));
    try { assert.equal(prog(c), want[done]); } finally { await end(c); }
  }
});

test('the count follows a tick at once', async () => {
  const c = await boot(six(3), { clock: true });
  try {
    assert.equal(prog(c), '3 of 6 sets');
    tickRow(c, 42);
    assert.equal(prog(c), '2 sets left');
    await c.settle();
    assert.equal(prog(c), '2 sets left');
  } finally { await end(c); }
});

test('a finished card says what was done of what was planned', async () => {
  const st = six(5); st.session.status = 'done';
  const c = await boot(st);
  try { assert.equal(prog(c), '5 of 6 sets'); } finally { await end(c); }
});

test('a card without the build counts as it always did', async () => {
  const c = await boot(fixture());
  try { assert.equal(prog(c), '1 / 3 sets'); } finally { await end(c); }
});

// ── the tick is a big target ─────────────────────────────────────────────────
// One-thumb studies put the size past which misses stop falling at about 9.6 mm, which is 58 px on an iPhone. The
// whole row outside its numbers ticks the set, so the row's height is the target's.
test('a row is at least 58 px tall, and its ring is drawn large enough to aim at', () => {
  const css = readFileSync(new URL('../card.html', import.meta.url), 'utf8').match(/<style>([\s\S]*?)<\/style>/)[1].replace(/\/\*[\s\S]*?\*\//g, '');
  const rule = (sel) => (css.match(new RegExp('(?:^|\\})\\s*' + sel.replace(/[.]/g, '\\.') + '\\{([^}]*)\\}')) || [, ''])[1];
  const px = (text, prop) => Number((text.match(new RegExp('(?:^|;)' + prop + ':(\\d+)px')) || [, 0])[1]);
  assert.ok(px(rule('.row'), 'min-height') >= 58, rule('.row'));
  assert.ok(px(rule('.circle'), 'width') >= 34 && px(rule('.circle'), 'height') >= 34, rule('.circle'));
});
