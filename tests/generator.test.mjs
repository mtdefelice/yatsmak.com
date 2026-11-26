import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { drawTemplates, wordForms } from '../docs/generator.js';

test('the corpus contains unique usable templates, with no unknown placeholder letters', async () => {
  const text = await readFile(new URL('../docs/list', import.meta.url), 'utf8');
  const lines = text.trimEnd().split(/\r?\n/);
  assert.equal(new Set(lines).size, lines.length);
  for (const line of lines) {
    assert.match(line, /%[spv]/);
    assert.doesNotMatch(line, /%(?![spv])[A-Za-z]/);
  }
});

test('every cycle uses every template, including across a reshuffle', t => {
  t.mock.method(Math, 'random', () => 0);
  const expected = ['A', 'B', 'C'];
  const deck = drawTemplates([...expected]);
  let previous;
  for (let cycle = 0; cycle < 3; cycle++) {
    const draws = expected.map(() => deck.next().value);
    assert.notEqual(draws[0], previous);
    assert.deepEqual([...draws].sort(), expected);
    previous = draws.at(-1);
  }
  const single = drawTemplates(['only']);
  assert.deepEqual([single.next().value, single.next().value], ['only', 'only']);
});

test('English heuristics apply to whole nouns and the last word of a phrase', () => {
  for (const [input, plural] of Object.entries({
    box: 'Boxes', human: 'Humans', woman: 'Women', 'field mouse': 'Field Mice',
    toothbrush: 'Toothbrushes', deer: 'Deer', berry: 'Berries', key: 'Keys',
  })) assert.equal(wordForms(input, false)['%p'], plural);
  assert.deepEqual(wordForms('ice cream', false), {
    '%s': 'Ice Cream', '%p': 'Ice Creams', '%v': 'an Ice Cream',
  });
});

test('exact wording bypasses every transformation, including brand capitalization', () => {
  const brand = 'iPhone & Co.';
  assert.deepEqual(wordForms(brand, true), { '%s': brand, '%p': brand, '%v': brand });
});
