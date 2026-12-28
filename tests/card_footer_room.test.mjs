// The bar at the bottom of the card is fixed over the page, and it is two rows tall once a set is logged (the
// total and save, then "slide to finish"). The page used to keep a fixed 96px free under the card whatever the
// bar's height, so with a set logged the bar covered the lower part of "+ exercise" at the end of the scroll
// (measured 2026-12-27 in Chromium at 390 × 844: 21 of the button's 48px). The room is now the bar's own height.
// jsdom lays nothing out, so the bar's height is given by hand here; real browsers were measured for the fix.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boot, fixture } from './harness.mjs';

const room = (c) => c.document.documentElement.style.getPropertyValue('--room');
const barIs = (c, px) => Object.defineProperty(c.document.getElementById('footer'), 'offsetHeight', { configurable: true, get: px });

test('the card keeps as much room under it as the bar is tall, and follows the bar when it grows', async () => {
  const c = await boot(fixture());
  try {
    let tall = 74;
    barIs(c, () => tall);
    tall = 136;                                             // "slide to finish" joins the bar
    c.tap(c.rowFor(11).querySelector('.circle'));
    assert.equal(room(c), '154px', 'the bar with the slide, and 18px of air, measured as the bar is redrawn');
    await c.settle();
    tall = 74;                                              // one row again
    c.tap(c.rowFor(11).querySelector('.circle'));
    assert.equal(room(c), '92px');
    await c.settle();
  } finally { c.close(); }
});

test('a bar that has not been laid out yet changes nothing: the page keeps the room its stylesheet gives', async () => {
  const c = await boot(fixture());
  try {
    c.tap(c.rowFor(11).querySelector('.circle'));
    await c.settle();
    assert.equal(room(c), '');
  } finally { c.close(); }
});

test('the stylesheet takes the room from the bar, and still has a floor for before it is measured', async () => {
  const c = await boot(fixture());
  try {
    const css = c.document.querySelector('style').textContent;
    assert.match(css, /body\{[^}]*padding:[^;}]*var\(--room,\s*calc\(env\(safe-area-inset-bottom\) \+ 96px\)\)/);
  } finally { c.close(); }
});
