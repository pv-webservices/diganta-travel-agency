import '../main.js';
import '../styles/home.css';

import { PACKAGES } from '../data/packages.js';
import { findDestination } from '../data/destinations.js';
import { FERRY_ROUTES } from '../data/ferries.js';
import { packageCard, destinationTile, routeCard, esc, icon } from '../lib/render.js';
import { findGuestPhoto, guestPhotoSrc } from '../data/guest-media.js';
import { initReviewWall } from '../lib/reviews.js';

const ISLAND_MOSAIC = ['havelock', 'neil', 'sri-vijaya-puram', 'baratang', 'diglipur'];
const TEASER_ROUTES = ['svp-havelock', 'havelock-neil', 'neil-svp'];

const islandGrid = document.querySelector('[data-island-grid]');
if (islandGrid) {
  islandGrid.innerHTML = ISLAND_MOSAIC
    .map(findDestination)
    .filter(Boolean)
    .map((d, i) => destinationTile(d, { large: i === 0, delay: i * 0.06 }))
    .join('');
}

const featured = document.querySelector('[data-featured-packages]');
if (featured) {
  featured.innerHTML = PACKAGES.filter((p) => p.featured)
    .map((p, i) => packageCard(p, { delay: i * 0.08 }))
    .join('');
}

const teaser = document.querySelector('[data-route-teaser]');
if (teaser) {
  teaser.innerHTML = FERRY_ROUTES.filter((r) => TEASER_ROUTES.includes(r.id))
    .map((r) => routeCard(r, { compact: true }))
    .join('');
}

// Happy-customers collage: traveller photos + clips. `size` places the tile in the dense grid.
/** @type {ReadonlyArray<{ photo?: string, video?: string, caption?: string, size?: 'wide' | 'tall' | 'big' }>} */
const HAPPY_TILES = [
  { video: '/media/video/web/seawalk-3', caption: 'Sea-walk smiles at North Bay', size: 'big' },
  { photo: 'g-077', size: 'wide' },
  { photo: 'g-018', size: 'tall' },
  { photo: 'g-100' },
  { video: '/media/video/guests/cellular-jail-group', caption: 'Group tour at Cellular Jail', size: 'wide' },
  { photo: 'g-097' },
  { photo: 'g-054', size: 'tall' },
  { photo: 'g-046' },
  { video: '/media/video/guests/boarding', caption: 'Boarding the cruise', size: 'wide' },
  { photo: 'g-081' },
  { photo: 'g-007', size: 'wide' },
  { photo: 'g-030' },
  { photo: 'g-042' },
  { photo: 'g-089' },
];

function happyTile(tile, i) {
  const cls = `happy__tile${tile.size === 'big' ? ' happy__tile--wide happy__tile--tall' : tile.size ? ` happy__tile--${tile.size}` : ''}`;
  const delay = `style="--d:${(i % 6) * 0.05}s"`;
  if (tile.video) {
    return `<figure class="${cls} happy__tile--video" data-reveal ${delay}>
      <video muted loop playsinline preload="none" poster="${esc(tile.video)}.webp" data-lazy-video aria-label="${esc(tile.caption)}"><source src="${esc(tile.video)}.mp4" type="video/mp4" /></video>
      <span class="happy__badge">${icon('play')}Traveller video</span>
      <figcaption>${esc(tile.caption)}</figcaption>
    </figure>`;
  }
  const p = findGuestPhoto(tile.photo);
  if (!p) return '';
  return `<figure class="${cls}" data-reveal ${delay}>
    <img src="${guestPhotoSrc(p.id, true)}" alt="${esc(p.caption)} — Diganta Travels guests" loading="lazy" width="${p.w}" height="${p.h}" />
    <figcaption>${esc(p.caption)}</figcaption>
  </figure>`;
}

const happyGrid = document.querySelector('[data-happy-grid]');
if (happyGrid) happyGrid.innerHTML = HAPPY_TILES.map(happyTile).join('');

initReviewWall();
