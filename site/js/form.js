/* The form: a drum of questions. One lies open; the answered ones and the ones to come wait above and below it as pills. A face
   answers and moves on by itself; where there is something to type, there is a Next button. */
import { QUESTIONS, LIMIT, FORM } from './questions.js';
import { wall } from './wall.js';

const $ = (s, r = document) => r.querySelector(s),
  room = $('#room'),
  deck = $('#deck'),
  cv = $('#wall'),
  LOGO = `<img class="q-logo" src="${document.documentElement.dataset.root}img/wiq-logo-ivory.svg" alt="" width="88" height="30">`;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches,
  fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const use = (id, c = '') => `<svg aria-hidden="true"${c}><use href="#${id}"/></svg>`,
  N = QUESTIONS.length,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const cut = (n) =>
  `<svg viewBox="0 0 48 48" aria-hidden="true">${['lip', 'cut', 'bed'].map((c) => `<g class="${c}"><use href="#f${n}" width="48" height="48"/></g>`).join('')}</svg>`;
const answers = {};
let cur = 0,
  sending = false,
  ahead = 0;

/* ---------- the questions, and after them the thank you */
const esc = (v) => v.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
deck.innerHTML =
  QUESTIONS.map(
    (q, i) => `
  <section class="q is-${q.type}">
    <button type="button" class="q-pill"><span>${esc(q.short)}</span><span class="q-ans"></span></button>
    <div class="q-body">${LOGO}
      ${
        q.type === 'rating'
          ? `
      <fieldset aria-describedby="n${i} h${i}"><legend class="q-title" tabindex="-1">${esc(q.text)}</legend>
        <div class="rates">${[1, 2, 3, 4, 5].map((n) => `<label class="rate"><input type="radio" name="${q.key}" value="${n}" aria-label="${n} out of 5"><span class="face">${cut(n)}</span><span aria-hidden="true">${n}</span></label>`).join('')}</div>
        <span class="sr" id="h${i}">Press Enter to continue.</span>
      </fieldset>`
          : `
      ${
        q.type === 'yesno'
          ? `
      <fieldset aria-describedby="n${i}"><legend class="q-title" tabindex="-1">${esc(q.text)}</legend>
        <div class="yesno">${['Yes', 'No'].map((v) => `<label class="pick"><input type="radio" name="${q.key}-pick" value="${v}"><span>${v}</span></label>`).join('')}</div>
      </fieldset>`
          : `<label class="q-title" for="${q.key}">${esc(q.text)}${q.required ? '' : ' <i>(optional)</i>'}</label>`
      }
      ${
        q.type === 'yesno'
          ? `<div class="more"><div class="more-in"><textarea class="field" id="${q.key}" name="${q.key}" maxlength="${LIMIT.yesno}" aria-label="${esc(q.text)}" aria-describedby="n${i}"></textarea></div></div>`
          : q.type === 'short'
            ? `<input class="field" id="${q.key}" name="${q.key}" type="text" maxlength="${LIMIT.short}" autocomplete="off" enterkeyhint="next" aria-describedby="n${i}">`
            : `<textarea class="field" id="${q.key}" name="${q.key}" maxlength="${LIMIT.paragraph}" aria-describedby="n${i}"></textarea>`
      }`
      }
      ${q.type === 'rating' ? '' : `<p class="q-note" id="n${i}" role="status"></p>`}
      <div class="q-foot">${i ? `<button type="button" class="q-back" aria-label="Back">${use('to')}<span>Back</span></button>` : ''}<span class="q-count">${i + 1} of ${N}</span>
        ${q.type === 'rating' ? `<p class="q-note" id="n${i}" role="status"></p>` : `<button type="button" class="btn"><span>${i === N - 1 ? 'Send feedback' : 'Next'}</span>${use('go')}</button>`}</div>
    </div>
  </section>`,
  ).join('') +
  `
  <section class="q is-thanks"><div class="q-body th-body">${LOGO}<h1 tabindex="-1">Thank you.</h1><p class="th-lead">Your feedback has been received.</p><p class="th-sign"><b>WIQcapital</b> – where intelligence meets capital</p></div></section>`;
const cards = [...deck.querySelectorAll('.q')].map((el, i) => ({
  el,
  q: QUESTIONS[i],
  pill: $('.q-pill', el),
  body: $('.q-body', el),
  ans: $('.q-ans', el),
  note: $('.q-note', el),
  more: $('.more', el),
}));
const sent = () => cur === N;

/* ---------- where each card belongs: the open one in the middle, its neighbours as pills above and below, turned away a little, the next ones
   fainter. The style sheet rolls each card from where it was to where it is told to be: --x --y (its corner), --w --h (its size), --rx --z --o */
let W = 0,
  H = 0,
  glass = null;
const tall = (c, open = c.more && c.el.classList.contains('is-open')) =>
  c.body.offsetHeight + (c.more ? (open ? c.more.firstElementChild.offsetHeight : 0) - c.more.offsetHeight : 0);
function arrange() {
  W = room.clientWidth;
  const small = W <= 560,
    dw = Math.floor(Math.min(600, W - (small ? 28 : 48)) / 2) * 2;
  deck.style.setProperty('--dw', dw + 'px');
  const p = small ? 48 : 54,
    g = small ? 10 : 14,
    hs = tall(cards[cur]),
    high = small ? 14 : 20,
    least = high + p + g;
  const tallest = Math.max(...cards.map((c) => tall(c, true)));
  room.style.minHeight = `max(100dvh, ${least + tallest + g + p + 18}px)`;
  H = room.clientHeight;
  const top = Math.round(Math.max(least, (H - hs) / 2)),
    pw = small ? Math.max(dw * 0.92, Math.min(dw, 288)) : Math.min(dw * 0.72, 400);
  cards.forEach((c, i) => {
    const d = i - cur,
      a = Math.abs(d),
      on = !d,
      w = Math.round((on ? dw : pw * (1 - 0.08 * (a - 1))) / 2) * 2,
      h = on ? hs : p,
      y = on ? top : d < 0 ? top - (g + p) - (a - 1) * (p + 4) : top + hs + g + (a - 1) * (p + 4);
    const o = on ? 1 : sent() || i === N || y < high - 10 || y + h > H - 8 ? 0 : a === 1 ? 1 : a === 2 ? 0.42 : 0;
    const set = {
      '--x': (W - w) / 2 + 'px',
      '--y': y + 'px',
      '--w': w + 'px',
      '--h': h + 'px',
      '--rx': (on ? 0 : -Math.sign(d) * Math.min(a, 3) * 17) + 'deg',
      '--z': -(a ? 18 + (Math.min(a, 3) - 1) * 60 : 0) + 'px',
      '--o': o,
    };
    for (const k in set) c.el.style.setProperty(k, set[k]);
    c.el.classList.toggle('is-on', on);
    c.el.style.zIndex = 10 - Math.min(a, 9);
    c.el.style.pointerEvents = o ? '' : 'none';
    c.body.inert = !on;
    if (c.pill) {
      const live = a === 1 && !sent();
      c.pill.tabIndex = live ? 0 : -1;
      c.pill.setAttribute('aria-hidden', !live);
    }
  });
}

/* ---------- the wall's light: it breathes, and follows the pointer */
const torch = { x: 0, y: 0, tx: 0, ty: 0, s: 0, on: false };
let raf = 0,
  last = 0,
  t0 = 0;
function frame(now) {
  raf = 0;
  if (!glass) return;
  const dt = last ? Math.min(0.5, Math.max(0, now - last) / 1000) : 0.016;
  last = now;
  if (!t0) t0 = now;
  const t = (now - t0) / 1000,
    k = 1 - Math.exp(-dt / 0.13);
  torch.x += (torch.tx - torch.x) * k;
  torch.y += (torch.ty - torch.y) * k;
  torch.s += ((torch.on ? 1 : 0) - torch.s) * (1 - Math.exp(-dt / 0.35));
  glass.draw({
    t: reduce ? 10 : t,
    dt,
    on: reduce ? 1 : 1 - Math.pow(1 - clamp(t / 0.9, 0, 1), 2),
    torch: [torch.x, torch.y, reduce ? 0 : torch.s],
  });
  if (!reduce) raf = requestAnimationFrame(frame);
}
const light = () => {
  if (!raf && glass) raf = requestAnimationFrame(frame);
};
room.addEventListener(
  'pointermove',
  (e) => {
    const b = room.getBoundingClientRect();
    torch.tx = e.clientX - b.left;
    torch.ty = e.clientY - b.top;
    if (!torch.on && torch.s < 0.05) {
      torch.x = torch.tx;
      torch.y = torch.ty;
    }
    torch.on = true;
  },
  { passive: true },
);
document.documentElement.addEventListener('pointerleave', () => {
  torch.on = false;
});
addEventListener(
  'pointerup',
  (e) => {
    if (e.pointerType !== 'mouse') torch.on = false;
  },
  { passive: true },
);

/* ---------- answers */
const pick = (q) => (deck.querySelector(`[name="${q.key}-pick"]:checked`) || {}).value || '';
const read = (i) => {
  const q = QUESTIONS[i];
  if (q.type === 'yesno' && pick(q) !== 'Yes') return pick(q);
  return q.type === 'rating'
    ? Number((deck.querySelector(`[name="${q.key}"]:checked`) || {}).value) || 0
    : deck.elements[q.key].value.trim();
};
const need = {
  rating: 'Choose a rating to continue.',
  short: 'Write a few words to continue.',
  yesno: 'Choose Yes or No to continue.',
};
function keep(i) {
  const c = cards[i],
    v = (answers[c.q.key] = read(i));
  c.ans.innerHTML = !v ? '' : c.q.type === 'rating' ? use('f' + v) + v : v === 'No' && c.more ? 'No' : use('done');
  c.pill.setAttribute('aria-label', c.q.short + (v ? (c.q.type === 'rating' ? `, ${v} out of 5` : ', answered') : ''));
}
function check(i) {
  const c = cards[i],
    ok = !c.q.required || !!read(i);
  c.note.textContent = ok ? '' : c.more && pick(c.q) ? 'Write a few words, or choose No.' : need[c.q.type];
  return ok;
}
function go(k) {
  clearTimeout(ahead);
  if (k === cur || k < 0 || k >= N || sending || sent()) return;
  if (k > cur)
    for (let i = cur; i < k; i++)
      if (!check(i)) {
        if (i !== cur) go(i);
        else focusOn(cur);
        return;
      }
  QUESTIONS.forEach((q, i) => keep(i));
  cards[cur].note.textContent = '';
  cur = k;
  arrange();
  focusOn(k);
}
function focusOn(k) {
  const c = cards[k],
    t =
      c.more && pick(c.q) !== 'Yes'
        ? $('input:checked', c.el) || $('.q-title', c.el)
        : c.q.type === 'rating'
          ? $('input:checked', c.el) || $('.q-title', c.el)
          : fine
            ? $('.field', c.el)
            : null;
  if (t) t.focus({ preventScroll: true });
  else if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
}
const next = () => {
  if (sending || sent()) return;
  if (!check(cur)) {
    focusOn(cur);
    return;
  }
  if (cur < N - 1) go(cur + 1);
  else send();
};
cards.slice(0, N).forEach((c, i) => {
  c.pill.addEventListener('click', () => go(i));
  const back = $('.q-back', c.el),
    btn = $('.btn', c.el);
  if (back) back.addEventListener('click', () => go(i - 1));
  if (btn) {
    btn.addEventListener('click', next);
    $('.field', c.el).addEventListener('input', () => {
      c.note.textContent = '';
    });
  }
  if (c.more) return yesno(c, i);
  if (btn) return;
  /* pressing a face goes on by itself. The arrow keys only look through the faces: Enter goes on */
  const rates = $('.rates', c.el);
  let looking = false;
  rates.addEventListener('keydown', (e) => {
    looking = e.key.startsWith('Arrow');
    if (looking) clearTimeout(ahead);
  });
  rates.addEventListener('pointerdown', () => {
    looking = false;
  });
  rates.addEventListener('change', () => {
    c.note.textContent = '';
    keep(i);
  });
  rates.addEventListener('click', (e) => {
    if (!e.target.matches('input') || i !== cur || looking) return;
    clearTimeout(ahead);
    ahead = setTimeout(() => {
      if (cur === i) go(i + 1);
    }, 520);
  });
});
/* Yes opens the box and puts the cursor in it; No goes straight on, as a face does */
function yesno(c, i) {
  const set = $('.yesno', c.el),
    open = () => {
      c.el.classList.toggle('is-open', pick(c.q) === 'Yes');
      $('.more', c.el).inert = $('.btn', c.el).inert = pick(c.q) !== 'Yes';
      arrange();
    };
  let looking = false;
  open();
  set.addEventListener('keydown', (e) => {
    looking = e.key.startsWith('Arrow');
    if (looking) clearTimeout(ahead);
  });
  set.addEventListener('pointerdown', () => {
    looking = false;
  });
  set.addEventListener('change', () => {
    c.note.textContent = '';
    keep(i);
    open();
  });
  set.addEventListener('click', (e) => {
    if (!e.target.matches('input') || i !== cur || looking) return;
    clearTimeout(ahead);
    if (e.target.value === 'Yes') {
      open();
      $('.field', c.el).focus({ preventScroll: fine });
    } else
      ahead = setTimeout(() => {
        if (cur === i) go(i + 1);
      }, 520);
  });
}
/* Enter: on in a rating and in the short answer; a paragraph keeps it for a new line (with Cmd or Ctrl it goes on) */
deck.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.isComposing) return;
  const t = e.target;
  if (t.matches('input') || (t.matches('textarea') && (e.metaKey || e.ctrlKey))) {
    e.preventDefault();
    next();
  }
});
deck.addEventListener('submit', (e) => e.preventDefault());

/* ---------- sending: the thank you comes once the answers have gone out */
async function send() {
  for (let i = 0; i < N; i++) {
    keep(i);
    if (!check(i)) {
      go(i);
      return;
    }
  }
  const c = cards[N - 1],
    btn = $('.btn', c.el),
    word = btn.firstElementChild;
  sending = true;
  btn.setAttribute('aria-disabled', 'true');
  word.textContent = 'Sending';
  c.note.textContent = '';
  let ok = false;
  try {
    /* straight to the event's Google Form. Google does not let a page read its answer, so a lost connection is
       noticed here, but a form that has been closed is not */
    const body = new URLSearchParams();
    for (const q of QUESTIONS) if (answers[q.key]) body.set(q.key, answers[q.key]);
    await fetch(FORM, { method: 'POST', mode: 'no-cors', body, signal: AbortSignal.timeout(15000) });
    ok = true;
  } catch (e) {
    c.note.textContent = 'Your feedback was not sent. Check your connection and send it again.';
  }
  sending = false;
  btn.removeAttribute('aria-disabled');
  word.textContent = 'Send feedback';
  if (ok) {
    cur = N;
    arrange();
    $('h1', cards[N].el).focus({ preventScroll: true });
    scrollTo({ top: 0 });
  }
}

QUESTIONS.forEach((q, i) => keep(i)); /* a reload may bring answers back */
try {
  glass = wall(cv, document.documentElement.dataset.theme, () => {
    const w = cv.clientWidth,
      m = w > 560 ? Math.max(clamp(w * 0.056, 22, 96), (w - 1440) / 2) : 14;
    return { left: m, right: w - m };
  });
  document.documentElement.classList.add('is-lit');
  cv.addEventListener('webglcontextlost', () => {
    document.documentElement.classList.remove('is-lit');
    glass = null;
  });
} catch (e) {
  console.warn('[wall] a plain ground stands in:', e.message);
}
arrange();
light();
requestAnimationFrame(() => requestAnimationFrame(() => deck.classList.add('is-set')));
new ResizeObserver(() => {
  if (room.clientWidth !== W || room.clientHeight !== H) arrange();
  if (glass) {
    glass.layout();
    light();
  }
}).observe(room);
{
  const o = new ResizeObserver(() => arrange());
  for (const c of cards) if (c.note) o.observe(c.note);
} /* a message that takes a second line makes its card taller */
if (document.fonts) document.fonts.ready.then(arrange);
window.__form = {
  go,
  get glass() {
    return glass;
  },
};
