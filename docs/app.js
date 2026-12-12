import { drawTemplates, wordForms } from './generator.js';

const DEFAULT_WORD = 'Taco';
const THEME_COLORS = {
  navy: '#1B2432',
  cotton: '#F7F6F2',
};

const stage = document.querySelector('.stage');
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

let onKeyNav;
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !form.hidden) {
    event.preventDefault();
    editWord.focus();
    setPanelOpen(false);
    return;
  }
  if (!ready || !form.hidden || !onKeyNav) return;
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    onKeyNav(1);
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault();
    onKeyNav(-1);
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

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let deck = drawTemplates([...templates]);
  let history = [];
  let index = -1;

  function resetDragStyle() {
    stage.classList.remove('is-dragging');
    sloganLive.style.transform = '';
    sloganLive.style.opacity = '';
  }

  function dismissHint() {
    hint.classList.add('is-dismissed');
  }

  function animateEnter(direction) {
    if (reducedMotion.matches) {
      resetDragStyle();
      return;
    }
    stage.classList.add('is-dragging');
    sloganLive.style.transform = `translateX(${direction * 28}px)`;
    sloganLive.style.opacity = '0';
    void sloganLive.offsetWidth;
    stage.classList.remove('is-dragging');
    sloganLive.style.transform = '';
    sloganLive.style.opacity = '';
  }

  function goNext({ animated = false } = {}) {
    sloganLive.setAttribute('aria-live', 'polite');
    if (index < history.length - 1) {
      index += 1;
    } else {
      history.push(deck.next().value);
      index = history.length - 1;
    }
    render(history[index]);
    if (animated) {
      dismissHint();
      animateEnter(1);
    }
  }

  function goPrev({ animated = false } = {}) {
    if (index <= 0) return false;
    sloganLive.setAttribute('aria-live', 'polite');
    index -= 1;
    render(history[index]);
    if (animated) {
      dismissHint();
      animateEnter(-1);
    }
    return true;
  }

  onKeyNav = (dir) => {
    if (dir > 0) goNext({ animated: true });
    else goPrev({ animated: true });
  };

  ready = true;
  goNext();
  next.disabled = false;
  shuffle.disabled = false;
  applyBtn.disabled = false;
  editWord.disabled = false;

  const EDGE_GUARD_PX = 24;
  const TAP_MAX_MOVE = 10;
  const SWIPE_MIN_PX = 40;
  const SWIPE_MIN_VELOCITY = 0.35;
  const PREV_ZONE_RATIO = 0.28;

  let gesture = null;
  let suppressClickUntil = 0;

  stage.addEventListener('pointerdown', (event) => {
    if (!ready || event.button !== 0 || !event.isPrimary) return;
    if (gesture) resetDragStyle();
    if (event.pointerType === 'touch') {
      if (event.clientX < EDGE_GUARD_PX || event.clientX > window.innerWidth - EDGE_GUARD_PX) {
        gesture = null;
        return;
      }
    }
    gesture = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startTime: performance.now(),
      dx: 0,
      locked: null,
    };
  });

  stage.addEventListener('pointermove', (event) => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const dx = event.clientX - gesture.startX;
    const dy = event.clientY - gesture.startY;
    gesture.dx = dx;

    if (!gesture.locked) {
      if (Math.hypot(dx, dy) < TAP_MAX_MOVE) return;
      gesture.locked = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      if (gesture.locked === 'x') {
        stage.classList.add('is-dragging');
        try {
          stage.setPointerCapture(event.pointerId);
        } catch {
          // Ignore capture failures on synthetic pointers.
        }
      }
    }

    if (gesture.locked !== 'x' || reducedMotion.matches) return;

    const resisting = dx > 0 && index <= 0;
    const displayDx = resisting ? Math.min(36, dx * 0.22) : dx;
    const opacity = resisting ? 1 : Math.max(0.35, 1 - Math.abs(displayDx) / 260);
    sloganLive.style.transform = `translateX(${displayDx}px)`;
    sloganLive.style.opacity = String(opacity);
  });

  function finishGesture(event, cancelled) {
    if (!gesture || event.pointerId !== gesture.id) return;
    const { startX, startTime, dx, locked } = gesture;
    gesture = null;

    if (cancelled) {
      resetDragStyle();
      return;
    }

    suppressClickUntil = performance.now() + 400;

    if (locked === 'y') {
      resetDragStyle();
      return;
    }

    if (!form.hidden) setPanelOpen(false);

    if (locked === 'x') {
      const elapsed = Math.max(1, performance.now() - startTime);
      const velocity = dx / elapsed;
      if (dx <= -SWIPE_MIN_PX || velocity <= -SWIPE_MIN_VELOCITY) {
        goNext({ animated: true });
      } else if ((dx >= SWIPE_MIN_PX || velocity >= SWIPE_MIN_VELOCITY) && index > 0) {
        goPrev({ animated: true });
      } else {
        resetDragStyle();
      }
      return;
    }

    // Tap (movement stayed within TAP_MAX_MOVE).
    const rect = stage.getBoundingClientRect();
    const ratio = (startX - rect.left) / rect.width;
    if (index > 0 && ratio < PREV_ZONE_RATIO) {
      goPrev({ animated: true });
    } else {
      goNext({ animated: true });
    }
  }

  window.addEventListener('pointerup', (event) => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const outsideUncaptured = gesture.locked !== 'x' && !stage.contains(event.target);
    finishGesture(event, outsideUncaptured);
  });
  window.addEventListener('pointercancel', (event) => finishGesture(event, true));
  stage.addEventListener('lostpointercapture', (event) => finishGesture(event, true));

  next.addEventListener('click', (event) => {
    if (event.detail !== 0 && performance.now() < suppressClickUntil) {
      suppressClickUntil = 0;
      return;
    }
    if (!form.hidden) setPanelOpen(false);
    goNext({ animated: true });
  });

  shuffle.addEventListener('click', () => {
    if (!form.hidden) setPanelOpen(false);
    goNext({ animated: true });
  });

  word.addEventListener('input', () => {
    sloganLive.setAttribute('aria-live', 'off');
    currentInput = word.value.trim() || DEFAULT_WORD;
    wordChipLabel.textContent = currentInput;
    scheduleUrlSync();
    render(history[index]);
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
    history = [];
    index = -1;
    goNext();
    shuffle.focus();
    setPanelOpen(false);
  };

  ignore.addEventListener('change', () => {
    sloganLive.setAttribute('aria-live', 'polite');
    document.body.dataset.exact = String(ignore.checked);
    syncUrl();
    render(history[index]);
  });
}

start();
