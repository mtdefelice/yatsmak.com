import { drawTemplates, wordForms } from './generator.js';

const DEFAULT_WORD = 'Taco';
const THEME_COLORS = {
  navy: '#1B2432',
  cotton: '#F7F6F2',
};

const next = document.querySelector('#next');
const shuffle = document.querySelector('#shuffle');
const editWord = document.querySelector('#edit-word');
const wordChipLabel = document.querySelector('#word-chip-label');
const applyBtn = document.querySelector('#apply');
const form = document.querySelector('#word-form');
const word = document.querySelector('#word');
const ignore = document.querySelector('#ignore');
const hint = document.querySelector('#hint');
const sloganLive = document.querySelector('.slogan-live');
const themeMeta = document.querySelector('meta[name="theme-color"]');
const swatches = document.querySelectorAll('.swatch');

const url = new URL(window.location.href);
let currentInput = url.searchParams.get('word')?.trim() || DEFAULT_WORD;
word.value = currentInput;
wordChipLabel.textContent = currentInput;
ignore.checked = url.searchParams.get('ignore') === 'on';
document.body.dataset.exact = String(ignore.checked);
document.querySelector('#generator').hidden = false;

function setPanelOpen(open, { focus = false } = {}) {
  word.value = currentInput;
  if (!open) {
    sloganLive.setAttribute('aria-live', 'polite');
    syncUrl();
  }
  form.hidden = !open;
  editWord.setAttribute('aria-expanded', String(open));
  if (open && focus) {
    word.focus();
    word.select();
  }
}

editWord.addEventListener('click', () => {
  const opening = form.hidden;
  setPanelOpen(opening, { focus: opening });
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !form.hidden) {
    event.preventDefault();
    editWord.focus();
    setPanelOpen(false);
  }
});

function applySwatch(name) {
  const chosen = THEME_COLORS[name] ? name : 'navy';
  document.body.dataset.swatch = chosen;
  if (themeMeta) themeMeta.content = THEME_COLORS[chosen];
  swatches.forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.swatch === chosen));
  });
  try {
    localStorage.setItem('yatsmak-swatch', chosen);
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

try {
  const saved = localStorage.getItem('yatsmak-swatch');
  if (saved && THEME_COLORS[saved]) applySwatch(saved);
} catch {
  // Ignore storage errors.
}

swatches.forEach((btn) => {
  btn.addEventListener('click', () => applySwatch(btn.dataset.swatch));
});

let urlSyncTimer;
function syncUrl() {
  clearTimeout(urlSyncTimer);
  if (currentInput && currentInput !== DEFAULT_WORD) {
    url.searchParams.set('word', currentInput);
  } else {
    url.searchParams.delete('word');
  }
  if (ignore.checked) url.searchParams.set('ignore', 'on');
  else url.searchParams.delete('ignore');
  try {
    history.replaceState(null, '', url);
  } catch {
    // Ignore History API rate-limit or sandbox errors.
  }
}

function scheduleUrlSync() {
  clearTimeout(urlSyncTimer);
  urlSyncTimer = setTimeout(syncUrl, 250);
}

let ready = false;
let onSubmitReady;
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (ready && onSubmitReady) onSubmitReady();
});

function render(template) {
  const forms = wordForms(currentInput, ignore.checked);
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
    hint.hidden = true;
    console.error('Could not load slogan list:', error);
    next.textContent = 'Slogans could not be loaded. Reload the page to try again.';
    return;
  }

  let deck = drawTemplates([...templates]);
  let current;

  function advance() {
    sloganLive.setAttribute('aria-live', 'polite');
    current = deck.next().value;
    render(current);
  }

  ready = true;
  advance();
  next.disabled = false;
  shuffle.disabled = false;
  applyBtn.disabled = false;
  editWord.disabled = false;

  next.addEventListener('click', () => {
    if (!form.hidden) setPanelOpen(false);
    advance();
  });

  shuffle.addEventListener('click', () => {
    if (!form.hidden) setPanelOpen(false);
    advance();
  });

  word.addEventListener('input', () => {
    sloganLive.setAttribute('aria-live', 'off');
    currentInput = word.value.trim() || DEFAULT_WORD;
    wordChipLabel.textContent = currentInput;
    scheduleUrlSync();
    render(current);
  });

  word.addEventListener('blur', () => {
    sloganLive.setAttribute('aria-live', 'polite');
    syncUrl();
  });

  onSubmitReady = () => {
    currentInput = word.value.trim() || DEFAULT_WORD;
    word.value = currentInput;
    wordChipLabel.textContent = currentInput;
    syncUrl();
    deck = drawTemplates([...templates]);
    advance();
    shuffle.focus();
    setPanelOpen(false);
  };

  ignore.addEventListener('change', () => {
    sloganLive.setAttribute('aria-live', 'polite');
    document.body.dataset.exact = String(ignore.checked);
    syncUrl();
    render(current);
  });
}

start();
