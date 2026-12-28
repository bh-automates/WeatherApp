// ---- icons to pick from for your own jobs and activities, all in the app's thin line style ----
// these 15 are Lucide's (lucide.dev, see LICENSES.txt)
const ICONS = {
  sprout:
    '<path d="M14 9.536V7a4 4 0 0 1 4-4h1.5a.5.5 0 0 1 .5.5V5a4 4 0 0 1-4 4 4 4 0 0 0-4 4c0 2 1 3 1 5a5 5 0 0 1-1 3"/><path d="M4 9a5 5 0 0 1 8 4 5 5 0 0 1-8-4"/><path d="M5 21h14"/>',
  flower:
    '<path d="M12 5a3 3 0 1 1 3 3m-3-3a3 3 0 1 0-3 3m3-3v1M9 8a3 3 0 1 0 3 3M9 8h1m5 0a3 3 0 1 1-3 3m3-3h-1m-2 3v-1"/><circle cx="12" cy="8" r="2"/><path d="M12 10v12"/><path d="M12 22c4.2 0 7-1.667 7-5-4.2 0-7 1.667-7 5"/><path d="M12 22c-4.2 0-7-1.667-7-5 4.2 0 7 1.667 7 5"/>',
  leaf: '<path d="M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20"/><path d="M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  sunrise:
    '<path d="M12 3v6"/><path d="M16 17a4 4 0 0 0-8 0"/><path d="m19.07 9.93-1.41 1.41"/><path d="M2 17h2"/><path d="M20 17h2"/><path d="M22 21H2"/><path d="m4.93 9.93 1.41 1.41"/><path d="m9 6 3-3 3 3"/>',
  flame:
    '<path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"/>',
  baby: '<path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/><path d="M15 12h.01"/><path d="M19.38 6.813A9 9 0 0 1 20.8 10.2a2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/><path d="M9 12h.01"/>',
  house:
    '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  package:
    '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/>',
  gift: '<path d="M12 7v14"/><path d="M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"/><path d="M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5"/><rect x="3" y="7" width="18" height="4" rx="1"/>',
  pin: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z"/>',
  book: '<path d="M12 5v16"/><path d="M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"/>',
  heart:
    '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  // and these are drawn for this app
  dog: '<path d="M5 9l3-4 2 2h4l2-2 3 4-1.500 1v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5v-4ZM10 12h.01M14 12h.01M11 15h2"/>',
  car: '<path d="M4 16v-3.500l2-5.500h12l2 5.500V16M3.500 16h2.200M9.300 16h5.400M18.300 16h2.200M4 12.500h16"/><circle cx="7.500" cy="16.500" r="1.800"/><circle cx="16.500" cy="16.500" r="1.800"/>',
  golf: '<path d="M9 20V4l8 3.500-8 3.500M5 20.500h8"/><circle cx="17.500" cy="19" r="1.500"/>',
  grill:
    '<path d="M4.500 9.500h15a7.500 7.500 0 0 1-15 0ZM8.500 16 6.500 21M15.500 16l2 5M9.500 6.500c0-1.200 1-1.200 1-2.500M13.500 6.500c0-1.200 1-1.200 1-2.500"/>',
  bin: '<path d="M5 7h14M9.500 7V4.500h5V7M6.500 7l1 13.500h9l1-13.500M10.500 11v6M13.500 11v6"/>',
  rake: '<path d="M12 3v11M5.500 20.500V17l6.500-3 6.500 3v3.500M9.800 20.500V15M14.200 20.500V15"/>',
  tree: '<path d="M12 21v-7M9 17.500a4 4 0 0 1-1.700-7.500 4.900 4.900 0 1 1 9.400 0A4 4 0 0 1 15 17.500Z"/>',
  tent: '<path d="M12 5 3.500 19.500h17ZM12 5l-1.300-1.900M12 5l1.300-1.900M12 12l-3.500 7.500M12 12l3.500 7.500"/>',
  fish: '<path d="M3.500 12c3.300-5.500 10-5.500 13.500 0-3.500 5.500-10.200 5.500-13.500 0ZM17 12l3.800-3.500v7ZM7.700 11h.01"/>',
  ball: '<circle cx="12" cy="12" r="8.500"/><path d="M12 8l3.800 2.800-1.400 4.400H9.600l-1.400-4.400ZM12 3.500V8M15.800 10.800l4.300-1.500M14.400 15.200l2.700 3.700M9.600 15.200l-2.700 3.700M8.200 10.800 3.900 9.300"/>',
  kite: '<path d="M14.500 3 20 9l-7 6-5-7.500ZM14.500 3 13 15M8 7.500 20 9M13 15c-1 3-4 1.300-5 3.300s-3 1.700-4.500 2.200"/>',
  shade: '<path d="M12 3.500V5M3.500 13.500a8.500 8.500 0 0 1 17 0ZM12 13.500v5a2 2 0 0 0 4 0"/>',
  pot: '<path d="M7 14.500h10L15.500 21h-7ZM12 14.500V9.500c0-3 2-4.500 5-4.500 0 3-2 4.500-5 4.500M12 12c0-2.300-1.800-3.500-4.500-3.500 0 2.300 1.800 3.500 4.500 3.500"/>',
  window: '<path d="M5 4h14v16H5ZM12 4v16M5 12h14"/>',
  shirt: '<path d="M8.500 4 4 7l2 3.500 1.500-1V20h9V9.500l1.500 1L20 7l-4.500-3a3.500 3.500 0 0 1-7 0Z"/>',
  can: '<path d="M6 10h9v9.500H6ZM15 14.500l4-6M17.200 7.300l3.600 2.400M6 12H4.700a2.200 2.200 0 0 0 0 5H6M8 10V7h5v3"/>',
  ladder: '<path d="M8 3.500v17M16 3.500v17M8 7h8M8 11h8M8 15h8M8 19h8"/>',
  table: '<path d="M5 8h14M3 13.500h18M8.700 8l-3.200 12M15.300 8l3.200 12"/>',
  sled: '<path d="M3.500 17.500H17a3.500 3.500 0 0 0 0-7M5 12.500h11M7 12.500v5M13 12.500v5"/>',
  flake:
    '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.800 4.500 12 6.500l2.200-2M9.800 19.500l2.200-2 2.200 2"/>',
  bird: '<path d="M4 12.500c4 0 4.200-5.500 8.700-5.500 2.800 0 3.800 2 3.800 4.500 0 4-3 6.500-7 6.500H4.500l3-3M16.400 10l3.600 1-3.600 1.500M12.900 10.300h.01M9.500 18v2.500M12.500 17.500v3"/>',
  bolt: '<path d="M13 3 5.500 13.500H12L11 21l7.500-10.500H12Z"/>',
  drop: '<path d="M12 3.500c3.500 4.300 5.500 7.200 5.500 10a5.500 5.500 0 0 1-11 0c0-2.800 2-5.700 5.500-10ZM9.500 14a2.600 2.600 0 0 0 2.300 2.600"/>',
  therm:
    '<path d="M9.500 13.800V5.500a2.500 2.500 0 0 1 5 0v8.300a4.300 4.300 0 1 1-5 0ZM12 9v7.500M17.500 5.500h2.500M17.500 9h2.500"/><circle cx="12" cy="17.300" r="1.200"/>',
  racket:
    '<ellipse cx="14.300" cy="8.700" rx="5" ry="6" transform="rotate(40 14.300 8.700)"/><path d="M10.300 13.500 4 20.500M11 7.500l6.500 5M13.500 4.500l5.500 4.500M17.500 5 11.500 12"/>',
  kayak:
    '<path d="M2.500 14.500c5 3 14 3 19 0-3 5-16 5-19 0ZM9 14.800a3 2 0 0 1 6 0M7 4.500l10 6.500M5.300 5.800l2.900-3M15.700 12.500l2.900-3"/>',
  peak: '<path d="M2.500 19.500 9 7l4 7 2.500-3.500 6 9ZM7 11l2 1.500 2-1.500M9 7V3.500l3 1.200-3 1.200"/>',
  blinds: '<path d="M4 4h16M6 4v14h12V4M6 8h12M6 11.500h12M6 15h12M12 18v3"/>'
};
for (const a of ACTIVITIES) ICONS[a.k] = a.i;
for (const j of HOUSE_JOBS) ICONS[j.k] = j.i;
const ICON_GROUPS = [
  [
    'Outside',
    'walk run hike bike photo stars swim sail surf ski golf ball fish tent kite sled dog bird racket kayak peak sunrise table grill'
  ],
  ['Yard', 'mow can rake tree pot sprout flower leaf water drop flame shade'],
  ['House', 'house car window shirt ladder bin paint tap salt shovel blinds leak package'],
  ['Weather and more', 'sun sunin flake wind bolt therm clock star heart baby gift pin book']
].map(([t, s]) => [t, s.split(' ')]);
const SVG_ATTRS =
  'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const UI_ICONS = {
  re: `<svg ${SVG_ATTRS}><path d="M20 11a8 8 0 0 0-14.6-3.6L4 9M4 4v5h5M4 13a8 8 0 0 0 14.6 3.6L20 15M20 20v-5h-5"/></svg>`,
  sh: `<svg ${SVG_ATTRS}><path d="M12 15V3M8 7l4-4 4 4M5 12v8h14v-8"/></svg>`,
  se: `<svg ${SVG_ATTRS}><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.2"/><circle cx="8" cy="17" r="2.2"/></svg>`,
  x: `<svg ${SVG_ATTRS}><path d="M6 6l12 12M18 6L6 18"/></svg>`,
  pin: `<svg ${SVG_ATTRS} class="pin"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/></svg>`,
  tabs: [
    `<svg ${SVG_ATTRS}><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 3v4.5M21 12h-4.5M12 21v-4.5M3 12h4.5"/></svg>`,
    `<svg ${SVG_ATTRS}><path d="M5 20v-8M12 20V5M19 20v-11"/></svg>`,
    `<svg ${SVG_ATTRS}><path d="M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14M15 5v14"/></svg>`,
    `<svg ${SVG_ATTRS}><circle cx="12" cy="12" r="9"/><path d="M12 12 18 6M12 7.5A4.5 4.5 0 1 0 16.5 12"/><circle cx="12" cy="12" r=".6"/></svg>`,
    `<svg ${SVG_ATTRS}><path d="M15.5 14.5A7 7 0 0 1 9 4.6a7.6 7.6 0 1 0 10 9 7 7 0 0 1-3.5.9ZM18 3v4M16 5h4"/></svg>`,
    `<svg ${SVG_ATTRS}><path d="M4 4.5h16v5H4zM4 13h7v6.5H4zM14.5 13H20v6.5h-5.5z"/></svg>`
  ],
  ed: `<svg ${SVG_ATTRS}><path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19ZM13.5 7l3.5 3.5"/></svg>`,
  up: `<svg ${SVG_ATTRS}><path d="M12 19V5M6 11l6-6 6 6"/></svg>`,
  gr: `<svg ${SVG_ATTRS}><path d="M5 9h14M5 15h14"/></svg>`
};
