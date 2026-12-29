// The brand book's icons (48 x 48, one colour: currentColor), written into the page so they take the colour of the text.
const E = (d) => `<path fill="currentColor" fill-rule="evenodd" d="${d}"/>`;
const L = (d, w = 4) => `<path fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
const TAG = 'M24 5A19 19 0 0 1 43 24V40a3 3 0 0 1 -3 3H24A19 19 0 0 1 24 5Z';

const ICONS = {
  home: E(`${TAG}M13 24a11 11 0 1 1 22 0a11 11 0 1 1 -22 0Z`),
  cup: `<rect x="9" y="20" width="30" height="4.4" rx="2.2" fill="currentColor"/>${L('M13.5 24L16.6 42H31.4L34.5 24')}${E('M23.02 20.29Q22.04 20.09 22.25 19.11L24.86 6.71Q25.07 5.73 25.99 5.34L28.82 4.13Q29.56 3.81 29.39 4.59L26.16 19.93Q25.96 20.91 24.98 20.71Z')}`,
  straws: E('M12.17 42.5Q10.34 41.99 10.84 40.16L19.42 8.95Q19.93 7.12 21.72 6.48L27.23 4.52Q28.66 4.01 28.26 5.47L18.17 42.18Q17.66 44.01 15.83 43.5Z') + E('M24.19 42.42Q22.38 41.83 22.97 40.02L31.16 14.7Q31.75 12.89 33.56 12.33L39.16 10.62Q40.62 10.17 40.15 11.62L30.2 42.36Q29.62 44.17 27.81 43.58Z'),
  phone: `${L('M13 12.5Q12 25 17.8 30.2Q23 36 35.5 35', 6.4)}<g transform="rotate(-8 14 11)"><rect x="8" y="5" width="12" height="13" rx="4" fill="currentColor"/></g><g transform="rotate(98 36 34)"><rect x="30" y="27.4" width="12" height="13" rx="4" fill="currentColor"/></g>`,
  place: `<g transform="translate(24 20.5) rotate(45) scale(.86) translate(-24 -24)">${E(`${TAG}M15.6 24a8.4 8.4 0 1 1 16.8 0a8.4 8.4 0 1 1 -16.8 0Z`)}</g>`,
  clock: E('M4 24a20 20 0 1 1 40 0a20 20 0 1 1 -40 0ZM8 24a16 16 0 1 0 32 0a16 16 0 1 0 -32 0Z') + E('M23 26Q22 26 22 25L22 15.8Q22 14.8 22.82 14.23L25.34 12.46Q26 12 26 12.8L26 25Q26 26 25 26Z') + E('M23.46 23.51Q23.92 22.63 24.81 23.09L30.55 26.07Q31.44 26.53 31.57 27.53L31.97 30.58Q32.08 31.37 31.37 31.01L22.96 26.64Q22.08 26.17 22.54 25.29Z'),
  chat: `<g transform="translate(48 0) scale(-1 1)">${E(`${TAG}M24 9.4A14.6 14.6 0 0 0 24 38.6H38.6V24A14.6 14.6 0 0 0 24 9.4Z`)}</g><circle cx="16.4" cy="24" r="2.7" fill="currentColor"/><circle cx="24" cy="24" r="2.7" fill="currentColor"/><circle cx="31.6" cy="24" r="2.7" fill="currentColor"/>`,
  ride: E('M3 34a8.5 8.5 0 1 1 17 0a8.5 8.5 0 1 1 -17 0ZM7 34a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z') + E('M29 34a8.5 8.5 0 1 1 17 0a8.5 8.5 0 1 1 -17 0ZM33 34a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z') + L('M20.5 34H26L32.6 13H27.5') + E('M36.05 28.31Q35.1 28.63 34.79 27.68L30.69 15.23Q30.38 14.29 30.98 13.48L32.82 11.02Q33.3 10.37 33.55 11.13L38.59 26.42Q38.9 27.37 37.95 27.69Z'),
  seat: `<rect x="4" y="25" width="40" height="4.4" rx="2.2" fill="currentColor"/>${L('M24 29V42')}<rect x="14" y="40.4" width="20" height="4" rx="2" fill="currentColor"/>${L('M17.5 12H30.5L28.6 23H19.4Z')}`,
  rings: '<circle cx="17" cy="24" r="11" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="31" cy="24" r="11" fill="none" stroke="currentColor" stroke-width="4"/>',
  again: L('M39.26 24.31A15.5 15.5 0 1 1 26.69 11.74', 5) + E('M26.4 4.9Q26.4 3 28 4L38.4 10.9Q40 12 38.4 13.1L28 20Q26.4 21 26.4 19.1Z'),
  star: E('M24 4.6Q25.7 4.6 26.5 6.2L31 15.6L41.3 17Q43 17.2 43.5 18.8T42.8 21.7L35.3 28.9L37.1 39.2Q37.4 40.9 36 41.9T33.1 42.1L24 37.2L14.9 42.1Q13.4 42.9 12 41.9T10.9 39.2L12.7 28.9L5.2 21.7Q4 20.5 4.5 18.8T6.7 17L17 15.6L21.5 6.2Q22.3 4.6 24 4.6Z'),
};

export const icon = (name, cls = 'bt') => `<svg class="${cls}" viewBox="0 0 48 48" width="24" height="24" aria-hidden="true" focusable="false">${ICONS[name]}</svg>`;
