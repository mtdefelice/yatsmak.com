import { drawTemplates, wordForms } from './generator.js';

const next = document.querySelector('#next');
const word = document.querySelector('#word');
const ignore = document.querySelector('#ignore');
const url = new URL(window.location.href);
const input = url.searchParams.get('word')?.trim() || 'Slogan';
word.value = input;
ignore.checked = url.searchParams.get('ignore') === 'on';
document.querySelector('#generator').hidden = false;

function render(template) {
  const forms = wordForms(input, ignore.checked);
  const parts = template.split(/(%[spv])/g).map((part, index) => {
    if (index % 2 === 0) return part;
    const strong = document.createElement('strong');
    let text = forms[part];
    if (part === '%v' && index === 1 && template.startsWith('%v') && !ignore.checked) {
      text = text[0].toUpperCase() + text.slice(1);
    }
    strong.textContent = text;
    return strong;
  });
  next.replaceChildren(...parts);
}

async function start() {
  let templates;
  try {
    const response = await fetch('./list');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    templates = (await response.text()).split(/\r?\n/).filter(line => /%[spv]/.test(line));
    if (!templates.length) throw new Error('No usable slogan templates');
  } catch (error) {
    console.error('Could not load slogan list:', error);
    next.textContent = 'Slogans could not be loaded. Reload the page to try again.';
    document.querySelector('#hint').hidden = true;
    return;
  }

  const deck = drawTemplates(templates);
  let current;
  function advance() {
    current = deck.next().value;
    render(current);
  }
  advance();
  next.disabled = false;
  next.addEventListener('click', advance);
  ignore.addEventListener('change', () => {
    if (ignore.checked) url.searchParams.set('ignore', 'on');
    else url.searchParams.delete('ignore');
    history.replaceState(null, '', url);
    render(current);
  });
}

start();
