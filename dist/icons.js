const shapes = {
  play: '<path d="m7 4 13 8-13 8Z" fill="currentColor" stroke-linejoin="round"/>',
  resume: '<path d="M4 9a8.3 8.3 0 1 1-.2 5M4 4v5h5"/><path d="m10 8 5 4-5 4Z" fill="currentColor" stroke="none"/>',
  book: '<path d="M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zM12 6v14"/>',
  volume: '<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l5 6m0-6-5 6"/>',
  expand: '<path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/>',
  shrink: '<path d="M3 9h6V3m6 0v6h6m-12 12v-6H3m12 6v-6h6"/>',
  map: '<path d="m2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3zM8 3v15m8-12v15"/>',
  flag: '<path d="M5 21V3m0 1c6-5 9 4 15 0v10c-6 4-9-5-15 0"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  left: '<path d="m15 5-7 7 7 7"/>', right: '<path d="m9 5 7 7-7 7"/>',
  up: '<path d="m5 13 7-7 7 7m-7-6v13"/>',
  pause: '<rect x="5" y="4" width="4" height="16" rx="1" fill="currentColor"/><rect x="15" y="4" width="4" height="16" rx="1" fill="currentColor"/>',
  wing: '<path d="m2 16 19-12-4 12-7 3 2-6zM12 13l9-9"/>',
  dash: '<path d="m13 3-7 11h7l-2 7 10-13h-8zM2 7h5m-6 11h5"/>',
  fire: '<path d="m7 16 2 2m-6 3 3-3m3-5 5-8 5-2-1 6-7 7zM6 12l-3 1m11 5-1 3m5-7 2 1"/>',
  star: '<path d="m12 2 3.1 6.3L22 9.4l-5 4.9 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5-4.9 6.9-1.1z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  keyboard: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M5 9h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1m-10 4h8"/>',
  saved: '<path d="m12 2 8 3v7c0 4-4 7-8 10-4-3-8-6-8-10V5zM8 12l3 3 5-6"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m16 7-3 7-6 3 3-7z"/>',
  trophy: '<path d="M7 3h10v5c0 5-2 7-5 7s-5-2-5-7zM7 5H3v3c0 3 2 4 5 4m9-7h4v3c0 3-2 4-5 4m-4 3v5m-4 1h8"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  home: '<path d="m2 11 10-8 10 8M5 10v11h14V10m-9 11v-7h4v7"/>',
  note: '<path d="M9 17V5l12-2v12M9 8l12-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="18" cy="16" rx="3" ry="2"/>',
  sliders: '<path d="M3 7h8m4 0h6M3 17h3m4 0h11"/><circle cx="13" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  touch: '<path d="M7 12V6a2 2 0 0 1 4 0v5-1a2 2 0 0 1 3 0 2 2 0 0 1 3 1 2 2 0 0 1 3 2v2c0 5-3 7-7 7-3 0-5-2-7-4l-3-4c-1-2 1-4 3-2l2 1"/>',
  key: '<circle cx="8" cy="9" r="5"/><path d="m12 13 8 8m-3-3 3-3m-6 0 3-3"/>',
  restart: '<path d="M4 9a8 8 0 1 1 0 6M4 3v6h6"/>',
  shield: '<path d="m12 2 8 3v7c0 5-5 8-8 10-3-2-8-5-8-10V5z"/>',
  spark: '<path d="m12 2 2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3z"/>'
};
export function icon(name, className = '') {
  return '<svg class="ico ' + className + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (shapes[name] || '') + '</svg>';
}
export function fillIcons(root = document) {
  for (const el of root.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon);
}
