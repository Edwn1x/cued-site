// The no-change guard (2026-12-27, row kinds; re-made 2026-12-28 for the redesign). A lifter's state carries none of
// the keys the card has learned since (`kind`, `goal`, `benchmarks`, `timer`, `unit`), and for them the page must be
// what this snapshot says: the same DOM, the same text, the same requests, the same look.
//
// snapshots/card_lifter.json is what the page draws and sends, scene by scene (card_scenes.mjs walks them and says
// how the file is made). Its history:
//   - first made from the page on main BEFORE row kinds (cued-site 966637d);
//   - re-made on 2026-12-28 from that page with the bottom-bar fix (card_footer_room.test.mjs): every scene the
//     same, one style rule different, the room `body` leaves under the card;
//   - re-made the same day for the redesign (the founder's ask: less clutter, better-made cards), which changes
//     the card for everyone. What a lifter's card DRAWS is the redesigned card; what it SENDS did not change by a
//     byte in any of the 25 scenes, compared one by one. One scene was added, the swap / remove button.
//   - re-made once more that day after the research pass. For a lifter every one of the 26 scenes draws and sends
//     exactly what it did (compared one by one: no frame, no input, no request differs). Only style rules moved:
//     a row is 60 px tall and its ring 34 px (the tick is a bigger target), the dot between the pieces of the line
//     under an exercise name is one rule for all of them, and the row's own clock face is gone (the count is in the
//     bottom bar, on cards that keep time). Everything else that was added styles pieces a lifter's card has none of.
// A failure here means lifters would see a change: fix the page, or, if the change is meant for them, re-make the
// snapshot and read its diff.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { capture, cssRules, SCENES } from './card_scenes.mjs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const was = JSON.parse(read('./snapshots/card_lifter.json'));
const page = read('../card.html');
const now = await capture(page);

test('the snapshot covers every scene, and every scene is in the snapshot', () => {
  assert.deepEqual(Object.keys(was.scenes), Object.keys(SCENES));
});

for (const name of Object.keys(SCENES)) {
  test('a lifter\'s card is unchanged: ' + name, () => {
    const a = was.scenes[name], b = now.scenes[name];
    assert.deepEqual(b.sent, a.sent, 'the same requests, byte for byte');
    assert.deepEqual(Object.keys(b.frames), Object.keys(a.frames));
    for (const f of Object.keys(a.frames)) {
      assert.equal(b.frames[f].app, a.frames[f].app, '#app at "' + f + '"');
      assert.deepEqual(b.frames[f].inputs, a.frames[f].inputs, 'what the inputs hold at "' + f + '"');
      assert.equal(b.frames[f].footer, a.frames[f].footer, '#footer at "' + f + '"');
    }
  });
}

// The look. jsdom lays nothing out, so this pins the stylesheet instead: every rule in the snapshot is still there,
// word for word and in the same order, and a rule added since only styles a class named in NEW_CLASSES, which no
// element of a lifter's card has (so it cannot reach one).
// Classes a rule may be added for without re-making the snapshot, because no element of a lifter's card has them.
// Empty since the snapshot was re-made on 2026-12-28: name a class here when the card learns a new piece.
const NEW_CLASSES = ['wux', 'warm', 'wtag', 'wu',   // warm-ups (2026-12-28): drawn only when the state says `warmups: true`
  'dunits',                                     // a distance's unit (2026-12-28): only in a form, once 'distance' is picked
  'refold'];                                    // folding an open finished exercise back (2026-12-28): only where exercises fold (`kinds`)
const classesIn = (selector) => (selector.match(/\.[a-zA-Z_][\w-]*/g) || []).map((c) => c.slice(1));

test('every style rule the card had is still there, unchanged and in order', () => {
  const rules = cssRules(page);
  let at = -1;
  for (const rule of was.css) {
    const i = rules.indexOf(rule, at + 1);
    assert.ok(i > at, 'missing, changed or moved: ' + rule.slice(0, 90));
    at = i;
  }
});

test('a rule that was added only styles a class the old card never used', () => {
  const old = new Set(was.css);
  const oldText = was.css.join('\n') + '\n' + Object.values(was.scenes).flatMap((s) => Object.values(s.frames)).map((f) => f.app + f.footer).join('\n');
  for (const c of NEW_CLASSES) {
    assert.ok(!new RegExp('[.\\s"]' + c + '(?![\\w-])').test(oldText), 'the old card already used .' + c);
  }
  for (const rule of cssRules(page).filter((r) => !old.has(r))) {
    assert.ok(!rule.startsWith('@'), 'an added @-rule needs a look by hand: ' + rule.slice(0, 90));
    for (const selector of rule.slice(0, rule.indexOf('{')).split(',')) {
      assert.ok(classesIn(selector).some((c) => NEW_CLASSES.includes(c)), 'this added selector can reach the old card: ' + selector.trim());
    }
  }
});
