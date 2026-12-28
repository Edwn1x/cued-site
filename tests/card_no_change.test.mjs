// The no-change guard (2026-12-27, row kinds). The card learned to draw holds, added weight and distances for
// people the backend sends a `kind` for. A lifter's state carries none of the new keys, and for them the page must
// be what it was: the same DOM, the same text, the same requests, the same look.
//
// snapshots/card_lifter.json is what the page on main BEFORE row kinds (cued-site 966637d) drew and sent, scene by
// scene (card_scenes.mjs walks them and says how the file is made). This holds today's card.html to it. A failure
// here means lifters would see a change: fix the page, or, if the change is meant for them, re-make the snapshot
// and read its diff.
//
// Re-made once since, on 2026-12-28, from that same page with the bottom-bar fix (the bar no longer covers the end
// of the card, card_footer_room.test.mjs), which is a change for everyone and is in this branch too. Every scene
// came out the same; one style rule differs, the room `body` leaves under the card.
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

// The look. jsdom lays nothing out, so this pins the stylesheet instead: every rule the page had is still there,
// word for word and in the same order, and a rule that was added only styles a class the old page never used
// (so it cannot reach an element a lifter's card is made of).
const NEW_CLASSES = ['aim', 'detail', 'plain', 'tm', 'clock', 'tbtn', 'kinds', 'kind', 'detail-in', 'time-in', 'addw'];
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
