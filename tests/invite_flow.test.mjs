// cued.fit/invite — where a friend's invite link lands (2026-12-11). The coach sends a member their
// link (app.cued.fit/i/KATE1263, backend); it forwards here as /invite?ref=KATE1263.
//   welcome  "Kate invited you to Cued" (first name from GET /invite/<code>)  →  "Accept invite"
//   value    three rows  →  "Continue"
//   form     the root page's sign-up card (js/signup.js), the code already in, the code question hidden,
//            posted with source "invite"
//   done     "You're in." + "Text your coach" (the backend's link, pre-filled with "hey, kate sent me")
// A code that is not active → the normal sign-up with a line saying so. A lookup that fails → the plain
// "You're invited to Cued", and the code still goes up. Never against the real backend.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { loadPage } from './page.mjs';

const html = loadPage('invite.html');
const LINK = 'https://spectrum.test/users/pu_1/redirect?msg=hey%2C%20kate%20sent%20me';

async function until(cond, { timeout = 4000, step = 10 } = {}) {
  const t0 = Date.now();
  for (;;) { const v = cond(); if (v) return v;
    if (Date.now() - t0 > timeout) throw new Error('timeout');
    await new Promise(r => setTimeout(r, step)); }
}
const wait = ms => new Promise(r => setTimeout(r, ms));

// lookup: what GET /invite/<code> answers (an object, an Error to fail the request, or a number of ms to stall)
function boot({ url = 'https://cued.fit/invite?ref=KATE1263', lookup = { status: 'ok', active: true, inviter: 'Kate', code: 'KATE1263' },
                signup = { status: 'ok', live: true, imessage_link: LINK, hook_deferred: true, referral: { credited: true, referrer: 'Kate' } },
                desktop = false, tracker = true } = {}) {
  const gets = [], posted = [], events = [];
  const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url,
    beforeParse(w) {
      w.matchMedia = (q) => ({ matches: /reduced-motion/.test(q) || (desktop && /hover/.test(q)) || (desktop && /^\(min-width: 768px\)$/.test(q)),
                               media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
      w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
      w.HTMLMediaElement.prototype.play = () => Promise.resolve(); w.HTMLMediaElement.prototype.pause = () => {}; w.HTMLMediaElement.prototype.load = () => {};
      if (tracker) w.umami = { track: (name, data) => events.push(JSON.parse(JSON.stringify({ name, data }))) };
      w.fetch = async (u, opts) => {
        u = String(u);
        if (!opts || !opts.method || opts.method === 'GET') {
          gets.push(u);
          if (lookup instanceof Error) throw lookup;
          if (typeof lookup === 'number') { await wait(lookup); return { ok: true, json: async () => ({ status: 'ok', active: true, inviter: 'Kate', code: 'KATE1263' }) }; }
          return { ok: lookup.http !== 500, json: async () => lookup };
        }
        const body = JSON.parse(opts.body);
        posted.push({ url: u, body });
        const r = typeof signup === 'function' ? signup(u, body) : (u.endsWith('/signup/channel') ? { status: 'ok', hook_sent: true } : signup);
        return { ok: r.ok !== false, json: async () => r };
      };
    } });
  const w = dom.window, d = w.document;
  return { w, d, gets, posted, events, $: id => d.getElementById(id),
           shown: () => [...d.querySelectorAll('.inv-screen')].filter(s => !s.hidden).map(s => s.id) };
}

const field = (d, name) => d.querySelector(`#waitlistOverlay [data-f="${name}"]`);
function type(d, name, value, sel = '.fo-in') { const i = field(d, name).querySelector(sel); i.value = value; i.dispatchEvent(new d.defaultView.Event('input', { bubbles: true })); }
function pick(d, name, ...labels) {
  for (const label of labels) { const chip = [...field(d, name).querySelectorAll('.fo-chip')].find(c => c.textContent.trim() === label); assert.ok(chip, `${name}: no chip "${label}"`); chip.click(); }
}
// Every required question, the way a reader answers them, then consent. Nothing typed for the referral code.
function fill(d) {
  type(d, 'name', 'Jake Park'); type(d, 'phone', '5105550142'); pick(d, 'occupation', 'student');
  type(d, 'age', '20'); pick(d, 'gender', 'male');
  const st = field(d, 'stats'); const set = (k, v) => { const i = st.querySelector(`.fo-in[data-k="${k}"]`); i.value = v; i.dispatchEvent(new d.defaultView.Event('input', { bubbles: true })); };
  set('ft', '5'); set('in', '10'); set('lbs', '165');
  pick(d, 'activity', 'some walking'); pick(d, 'obstacle', 'consistency');
  pick(d, 'goals', 'build muscle'); pick(d, 'experience', 'under 6 months'); pick(d, 'routine', 'no, build me one'); pick(d, 'equipment', 'full gym'); pick(d, 'injuries', 'none');
  pick(d, 'days', 'mon', 'wed', 'fri'); pick(d, 'time', 'evenings');
  const sl = field(d, 'sleep'); sl.querySelector('.fo-chips[data-g="wake"] .fo-chip').click(); sl.querySelector('.fo-chips[data-g="sleep"] .fo-chip').click();
  pick(d, 'apps', 'nothing yet'); pick(d, 'cooking', 'dining hall'); pick(d, 'diet', 'no restrictions');
  d.querySelector('#waitlistOverlay .fo-consent').click();
}
async function toForm(p) {
  await until(() => p.$('invTitle').classList.contains('ready'));
  p.$('invAccept').click();
  await until(() => p.shown().includes('invValue'));
  p.$('invContinue').click();
  await until(() => p.$('waitlistOverlay').classList.contains('open'));
}

test('welcome names the inviter by first name, asked from the backend with the code from the link', async () => {
  const p = boot({ url: 'https://cued.fit/invite?ref=kate-1263' });
  await until(() => p.$('invTitle').classList.contains('ready'));
  assert.equal(p.$('invTitle').textContent, 'Kate invited you to Cued');
  assert.deepEqual(p.gets, ['https://web-production-90171c.up.railway.app/invite/KATE1263']);
  assert.deepEqual(p.shown(), ['invWelcome']);
  assert.equal(p.$('invAccept').textContent, 'Accept invite');
  assert.equal(p.d.querySelector('nav, footer, a[href="https://cued.fit/"]'), null, 'no way to the public page');
  assert.ok(!p.$('waitlistOverlay').classList.contains('open'));
});

test('accept → value (three rows) → continue opens the form with the code in and the code question hidden', async () => {
  const p = boot();
  await toForm(p);
  assert.equal(p.d.querySelectorAll('#invValue .inv-rows li').length, 3);
  assert.equal(p.$('invValueTitle').textContent, 'Here’s what Kate got you into');
  assert.equal(p.$('waitlistOverlay').dataset.source, 'invite');
  assert.equal(field(p.d, 'referral').hidden, true);
  assert.equal(p.$('foRef').value, 'KATE1263');
  assert.equal(p.d.querySelector('.co-head-inv').textContent, 'kate’s invite. '.replace('’', "'"));
  assert.ok(p.d.documentElement.classList.contains('inv-form'), 'the screens are out of the way under the card');
});

test('sign-up posts the code and source "invite"; the done screen is the page’s own, with the backend’s link', async () => {
  const p = boot();
  await toForm(p);
  fill(p.d);
  p.$('coSubmit').click();
  await until(() => p.shown().includes('invDone'));
  const body = p.posted[0].body;
  assert.equal(p.posted[0].url, 'https://web-production-90171c.up.railway.app/waitlist');
  assert.equal(body.referral_code, 'KATE1263');
  assert.equal(body.source, 'invite');
  assert.equal(body.name, 'Jake'); assert.equal(body.sms_consent, true);
  assert.equal(p.$('invDoneTitle').textContent, 'You’re in.');
  assert.equal(p.$('invText').textContent, 'Text your coach');
  assert.equal(p.$('invText').getAttribute('href'), LINK);
  assert.equal(p.$('invText').hidden, false);
  assert.equal(p.$('invNoIphone').hidden, false);
  assert.ok(!p.$('waitlistOverlay').classList.contains('open'), 'the card is gone');
  assert.equal(p.d.querySelector('.co-success'), null, 'the card did not draw its own finish');
  assert.ok(!p.d.documentElement.classList.contains('inv-form'));
  assert.ok(!/credit|reward|invites left/i.test(p.$('invDone').textContent), 'an invite is only a way in');
});

test('Enter in the last typed field signs up: the hidden code box is never a stop', async () => {
  const p = boot();
  await toForm(p);
  fill(p.d);
  for (let i = 0; i < 5; i++) p.$('coNext').click();
  assert.ok(p.$('waitlistOverlay').classList.contains('last'));
  type(p.d, 'email', 'jake@gmail.com');
  p.$('foEmail').dispatchEvent(new p.w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  await until(() => p.posted.length === 1);
  assert.equal(p.posted[0].body.email, 'jake@gmail.com');
});

test('"I don’t have an iPhone" sends the first text by SMS and says so', async () => {
  const p = boot();
  await toForm(p); fill(p.d); p.$('coSubmit').click();
  await until(() => p.shown().includes('invDone'));
  p.$('invNoIphone').click();
  await until(() => !p.$('invDoneNote').hidden);
  assert.deepEqual(p.posted[1], { url: 'https://web-production-90171c.up.railway.app/signup/channel', body: { phone: '(510) 555-0142', channel: 'sms' } });
  assert.match(p.$('invDoneNote').textContent, /texted you by SMS/);
  assert.equal(p.$('invText').hidden, true); assert.equal(p.$('invNoIphone').hidden, true);
});

test('no link from the backend: the coach already texted, there is no button', async () => {
  const p = boot({ signup: { status: 'ok', live: true, imessage_link: null, hook_deferred: false, referral: { credited: true, referrer: 'Kate' } } });
  await toForm(p); fill(p.d); p.$('coSubmit').click();
  await until(() => p.shown().includes('invDone'));
  assert.match(p.$('invDoneSub').textContent, /just texted you/);
  assert.equal(p.$('invText').hidden, true); assert.equal(p.$('invNoIphone').hidden, true);
});

test('someone who already has an account is told so and gets the Messages button', async () => {
  const p = boot({ signup: { status: 'exists', live: true, message: 'This number is already signed up.', imessage_link: LINK } });
  await toForm(p); fill(p.d); p.$('coSubmit').click();
  await until(() => p.shown().includes('invDone'));
  assert.equal(p.$('invDoneTitle').textContent, 'You’re already in.');
  assert.equal(p.$('invText').getAttribute('href'), LINK);
  assert.equal(p.$('invNoIphone').hidden, true);
});

test('on a computer the done screen adds a QR code of the same link; on a phone it does not', async () => {
  const phone = boot();
  await toForm(phone); fill(phone.d); phone.$('coSubmit').click();
  await until(() => phone.shown().includes('invDone'));
  assert.equal(phone.d.querySelector('script[src="js/vendor/qrcode.js"]'), null);
  const desk = boot({ desktop: true });
  await toForm(desk); fill(desk.d); desk.$('coSubmit').click();
  await until(() => desk.shown().includes('invDone'));
  assert.ok(desk.d.querySelector('script[src="js/vendor/qrcode.js"]'), 'the QR library is fetched only here');
});

test('an invite that is not active: the normal sign-up, a line saying so, no code sent', async () => {
  const p = boot({ lookup: { status: 'ok', active: false, inviter: null, code: null } });
  await until(() => p.$('invTitle').classList.contains('ready'));
  assert.equal(p.$('invTitle').textContent, 'You can still join Cued');
  assert.match(p.$('invSub').textContent, /isn’t active/);
  p.$('invAccept').click();
  await until(() => p.$('waitlistOverlay').classList.contains('open'));
  assert.deepEqual(p.shown(), ['invWelcome'], 'no value screen');
  assert.equal(p.$('waitlistOverlay').dataset.source, 'invite-inactive');
  assert.equal(field(p.d, 'referral').hidden, false, 'the code question is back');
  assert.equal(p.$('foRef').value, '');
  fill(p.d); p.$('coSubmit').click();
  await until(() => p.posted.length === 1);
  assert.equal(p.posted[0].body.referral_code, null);
});

test('a lookup that fails: the plain welcome, and the code still goes up with the form', async () => {
  const p = boot({ lookup: new Error('offline') });
  await until(() => p.$('invTitle').classList.contains('ready'));
  assert.equal(p.$('invTitle').textContent, 'You’re invited to Cued');
  await toForm(p);
  assert.equal(p.$('invValueTitle').textContent, 'Here’s what you’re getting');
  fill(p.d); p.$('coSubmit').click();
  await until(() => p.posted.length === 1);
  assert.equal(p.posted[0].body.referral_code, 'KATE1263');
  assert.equal(p.d.querySelector('.co-head-inv').textContent, '');
});

test('a slow lookup does not hold the headline, and the name still arrives', async () => {
  const p = boot({ lookup: 1900 });
  await until(() => p.$('invTitle').classList.contains('ready'), { timeout: 1800 });
  assert.equal(p.$('invTitle').textContent, 'You’re invited to Cued');
  await until(() => p.$('invTitle').textContent === 'Kate invited you to Cued', { timeout: 1500 });
});

test('no code, or something that is not a code: the plain welcome, no lookup, the code question shown', async () => {
  for (const url of ['https://cued.fit/invite', 'https://cued.fit/invite?ref=producthunt', 'https://cued.fit/invite?ref=%3Cscript%3E']) {
    const p = boot({ url });
    await until(() => p.$('invTitle').classList.contains('ready'));
    assert.equal(p.$('invTitle').textContent, 'You’re invited to Cued', url);
    assert.deepEqual(p.gets, [], url);
    assert.equal(field(p.d, 'referral').hidden, false, url);
  }
});

test('✕ on the card goes back to the screen they came from, and what they typed is kept', async () => {
  const p = boot();
  await toForm(p);
  type(p.d, 'name', 'Jake Park');
  p.$('waitlistClose').click();
  assert.ok(!p.d.documentElement.classList.contains('inv-form'));
  assert.deepEqual(p.shown(), ['invValue']);
  p.$('invContinue').click();
  assert.equal(p.$('foName').value, 'Jake Park');
});

test('the funnel: welcome → accept → value → the card’s own events with source invite; the code is never in an event', async () => {
  const p = boot();
  await toForm(p); fill(p.d); p.$('coSubmit').click();
  await until(() => p.shown().includes('invDone'));
  p.$('invText').addEventListener('click', e => e.preventDefault());
  p.$('invText').click();
  const names = p.events.map(e => e.name);
  assert.deepEqual(names.slice(0, 4), ['invite-welcome', 'invite-accept', 'invite-value', 'signup-open']);
  assert.deepEqual(p.events[0].data, { state: 'named' });
  assert.deepEqual(p.events[3].data, { source: 'invite' });
  assert.deepEqual(p.events.find(e => e.name === 'signup-submit').data, { result: 'live', source: 'invite' });
  assert.deepEqual(p.events.at(-1), { name: 'signup-imessage', data: { source: 'invite' } });
  const all = JSON.stringify(p.events);
  assert.ok(!/KATE|1263|Kate|Jake|5550142/i.test(all), 'no code, no name, no number in any event');
});
