// The card as a lifter has always had it, walked scene by scene (2026-12-27, the row-kinds change).
//
// capture(html) boots a page's text against states that carry NONE of the row-kind keys (no `kinds`, `goal`,
// `benchmarks`, `timer`, no `kind` / `detail` on an exercise, no seconds or metres on a set) and returns, per scene,
// what the page drew (#app's innerHTML, what each input holds, #footer's outerHTML, frame by frame) and what it sent (method, path and the
// body's bytes), plus the page's style rules. card_no_change.test.mjs holds today's card.html to
// snapshots/card_lifter.json, which is this file's output for the page as it was on main before row kinds
// (cued-site 966637d). A lifter's card must not move: same DOM, same text, same requests.
//
// To look at a page by hand, or to re-make the snapshot after a change to the lifter's card that is MEANT:
//   node card_scenes.mjs ../card.html > snapshots/card_lifter.json      (or `-` to read the page from stdin)
// and read the diff of the JSON: it is exactly what changed for them.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { boot, fixture, set, out } from './harness.mjs';

const exBox = (c, label) => [...c.document.querySelectorAll('.ex')].find((b) => b.querySelector('.name span').textContent.startsWith(label));
const type = (c, input, value) => { input.value = value; input.dispatchEvent(new c.window.Event('input', { bubbles: true })); };
const submit = (c, form) => form.dispatchEvent(new c.window.Event('submit', { bubbles: true, cancelable: true }));
const done = (st) => { st.session.status = 'done'; return st; };

// name → [the state it opens on, the walk]. `shot(label)` keeps a frame mid-walk (an optimistic state, before the
// backend has answered); the frame after everything settled is always kept as 'end'.
export const SCENES = {
  'opened': [fixture, async () => {}],
  'edit panel open': [fixture, async (c) => { c.rowFor(11).querySelector('.nums').click(); }],
  'edit panel: stepped and saved': [fixture, async (c, shot) => {
    c.rowFor(11).querySelector('.nums').click();
    const [lb, reps] = c.rowFor(11).querySelectorAll('.edit .stepper');
    lb.querySelectorAll('button')[1].click();          // + 5 lb
    reps.querySelectorAll('button')[0].click();        // − 1 rep
    shot('stepped');
    c.rowFor(11).querySelector('.edit .acts .btn:not(.ghost)').click();
    shot('optimistic');
  }],
  'edit panel: typed and saved': [fixture, async (c) => {
    c.rowFor(21).querySelector('.nums').click();
    const [lb] = c.rowFor(21).querySelectorAll('.edit .stepper input');
    type(c, lb, '32.5');
    c.rowFor(21).querySelector('.edit .acts .btn:not(.ghost)').click();
  }],
  'edit panel: cancelled': [fixture, async (c) => {
    c.rowFor(11).querySelector('.nums').click();
    c.rowFor(11).querySelector('.edit .acts .btn.ghost').click();
  }],
  'set ticked': [fixture, async (c, shot) => { c.tap(c.rowFor(11).querySelector('.circle')); shot('optimistic'); }],
  'set unticked': [fixture, async (c, shot) => { c.tap(c.rowFor(12).querySelector('.circle')); shot('optimistic'); }],
  '+ set': [fixture, async (c, shot) => { exBox(c, 'bench press').querySelector('.addset').click(); shot('ghost'); }],
  'set swiped open': [fixture, async (c) => { c.swipe(c.rowFor(11), { dx: -70 }); }],
  'set deleted': [fixture, async (c) => { c.swipe(c.rowFor(11), { dx: -70 }); c.press(c.rowFor(11).querySelector('.swipeact')); }],
  '+ exercise form': [fixture, async (c) => { c.document.querySelector('.addex .open').click(); }],
  '+ exercise sent': [fixture, async (c, shot) => {
    c.document.querySelector('.addex .open').click();
    const form = c.document.querySelector('.addex form'), [lb, reps, sets] = form.querySelectorAll('.nums3 input');
    form.querySelector('input[type=text]').value = 'Overhead Press';
    lb.value = '95'; reps.value = '6'; sets.value = '4';
    submit(c, form);
    shot('ghost');
  }],
  '+ exercise sent with the numbers left blank': [fixture, async (c, shot) => {
    c.document.querySelector('.addex .open').click();
    const form = c.document.querySelector('.addex form');
    form.querySelector('input[type=text]').value = 'face pull';
    form.querySelectorAll('.nums3 input')[2].value = '';
    submit(c, form);
    shot('ghost');
  }],
  '+ exercise with no name': [fixture, async (c) => {
    c.document.querySelector('.addex .open').click();
    submit(c, c.document.querySelector('.addex form'));
  }],
  'swap and remove brought out': [fixture, async (c) => { out(c, 'bench press'); }],
  'swap form': [fixture, async (c) => { out(c, 'bench press').querySelector('.swx').click(); }],
  'swap sent': [fixture, async (c) => {
    out(c, 'bench press').querySelector('.swx').click();
    const form = exBox(c, 'bench press').querySelector('form.swap'), [lb, reps] = form.querySelectorAll('.nums3 input');
    form.querySelector('input[type=text]').value = 'incline db press';
    lb.value = '50'; reps.value = '10';
    submit(c, form);
  }],
  'remove armed': [fixture, async (c) => { out(c, 'cable fly').querySelector('.rmx').click(); }],
  'remove confirmed': [fixture, async (c) => { out(c, 'cable fly').querySelector('.rmx').click(); out(c, 'cable fly').querySelector('.rmx').click(); }],
  'a poll that brings a change': [fixture, async (c) => {
    c.state.exercises[1].sets[0].done = true; c.state.exercises[1].sets[0].actual_weight = 30; c.state.exercises[1].sets[0].actual_reps = 12;
    c.state.done_count = 2; c.state.volume_lb = 1440;
    c.document.dispatchEvent(new c.window.Event('visibilitychange'));
  }],
  'nothing logged yet': [() => fixture({ exercises: [{ slug: 'squat', label: 'squat', bodyweight: false, sets: [set(11, 225, 5), set(12, 225, 5)] }], volume_lb: 0, done_count: 0, set_count: 2 }), async () => {}],
  'bodyweight, blank and half-plate rows': [() => fixture({
    exercises: [{ slug: 'pull_up', label: 'pull up', bodyweight: true, sets: [set(11, 0, 12), set(12, null, 10), set(13, 0, 8, true)] },
                { slug: 'db_curl', label: 'db curl', bodyweight: false, sets: [set(21, 22.5, 10, true), set(22, 22.5, 10, false, { actual_weight: 25, actual_reps: 8, edited: true })] }],
    volume_lb: 225, done_count: 2, set_count: 5 }), async () => {}],
  'a PR': [() => fixture({
    exercises: [{ slug: 'bench_press', label: 'bench press', bodyweight: false, sets: [set(11, 140, 8, true, { pr: '140 × 8 is a PR 🎉 last time was 135 × 8.' }), set(12, 140, 8)] }],
    volume_lb: 1120, done_count: 1, set_count: 2 }), async () => {}],
  'finished': [() => done(fixture()), async () => {}],
  'finished with nothing done': [() => done(fixture({ exercises: [{ slug: 'squat', label: 'squat', bodyweight: false, sets: [set(11, 225, 5)] }], volume_lb: 0, done_count: 0, set_count: 1 })), async () => {}],
  'no exercises': [() => fixture({ exercises: [], volume_lb: 0, done_count: 0, set_count: 0 }), async () => {}],
};

// The page's style rules, one string each, in order (comments dropped, an @media or @keyframes block kept whole).
export function cssRules(html) {
  const css = (html.match(/<style>([\s\S]*?)<\/style>/) || [, ''])[1].replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [];
  let depth = 0, start = 0;
  for (let i = 0; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}' && --depth === 0) { rules.push(css.slice(start, i + 1).trim()); start = i + 1; }
  }
  return rules;
}

export async function capture(html) {
  const scenes = {};
  for (const [name, [state, walk]] of Object.entries(SCENES)) {
    const c = await boot(state(), { html });
    try {
      const frames = {};
      // innerHTML does not carry what an input holds (a stepper's number is a property, not an attribute): kept beside it
      const shot = (label) => {
        const app = c.document.getElementById('app');
        frames[label] = { app: app.innerHTML, inputs: [...app.querySelectorAll('input')].map((i) => i.value), footer: c.document.getElementById('footer').outerHTML };
      };
      await walk(c, shot);
      await c.settle();
      shot('end');
      scenes[name] = { frames, sent: c.wire.slice() };
    } finally { c.close(); }
  }
  return { css: cssRules(html), scenes };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const from = process.argv[2] || '../card.html';
  process.stdout.write(JSON.stringify(await capture(readFileSync(from === '-' ? 0 : from, 'utf8')), null, 1) + '\n');
}
