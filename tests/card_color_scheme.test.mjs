// The card tells the backend whether the phone is in light or dark (2026-12-29), so the card pictures the coach sends
// can be drawn to match (backend card_theme.py). It rides on every request as X-Color-Scheme; nothing on the page
// changes and nothing waits on it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../card.html', import.meta.url), 'utf8');

test('the request headers carry the phone\'s light or dark, read from prefers-color-scheme', () => {
  assert.match(page, /const SCHEME = \(window\.matchMedia && matchMedia\('\(prefers-color-scheme: dark\)'\)\.matches\) \? 'dark' : 'light';/);
  assert.match(page, /const H = \{[^}]*'X-Color-Scheme': SCHEME \};/);
});

test('the scheme is worked out the way the page itself picks its colours', () => {
  assert.match(page, /@media \(prefers-color-scheme:dark\)\{/);
});
