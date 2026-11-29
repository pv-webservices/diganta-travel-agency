/**
 * Themed dropdowns. Every <select> gets a button + option list styled like the
 * site; the native <select> stays in the form (visually hidden) and keeps the
 * value, so FormData and the WhatsApp forms work unchanged.
 *
 * The list is fixed-positioned on <body> so containers with overflow: hidden
 * (the footer enquiry band, the hero) never clip it.
 */

let uid = 0;
let openInstance = null;

const isPlaceholder = (select) => select.selectedIndex >= 0 && select.options[select.selectedIndex].value === '' && select.options[select.selectedIndex].hasAttribute('value');

/** Text of the <label> wrapping the select, without the options' text. @param {HTMLSelectElement} select */
function labelText(select) {
  const label = select.closest('label');
  if (!label) return '';
  const copy = /** @type {HTMLElement} */ (label.cloneNode(true));
  copy.querySelectorAll('select').forEach((el) => el.remove());
  return copy.textContent.replace(/\s+/g, ' ').trim();
}

/** @param {HTMLSelectElement} select */
function enhance(select) {
  if (select.dataset.themed) return;
  select.dataset.themed = 'true';
  const id = `tsel-${++uid}`;

  const wrap = document.createElement('span');
  wrap.className = 'tsel';
  select.before(wrap);

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'tsel__btn';
  button.setAttribute('aria-haspopup', 'listbox');
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', `${id}-list`);
  const label = select.getAttribute('aria-label') || labelText(select);
  if (label) button.setAttribute('aria-label', label);
  button.innerHTML = '<span class="tsel__value"></span><svg class="tsel__chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const valueEl = button.querySelector('.tsel__value');

  // Button first: a click on the surrounding <label> then opens the dropdown.
  wrap.append(button, select);
  select.classList.add('tsel__native');
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');

  const list = document.createElement('ul');
  list.className = 'tsel__list';
  list.id = `${id}-list`;
  list.setAttribute('role', 'listbox');
  list.tabIndex = -1;
  if (label) list.setAttribute('aria-label', label);
  list.hidden = true;
  document.body.append(list);

  let active = -1;

  const sync = () => {
    const opt = select.options[select.selectedIndex];
    valueEl.textContent = opt ? opt.textContent : '';
    button.classList.toggle('is-placeholder', isPlaceholder(select));
  };

  const render = () => {
    list.replaceChildren(...[...select.options].map((opt, i) => {
      const li = document.createElement('li');
      li.id = `${id}-opt-${i}`;
      li.className = 'tsel__opt';
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(i === select.selectedIndex));
      li.textContent = opt.textContent;
      li.dataset.index = String(i);
      return li;
    }));
  };

  const setActive = (i) => {
    const items = list.children;
    if (!items.length) return;
    active = Math.max(0, Math.min(items.length - 1, i));
    [...items].forEach((li, n) => li.classList.toggle('is-active', n === active));
    list.setAttribute('aria-activedescendant', items[active].id);
    items[active].scrollIntoView({ block: 'nearest' });
  };

  const place = () => {
    const r = button.getBoundingClientRect();
    const width = Math.max(r.width, 200);
    const below = window.innerHeight - r.bottom - 12;
    const above = r.top - 12;
    const openUp = below < 220 && above > below;
    list.style.width = `${width}px`;
    list.style.left = `${Math.min(Math.max(8, r.left), window.innerWidth - width - 8)}px`;
    list.style.maxHeight = `${Math.min(300, openUp ? above : below)}px`;
    list.style.top = openUp ? '' : `${r.bottom + 6}px`;
    list.style.bottom = openUp ? `${window.innerHeight - r.top + 6}px` : '';
    list.classList.toggle('is-up', openUp);
  };

  const close = (refocus = true) => {
    if (list.hidden) return;
    list.hidden = true;
    wrap.classList.remove('is-open');
    button.setAttribute('aria-expanded', 'false');
    window.removeEventListener('scroll', place, true);
    window.removeEventListener('resize', onResize);
    openInstance = null;
    if (refocus) button.focus({ preventScroll: true });
  };
  const onResize = () => close(false);

  const open = () => {
    if (openInstance && openInstance !== api) openInstance.close(false);
    render();
    list.hidden = false;
    wrap.classList.add('is-open');
    button.setAttribute('aria-expanded', 'true');
    place();
    setActive(Math.max(0, select.selectedIndex));
    list.focus({ preventScroll: true });
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', onResize);
    openInstance = api;
  };

  const choose = (i) => {
    if (i !== select.selectedIndex) {
      select.selectedIndex = i;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
    sync();
    close();
  };

  const api = { close, contains: (node) => wrap.contains(node) || list.contains(node) };

  button.addEventListener('click', (e) => {
    e.preventDefault();
    if (list.hidden) open(); else close();
  });
  button.addEventListener('keydown', (e) => {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); open(); }
  });

  list.addEventListener('mousedown', (e) => e.preventDefault()); // keep focus on the list
  list.addEventListener('click', (e) => {
    const li = e.target.closest('.tsel__opt');
    if (li) choose(Number(li.dataset.index));
  });
  list.addEventListener('mousemove', (e) => {
    const li = e.target.closest('.tsel__opt');
    if (li && Number(li.dataset.index) !== active) setActive(Number(li.dataset.index));
  });
  list.addEventListener('keydown', (e) => {
    const last = list.children.length - 1;
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); setActive(active + 1); break;
      case 'ArrowUp': e.preventDefault(); setActive(active - 1); break;
      case 'Home': e.preventDefault(); setActive(0); break;
      case 'End': e.preventDefault(); setActive(last); break;
      case 'Enter': case ' ': e.preventDefault(); choose(active); break;
      case 'Escape': e.preventDefault(); close(); break;
      case 'Tab': close(false); break;
      default: {
        if (e.key.length !== 1) return;
        const key = e.key.toLowerCase();
        const items = [...list.children];
        const next = items.findIndex((li, n) => n > active && li.textContent.trim().toLowerCase().startsWith(key));
        const first = items.findIndex((li) => li.textContent.trim().toLowerCase().startsWith(key));
        const target = next >= 0 ? next : first;
        if (target >= 0) setActive(target);
      }
    }
  });
  list.addEventListener('focusout', (e) => {
    if (!api.contains(e.relatedTarget)) close(false);
  });

  select.addEventListener('change', sync);
  select.form?.addEventListener('reset', () => queueMicrotask(sync));
  sync();
}

/** Replaces the look of every <select> under `root` with the themed dropdown. */
export function initThemedSelects(root = document) {
  root.querySelectorAll('select:not([data-themed]):not([multiple])').forEach(enhance);
}

document.addEventListener('pointerdown', (e) => {
  if (openInstance && !openInstance.contains(e.target)) openInstance.close(false);
});
