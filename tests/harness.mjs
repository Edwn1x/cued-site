// Boots card.html in jsdom with the backend stubbed. The page's own script runs
// unmodified; fetch is replaced with an in-memory session that answers like
// card_page.build_state (same keys) so rendering and gestures are testable
// without a browser. Touch events are plain Events carrying a `touches` array —
// that's all the page reads.
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const html = readFileSync(new URL('../card.html', import.meta.url), 'utf8');

export function set(id, weight, reps, done = false, extra = {}) {
  return { id, index: 0, planned_weight: weight, planned_reps: reps,
           actual_weight: done ? weight : null, actual_reps: done ? reps : null,
           done, edited: false, source: 'card', pr: null, ...extra };
}

export function fixture(overrides = {}) {
  return {
    ok: true,
    session: { id: 7, template_key: 'push_a', status: 'active', weekday: 'thu', started_at: null, finished_at: null },
    exercises: [
      { slug: 'bench_press', label: 'bench press', bodyweight: false, sets: [set(11, 135, 8, false), set(12, 135, 8, true)] },
      { slug: 'cable_fly', label: 'cable fly', bodyweight: false, sets: [set(21, 30, 12, false)] },
    ],
    bodyweight: false, volume_lb: 1080, done_count: 1, set_count: 3, updated_at: 't1',
    ...overrides,
  };
}

// ── row kinds (2026-12-27): what the backend adds for someone the build is on for ──
// A set as build_state sends it then: the four keys there always were plus seconds, metres and `text`
// (the row as the backend writes it). `n` = { w, r, s, m }: planned weight, reps, seconds, metres.
export function kset(id, n = {}, done = false, extra = {}) {
  const { w = 0, r = 0, s = null, m = null } = n;
  return { id, index: 0, planned_weight: w, planned_reps: r, actual_weight: done ? w : null, actual_reps: done ? r : null,
           done, edited: false, source: 'card', pr: null,
           planned_seconds: s, actual_seconds: done ? s : null, planned_distance_m: m, actual_distance_m: done ? m : null,
           text: '', ...extra };
}
export const kex = (slug, kind, sets, detail = '') =>
  ({ slug, label: slug.replace(/_/g, ' '), bodyweight: false, sets, kind, detail });

// A climber's strength day: weighted pull-ups (added weight), dead hangs on an edge and lock-offs (timed holds).
export function climber(overrides = {}) {
  return {
    ok: true,
    session: { id: 9, template_key: 'climb_strength', status: 'active', weekday: 'sat', started_at: null, finished_at: null },
    exercises: [
      kex('weighted_pull_up', 'added', [kset(31, { w: 45, r: 5 }), kset(32, { w: 45, r: 5 })]),
      kex('dead_hang', 'hold', [kset(41, { s: 10 }), kset(42, { s: 10 }), kset(43, { s: 10 })], '20 mm edge'),
      kex('lock_off', 'hold', [kset(51, { s: 8 })], '90°, each side'),
    ],
    bodyweight: false, volume_lb: 0, done_count: 0, set_count: 6, updated_at: 't1',
    kinds: ['load', 'reps', 'added', 'hold'],
    ...overrides,
  };
}

export async function until(cond, { timeout = 1500, step = 5 } = {}) {
  const t0 = Date.now();
  for (;;) {
    const v = cond();
    if (v) return v;
    if (Date.now() - t0 > timeout) throw new Error('timed out waiting for condition');
    await new Promise((r) => setTimeout(r, step));
  }
}

// The stub backend: the routes card.html calls, answering with the whole state as card_page.py does.
// Only what the page can observe is modelled (done / actual numbers, the totals, added and removed rows).
const isLift = (ex) => !ex.kind || ex.kind === 'load';
function recalc(state) {
  let vol = 0, done = 0, n = 0;
  for (const ex of state.exercises) for (const s of ex.sets) {
    if (s.warmup) continue;   // a warm-up counts nowhere (workouts/warmups.py)
    n++;
    if (!s.done) continue;
    done++;
    if (isLift(ex)) vol += Math.round((s.actual_weight || 0) * (s.actual_reps || 0));
  }
  state.done_count = done; state.set_count = n;
  if (state.unit !== 'kg') state.volume_lb = vol;      // pounds stay pounds; this stub does not keep both
  if ('unit' in state) state.volume = vol;             // the total in their unit (card_page.py: `volume`; each set to a whole number, a half goes up)
}
// An exercise's swap and remove wait behind the button at the right of its name (2026-12-28): this brings them out
// (or leaves them out) and gives back the exercise's block.
export function out(c, label) {
  const box = () => [...c.document.querySelectorAll('.ex')].find((b) => b.querySelector('.name span').textContent.startsWith(label));
  if (!box().querySelector('.swx')) box().querySelector('.more').click();
  return box();
}
const FIELDS = ['weight', 'reps', 'seconds', 'distance_m'];
function answer(state, method, path, body, ids) {
  const one = path.match(/^\/card\/api\/set\/(-?\d+)$/);
  const lift = path.match(/^\/card\/api\/exercise\/([^/]+)(\/swap)?$/);
  const warmups = path.match(/^\/card\/api\/exercise\/([^/]+)\/warmups$/);
  const timed = 'kinds' in state;   // the build is on for them: rows carry seconds and metres
  const rowsFor = (n, b) => Array.from({ length: n }, (_, i) => {
    const s = timed ? kset(ids.next++, { w: Number(b.weight || 0), r: Number(b.reps || 0), s: b.seconds ?? null, m: b.distance_m ?? null })
                    : set(ids.next++, Number(b.weight || 0), Number(b.reps || 0));
    s.index = i; return s;
  });
  const lifted = (b, n) => {
    const ex = { slug: String(b.name).toLowerCase().replace(/[^a-z0-9]+/g, '_'), label: String(b.name).toLowerCase(), bodyweight: false, sets: rowsFor(n, b) };
    if (timed) { ex.kind = b.kind || 'load'; ex.detail = b.detail || ''; }
    return ex;
  };
  if (method === 'DELETE' && one) {
    for (const ex of state.exercises) ex.sets = ex.sets.filter((s) => s.id !== Number(one[1]));
  } else if (method === 'POST' && one && body) {
    for (const ex of state.exercises) for (const s of ex.sets) if (s.id === Number(one[1])) {
      for (const f of FIELDS) if (body['actual_' + f] !== undefined && body['actual_' + f] !== null && ('planned_' + f) in s) s['actual_' + f] = Number(body['actual_' + f]);
      if (typeof body.warmup === 'boolean' && state.warmups === true) { if (body.warmup) s.warmup = true; else delete s.warmup; }
      if ('done' in body) {
        s.done = !!body.done;
        for (const f of FIELDS) if (('planned_' + f) in s) s['actual_' + f] = s.done ? (s['actual_' + f] ?? s['planned_' + f]) : null;
      }
      s.edited = FIELDS.some((f) => s['actual_' + f] != null && Number(s['actual_' + f]) !== Number(s['planned_' + f] || 0));
      // a reps row given weight: the backend makes the exercise added weight, and writes the set that way
      if (ex.kind === 'reps' && Number(body.actual_weight) > 0) { ex.kind = 'added'; s.text = '+' + Number(s.actual_weight) + ' × ' + (s.actual_reps ?? s.planned_reps); }
    }
  } else if (method === 'POST' && path === '/card/api/set' && body) {
    const ex = state.exercises.find((x) => x.slug === body.exercise), mine = ex ? ex.sets.filter((s) => !s.warmup) : [];
    const last = ex && (mine[mine.length - 1] || ex.sets[ex.sets.length - 1]);   // one more working set
    if (last) ex.sets.push({ ...last, id: ids.next++, index: last.index + 1, done: false, edited: false, pr: null,
                             ...Object.fromEntries(FIELDS.filter((f) => ('actual_' + f) in last).map((f) => ['actual_' + f, null])) });
  } else if (method === 'POST' && warmups && body && state.warmups === true) {
    // a ramp in front of the working sets (the backend's numbers are its own; these are only lighter, in order)
    const ex = state.exercises.find((x) => x.slug === decodeURIComponent(warmups[1]));
    if (ex) {
      ex.sets = ex.sets.filter((s) => !(s.warmup && !s.done));
      const first = ex.sets.find((s) => !s.warmup), n = body.sets ?? 2, w = first ? Number(first.planned_weight) : 0;
      const ramp = Array.from({ length: n }, (_, i) => {
        const s = set(ids.next++, Math.max(5, Math.round((w * (0.4 + 0.45 * i / Math.max(1, n - 1))) / 5) * 5), [8, 5, 3, 2][i], false, { warmup: true });
        s.index = i - n; return s;
      });
      ex.sets = [...ex.sets.filter((s) => s.warmup), ...ramp, ...ex.sets.filter((s) => !s.warmup)];
    }
  } else if (method === 'POST' && path === '/card/api/exercise' && body) {
    state.exercises.push(lifted(body, Math.max(1, Number(body.sets) || 3)));
  } else if (method === 'POST' && lift && lift[2] && body) {
    const i = state.exercises.findIndex((x) => x.slug === decodeURIComponent(lift[1]));
    if (i >= 0) {
      const old = state.exercises[i], kept = old.sets.filter((s) => s.done);
      old.sets = kept;
      state.exercises.splice(i + 1, 0, lifted(body, Math.max(1, Number(body.sets) || 3)));
      if (!kept.length) state.exercises.splice(i, 1);
    }
  } else if (method === 'DELETE' && lift && !lift[2]) {
    state.exercises = state.exercises.filter((x) => x.slug !== decodeURIComponent(lift[1]));
  } else if (method === 'POST' && path === '/card/api/finish') {
    state.session.status = 'done';
  } else if (method === 'POST' && path === '/card/api/unit' && body && 'unit' in state && state.unit !== body.unit) {
    // the backend converts every weight it sends: here to the nearest half kilogram, and back to the nearest 5 lb
    const to = body.unit === 'kg' ? (w) => Math.round(w / 2.20462262 * 2) / 2 : (w) => Math.round(w * 2.20462262 / 5) * 5;
    for (const ex of state.exercises) for (const s of ex.sets) for (const k of ['planned_weight', 'actual_weight']) if (typeof s[k] === 'number') s[k] = to(s[k]);
    state.unit = body.unit;
  }
  if (method !== 'GET') recalc(state);
}

// boot(state, { html, clock }) → c
//   html   another page's text in place of ../card.html (the no-change guard boots origin/main's page this way)
//   clock  the page's Date.now() and setInterval are the test's: nothing moves until advance(ms), which fires each
//          interval when it falls due (the hold timer's tick, the 5-second poll); jump(ms) moves the time alone,
//          the way a backgrounded tab's timers stop while the clock runs on.
//   audio  jsdom has no sound, as some phones' views have none. `true` gives the page an AudioContext on the test's
//          clock that writes down every beep put on it (c.sound.beeps: { at: ms on the test's clock, hz, len:
//          seconds, cut: stopped before it began }); 'refuses' = opening it throws; 'deaf' = it opens, then
//          refuses to resume and to make anything.
//   wake   jsdom has no screen wake lock, as an older phone has none. `true` gives the page one that writes down
//          what is asked of it (c.lock: { asked, held: locks held now, released }); 'refuses' = every request is
//          refused, as a phone in Low Power Mode refuses.
export async function boot(state = fixture(), { html: page = html, clock = false, audio = false, wake = false } = {}) {
  const calls = [], wire = [], errors = [], refusals = [], ids = { next: 1000 };
  const lock = { asked: 0, held: 0, released: 0 };
  let now = 1_800_000_000_000;
  const intervals = [];
  const sound = { made: 0, resumed: 0, beeps: [] };
  class FakeAudio {
    constructor() {
      if (audio === 'refuses') throw new Error('NotAllowedError');
      sound.made++; this.born = now; this.state = 'suspended'; this.destination = {};
    }
    get currentTime() { return (now - this.born) / 1000; }
    resume() {
      sound.resumed++;
      if (audio === 'deaf') return Promise.reject(new Error('NotAllowedError'));
      this.state = 'running';
      return Promise.resolve();
    }
    createGain() {
      if (audio === 'deaf') throw new Error('InvalidStateError');
      return { gain: { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {} }, connect(to) { return to; } };
    }
    createOscillator() {
      if (audio === 'deaf') throw new Error('InvalidStateError');
      const ctx = this, b = { at: null, hz: 0, len: null, cut: false };
      let from = null;
      return {
        type: 'sine',
        frequency: { get value() { return b.hz; }, set value(v) { b.hz = v; } },
        connect(to) { return to; },
        start(when = ctx.currentTime) { from = when; b.at = Math.round(ctx.born + when * 1000); sound.beeps.push(b); },
        stop(when = ctx.currentTime) { if (when <= from) b.cut = true; else b.len = Math.round((when - from) * 1000) / 1000; },
      };
    }
  }
  const dom = new JSDOM(page, {
    url: 'http://localhost/card.html?t=tok',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    beforeParse(window) {
      window.scrollTo = () => {};
      window.addEventListener('error', (e) => errors.push(e.error || e.message));   // anything the page's script throws
      if (audio) window.AudioContext = FakeAudio;
      if (wake) Object.defineProperty(window.navigator, 'wakeLock', { configurable: true, value: {
        request(type) {
          lock.asked++;
          if (wake === 'refuses' || type !== 'screen') return Promise.reject(new Error('NotAllowedError'));
          lock.held++;
          let on = true;
          return Promise.resolve({ addEventListener() {}, get released() { return !on; },
                                   release() { if (on) { on = false; lock.held--; lock.released++; } return Promise.resolve(); } });
        },
      } });
      if (clock) {
        window.Date.now = () => now;
        window.setInterval = (fn, ms) => { const h = { fn, ms, due: now + ms }; intervals.push(h); return h; };
        window.clearInterval = (h) => { const i = intervals.indexOf(h); if (i >= 0) intervals.splice(i, 1); };
      }
      window.fetch = async (url, opts = {}) => {
        const method = opts.method || 'GET';
        const path = String(url).replace(/^https?:\/\/[^/]+/, '');
        const body = opts.body ? JSON.parse(opts.body) : undefined;
        calls.push({ method, path, body });
        wire.push(method + ' ' + path + (opts.body ? ' ' + opts.body : ''));   // the bytes, key order and all
        if (method !== 'GET' && refusals.length) {
          const error = refusals.shift();
          return { ok: false, status: 400, json: async () => ({ ok: false, error }) };
        }
        answer(state, method, path, body, ids);
        state.updated_at = 't' + calls.length;
        const sent = JSON.stringify({ ...state, ok: true });   // a real response is a copy, never the server's own objects
        return { ok: true, status: 200, json: async () => JSON.parse(sent) };
      };
    },
  });
  const { window } = dom;
  await until(() => window.document.querySelector('.row') || window.document.querySelector('.addex, .doneline'));
  const rows = () => [...window.document.querySelectorAll('.row')];
  const rowFor = (id) => rows().find((r) => r.dataset.set === String(id));
  const bodyOf = (row) => row.querySelector('.nums');   // where a finger lands on a row
  const text = (id) => rowFor(id).querySelector('.nums').firstChild.textContent;   // how a row reads
  function touch(el, type, x, y) {
    const e = new window.Event(type, { bubbles: true, cancelable: true });
    const pts = type === 'touchend' || type === 'touchcancel' ? [] : [{ clientX: x, clientY: y }];
    Object.defineProperty(e, 'touches', { value: pts });
    Object.defineProperty(e, 'changedTouches', { value: [{ clientX: x, clientY: y }] });
    el.dispatchEvent(e);
    return e;
  }
  // A finger drag on the row body: start, N moves along (dx, dy), lift.
  function swipe(row, { dx, dy = 0, x0 = 200, y0 = 100, steps = 4 }) {
    const el = bodyOf(row);
    touch(el, 'touchstart', x0, y0);
    for (let i = 1; i <= steps; i++) touch(el, 'touchmove', x0 + (dx * i) / steps, y0 + (dy * i) / steps);
    touch(el, 'touchend', x0 + dx, y0 + dy);
  }
  function tap(el, x = 200, y = 100) { touch(el, 'touchstart', x, y); return touch(el, 'touchend', x, y); }
  // What a browser does with a finger tap: touchstart, touchend, then a synthetic click
  // unless touchend was preventDefault'ed.
  function press(el, x = 200, y = 100) { const end = tap(el, x, y); if (!end.defaultPrevented) el.click(); }
  const settle = () => new Promise((r) => setTimeout(r, 20));
  const posts = () => calls.filter((c) => c.method === 'POST');
  const deletes = () => calls.filter((c) => c.method === 'DELETE');
  const close = () => window.close();
  function advance(ms) {
    const end = now + ms;
    for (;;) {
      const next = intervals.filter((h) => h.due <= end).sort((a, b) => a.due - b.due)[0];
      if (!next) break;
      now = next.due; next.due += next.ms; next.fn();
    }
    now = end;
  }
  const jump = (ms) => { now += ms; for (const h of intervals) if (h.due < now) h.due = now; };
  const refuse = (error) => refusals.push(error);   // the next write is answered 400 with this line, as card_page.py refuses one
  return { dom, window, document: window.document, state, calls, wire, errors, rows, rowFor, bodyOf, text, touch, swipe, tap, press, settle,
           posts, deletes, close, advance, jump, refuse, sound, lock, now: () => now };
}
