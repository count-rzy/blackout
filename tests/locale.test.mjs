import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { messages, t, signText, language, switchLanguage } from '../src/locale.js';

test('fresh Russian, saved English, invalid value fallback, unknown key', async () => {
  assert.equal(language, 'ru');
  const stored = new Map();
  globalThis.localStorage = { getItem: key => stored.get(key), setItem: (key, val) => stored.set(key, val) };
  switchLanguage('en');
  assert.equal((await import('../src/locale.js?reload')).language, 'en');
  switchLanguage('es');
  assert.equal(language, 'ru');
  assert.equal(t('missing'), 'missing');
  assert.equal(stored.get('relay.language'), 'ru');
  delete globalThis.localStorage;
});

test('localized strings, HTML, literal keys and puzzle clues', () => {
  for (const [key, pair] of Object.entries(messages)) {
    assert.equal(pair.length, 2);
    assert.ok(pair.every(s => s.trim()), key);
    if (key !== '87.6') assert.match(pair[1], /[а-яё]/i, key);
    assert.doesNotMatch(pair[1].replace('WebGL', ''), /[a-z]{3,}/i, key);
  }
  const code = readdirSync('src').map(name => readFileSync('src/' + name, 'utf8')).join('\n') +
    readFileSync('index.html', 'utf8');
  for (const m of code.matchAll(/(?:\bt\('|data-text=")([^'"]+)['"]/g)) assert.ok(messages[m[1]], m[1]);
  for (const m of code.matchAll(/\bsign\('([^']+)'/g)) assert.doesNotMatch(signText(m[1]), /[A-Z]{2}/);
  for (const [key, en, ru] of [['log', '02:10', '02:10'], ['chart','TWO','ДВАЖДЫ'],
    ['wire','earth','Заземление'], ['final','87.6','87.6']]) {
    assert.ok(messages[key][0].includes(en) && messages[key][1].includes(ru));
  }
});
