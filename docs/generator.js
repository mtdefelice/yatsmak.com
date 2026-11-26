const irregular = new Map(Object.entries({
  child: 'children', die: 'dice', dormouse: 'dormice', foot: 'feet', goose: 'geese',
  louse: 'lice', man: 'men', mouse: 'mice', ox: 'oxen', person: 'people', tooth: 'teeth',
  woman: 'women',
}));
const unchanged = new Set('bison buffalo deer fish moose pike sheep salmon trout swine plankton squid'.split(' '));

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function pluralize(word) {
  return word.replace(/\S+$/u, (last) => {
    const lower = last.toLowerCase();
    if (unchanged.has(lower) || lower.endsWith('ies')) return last;
    if (irregular.has(lower)) return capitalize(irregular.get(lower));
    if (/[^aeiou]y$/i.test(last)) return last.slice(0, -1) + 'ies';
    return last + (/(?:s|x|z|sh|ch)$/i.test(last) ? 'es' : 's');
  });
}

export function wordForms(input, ignore) {
  if (ignore) return { '%s': input, '%p': input, '%v': input };
  const word = input.replace(/\S+/gu, capitalize);
  return { '%s': word, '%p': pluralize(word), '%v': (/^[aeiou]/i.test(word) ? 'an ' : 'a ') + word };
}

// Draw from the undrawn prefix, moving each choice into the consumed suffix.
export function* drawTemplates(templates) {
  let remaining = templates.length;
  while (templates.length) {
    let first = 0;
    if (remaining === 0) {
      remaining = templates.length;
      // Slot zero holds the last draw. Exclude it at the cycle boundary if possible.
      if (remaining > 1) first = 1;
    }
    const i = first + Math.floor(Math.random() * (remaining - first));
    const chosen = templates[i];
    templates[i] = templates[--remaining];
    templates[remaining] = chosen;
    yield chosen;
  }
}
