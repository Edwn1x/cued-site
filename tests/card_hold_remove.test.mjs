// Hold-to-confirm on the lift's 'remove' (2026-12-16): removing a whole exercise is the
// card's one destructive action with no undo. With a finger it is a HOLD — keep the
// finger down on 'remove' while it fills and the lift goes; lift early and nothing
// happens except a 'hold to remove' hint. Mouse / keyboard (a click with no touch before
// it) keep the two-tap 'remove → sure?' guard. Red-first for the hold, green guard for
// the two-tap.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot, until, out } from './harness.mjs';

// 'remove' waits behind the button at the right of the lift's name (2026-12-28); out() brings it out.
const rmxOf = (c, slug) => out(c, slug).querySelector('.rmx');
const exDeletes = (c) => c.calls.filter((x) => x.method === 'DELETE' && x.path.startsWith('/card/api/exercise/'));

test('a finger held on remove deletes the lift once the hold completes', async () => {
  const c = await boot();
  try {
    const rmx = rmxOf(c, 'bench press');
    c.touch(rmx, 'touchstart', 50, 50);
    assert.ok(rmx.classList.contains('holding'), 'the button fills while held');
    assert.equal(exDeletes(c).length, 0, 'nothing is deleted the moment the finger lands');
    await until(() => exDeletes(c).length === 1, { timeout: 2000 });
    assert.equal(exDeletes(c)[0].path, '/card/api/exercise/bench_press');
    const end = c.touch(rmx, 'touchend', 50, 50);
    assert.ok(end.defaultPrevented, 'no synthetic click after the hold');
    await c.settle();
  } finally { c.close(); }
});

test('a quick tap on remove deletes nothing and says to hold', async () => {
  const c = await boot();
  try {
    const rmx = rmxOf(c, 'bench press');
    c.touch(rmx, 'touchstart', 50, 50);
    const end = c.touch(rmx, 'touchend', 50, 50);
    assert.ok(end.defaultPrevented, 'the tap is not turned into a click (which would arm the two-tap)');
    await new Promise((r) => setTimeout(r, 900));
    assert.equal(exDeletes(c).length, 0);
    assert.equal(rmxOf(c, 'bench press').textContent, 'hold to remove');
  } finally { c.close(); }
});

test('a hold cancelled by a scroll (touchcancel) deletes nothing', async () => {
  const c = await boot();
  try {
    const rmx = rmxOf(c, 'bench press');
    c.touch(rmx, 'touchstart', 50, 50);
    c.touch(rmx, 'touchcancel', 50, 50);
    await new Promise((r) => setTimeout(r, 900));
    assert.equal(exDeletes(c).length, 0);
    assert.ok(!rmxOf(c, 'bench press').classList.contains('holding'));
  } finally { c.close(); }
});

test('guard: a click (mouse / keyboard) still arms "sure?" and a second click deletes', async () => {
  const c = await boot();
  try {
    rmxOf(c, 'cable fly').click();
    assert.equal(rmxOf(c, 'cable fly').textContent, 'sure?');
    assert.equal(exDeletes(c).length, 0);
    rmxOf(c, 'cable fly').click();
    await until(() => exDeletes(c).length === 1);
    assert.equal(exDeletes(c)[0].path, '/card/api/exercise/cable_fly');
    await c.settle();
  } finally { c.close(); }
});
