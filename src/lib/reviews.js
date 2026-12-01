// Scrolling "wall" of Google reviews: two rows drifting in opposite directions.
// Long reviews are clamped on the card; "Read full review" opens them in a dialog.
import '../styles/reviews.css';
import { REVIEWS } from '../data/reviews.js';
import { CONTACT } from '../config.js';
import { esc, icon } from './render.js';

const CLAMP_CHARS = 210;
const SECONDS_PER_CARD = 7;
const AVATAR_HUES = [152, 28, 200, 340, 48, 268, 10, 180];

const G_LOGO = `<svg class="g-logo" viewBox="0 0 48 48" aria-hidden="true">
  <path fill="#ea4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.8-6.8C35.7 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.2C12.4 13.6 17.7 9.5 24 9.5z"/>
  <path fill="#4285f4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.5 5.8c4.4-4 6.8-10 6.8-17.1z"/>
  <path fill="#fbbc05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-7.9-6.1a24 24 0 0 0 0 21.4l7.9-6.1z"/>
  <path fill="#34a853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/>
</svg>`;

/** @param {string} name */
const initials = (name) => name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('');

/** @param {string} name */
const hueFor = (name) => AVATAR_HUES[[...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % AVATAR_HUES.length];

/** @param {string} text */
const paragraphs = (text) => text.split(/\n{2,}/).map((p) => `<p>${esc(p)}</p>`).join('');

/** @param {import('../data/reviews.js').Review} review @param {number} index */
function reviewCard(review, index) {
  const isLong = review.text.length > CLAMP_CHARS;
  return `
  <article class="rv-card">
    <header class="rv-card__head">
      <span class="rv-card__avatar" style="--h:${hueFor(review.name)}" aria-hidden="true">${esc(initials(review.name))}</span>
      <span class="rv-card__who"><strong>${esc(review.name)}</strong><small>${G_LOGO}Google review</small></span>
    </header>
    <span class="stars" role="img" aria-label="Rated 5 out of 5">★★★★★</span>
    <div class="rv-card__text${isLong ? ' is-clamped' : ''}">${paragraphs(review.text)}</div>
    ${isLong ? `<button type="button" class="rv-card__more" data-review="${index}">Read full review ${icon('arrow', 'ic ic--sm')}</button>` : ''}
  </article>`;
}

/** @param {number[]} indexes */
function marqueeRow(indexes, { reverse = false } = {}) {
  const cards = indexes.map((i) => reviewCard(REVIEWS[i], i)).join('');
  return `
  <div class="rv-row${reverse ? ' rv-row--reverse' : ''}" style="--dur:${indexes.length * SECONDS_PER_CARD}s">
    <div class="rv-row__track">
      <div class="rv-row__set">${cards}</div>
      <div class="rv-row__set" aria-hidden="true" inert>${cards}</div>
    </div>
  </div>`;
}

function summary() {
  return `
  <div class="rv-summary">
    ${G_LOGO}
    <div>
      <p class="rv-summary__score"><strong>${esc(CONTACT.rating)}</strong><span class="stars" role="img" aria-label="${esc(CONTACT.rating)} out of 5 stars">★★★★★</span></p>
      <p class="rv-summary__count">Based on ${esc(CONTACT.reviewCount)} Google reviews</p>
    </div>
    <a class="btn btn--sun" href="${esc(CONTACT.googleProfileUrl)}" target="_blank" rel="noopener">View us on Google ${icon('arrow')}</a>
  </div>`;
}

/** @param {HTMLDialogElement} dialog @param {import('../data/reviews.js').Review} review */
function openReview(dialog, review) {
  dialog.querySelector('[data-rv-body]').innerHTML = `
    <header class="rv-card__head">
      <span class="rv-card__avatar" style="--h:${hueFor(review.name)}" aria-hidden="true">${esc(initials(review.name))}</span>
      <span class="rv-card__who"><strong id="rv-dialog-title">${esc(review.name)}</strong><small>${G_LOGO}Google review</small></span>
    </header>
    <span class="stars" role="img" aria-label="Rated 5 out of 5">★★★★★</span>
    <div class="rv-dialog__text">${paragraphs(review.text)}</div>`;
  dialog.showModal();
}

/** Fills [data-review-summary] (rating + Google button) and every [data-review-wall] on the page. */
export function initReviewWall() {
  document.querySelectorAll('[data-review-summary]').forEach((el) => { el.innerHTML = summary(); });
  document.querySelectorAll('[data-review-wall]').forEach((wall) => {
    const all = REVIEWS.map((_, i) => i);
    const half = Math.ceil(all.length / 2);
    wall.innerHTML = `
      <div class="rv-rows">
        ${marqueeRow(all.slice(0, half))}
        ${marqueeRow(all.slice(half), { reverse: true })}
      </div>
      <dialog class="rv-dialog" aria-labelledby="rv-dialog-title">
        <button type="button" class="rv-dialog__close" aria-label="Close review" data-rv-close>${icon('x')}</button>
        <div data-rv-body></div>
      </dialog>`;

    const dialog = wall.querySelector('dialog');
    wall.addEventListener('click', (e) => {
      const more = e.target.closest('[data-review]');
      if (more) openReview(dialog, REVIEWS[Number(more.dataset.review)]);
    });
    dialog.addEventListener('click', (e) => {
      // A click on the backdrop lands on the <dialog> itself.
      if (e.target === dialog || e.target.closest('[data-rv-close]')) dialog.close();
    });
  });
}
