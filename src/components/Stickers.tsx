// Ato stickers: die-cut, black, white and solar, the kind you'd slap on a toolbox,
// a helmet or a steering wheel. Plain inline SVG so they use the page's own fonts.

const INK = '#171717';
const SOLAR = '#e4f222';
const SANS = "'Geist Variable', Geist, ui-sans-serif, system-ui, sans-serif";
const MONO = "'Geist Mono Variable', 'Geist Mono', ui-monospace, monospace";

/** A wrench lying along x, centred on 0,0, about 126 long, with real cut-out jaws. */
const wrench = (ink: string, id: string, outline = false) => `
  <defs><mask id="${id}" maskUnits="userSpaceOnUse" x="-80" y="-30" width="160" height="60">
    <rect x="-80" y="-30" width="160" height="60" fill="#fff"/>
    <rect x="-68" y="-6.5" width="24" height="13" rx="2" fill="#000" transform="rotate(-18 -46 0)"/>
    <circle cx="46" cy="0" r="6.5" fill="#000"/>
  </mask></defs>
  ${outline ? `<g fill="#fff" stroke="#fff" stroke-width="10" stroke-linejoin="round"><rect x="-40" y="-7" width="80" height="14" rx="7"/><circle cx="-46" cy="0" r="17"/><circle cx="46" cy="0" r="15"/></g>` : ''}
  <g mask="url(#${id})" fill="${ink}">
    <rect x="-40" y="-7" width="80" height="14" rx="7"/>
    <circle cx="-46" cy="0" r="17"/>
    <circle cx="46" cy="0" r="15"/>
  </g>`;

/** A flat screwdriver lying along x, centred on 0,0. */
const driver = (ink: string) => `
  <g>
    <rect x="-56" y="-10" width="44" height="20" rx="10" fill="${ink}"/>
    <rect x="-46" y="-10" width="3" height="20" fill="${SOLAR}" opacity="0.9"/>
    <rect x="-36" y="-10" width="3" height="20" fill="${SOLAR}" opacity="0.9"/>
    <rect x="-14" y="-3.5" width="56" height="7" rx="2" fill="${ink}"/>
    <path d="M42 -3.5 L54 -1.5 L54 1.5 L42 3.5 Z" fill="${ink}"/>
  </g>`;

const logoMark = (cx: number, cy: number, r: number, fill: string, stroke: string) => `
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>
  <path d="M${cx - r * 0.42} ${cy + r * 0.32} L${cx} ${cy - r * 0.45} L${cx + r * 0.42} ${cy + r * 0.32}" stroke="${stroke}" stroke-width="${r * 0.19}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

type Def = { w: number; h: number; svg: (id: string) => string; label: string };

export const STICKERS = {
  // Round solar badge: crossed wrench and screwdriver.
  fix: {
    w: 200, h: 200, label: 'Fix it yourself',
    svg: (id) => `
      <circle cx="100" cy="100" r="96" fill="#fff"/>
      <circle cx="100" cy="100" r="88" fill="${SOLAR}"/>
      <circle cx="100" cy="100" r="58" fill="none" stroke="${INK}" stroke-width="1.6" stroke-dasharray="1.6 5" stroke-linecap="round"/>
      <defs>
        <path id="${id}t" d="M 30 100 A 70 70 0 0 1 170 100"/>
        <path id="${id}b" d="M 22 100 A 78 78 0 0 0 178 100"/>
      </defs>
      <text font-family="${SANS}" font-weight="800" font-size="20" letter-spacing="2.4" fill="${INK}"><textPath href="#${id}t" startOffset="50%" text-anchor="middle">FIX IT YOURSELF</textPath></text>
      <text font-family="${MONO}" font-weight="600" font-size="11.5" letter-spacing="3.5" fill="${INK}"><textPath href="#${id}b" startOffset="50%" text-anchor="middle">· ATO GARAGE · EST. 2026 ·</textPath></text>
      <g transform="translate(100 102) rotate(-45) scale(0.62)">${wrench(INK, `${id}w`)}</g>
      <g transform="translate(100 102) rotate(45) scale(0.62)">${driver(INK)}</g>`,
  },
  // Black club card with the Ato mark.
  club: {
    w: 250, h: 122, label: 'Ato garage club',
    svg: () => `
      <rect x="3" y="3" width="244" height="116" rx="26" fill="#fff"/>
      <rect x="11" y="11" width="228" height="100" rx="19" fill="${INK}"/>
      ${logoMark(58, 61, 25, '#fff', INK)}
      <text x="96" y="66" font-family="${SANS}" font-weight="800" font-size="38" letter-spacing="-1.2" fill="#fff">ato</text>
      <text x="97" y="89" font-family="${MONO}" font-weight="600" font-size="11.5" letter-spacing="2.6" fill="${SOLAR}">GARAGE CLUB</text>
      <path d="M212 30 l3.2 7.2 7.8 .8 -5.9 5.2 1.8 7.7 -6.9 -4 -6.9 4 1.8 -7.7 -5.9 -5.2 7.8 -.8z" fill="${SOLAR}"/>`,
  },
  // White pill.
  built: {
    w: 270, h: 84, label: 'Built, not bought',
    svg: () => `
      <rect x="3" y="3" width="264" height="78" rx="39" fill="#fff"/>
      <rect x="10" y="10" width="250" height="64" rx="32" fill="#fff" stroke="${INK}" stroke-width="3"/>
      <text x="135" y="50" text-anchor="middle" font-family="${SANS}" font-weight="800" font-size="23" letter-spacing="-0.4" fill="${INK}">BUILT, NOT BOUGHT.</text>
      <path d="M60 63 Q 135 72 210 63" stroke="${SOLAR}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  },
  // Solar hex nut: the one socket everyone loses.
  tenmm: {
    w: 200, h: 190, label: 'Where is my 10mm',
    svg: () => `
      <path d="M100 4 L188 50 L188 140 L100 186 L12 140 L12 50 Z" fill="#fff" stroke="#fff" stroke-width="8" stroke-linejoin="round"/>
      <path d="M100 13 L180 55 L180 135 L100 177 L20 135 L20 55 Z" fill="${SOLAR}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <text x="100" y="70" text-anchor="middle" font-family="${MONO}" font-weight="600" font-size="11" letter-spacing="2.4" fill="${INK}">WHERE'S MY</text>
      <text x="100" y="110" text-anchor="middle" font-family="${SANS}" font-weight="800" font-size="38" letter-spacing="-1.4" fill="${INK}">10mm</text>
      <text x="100" y="132" text-anchor="middle" font-family="${MONO}" font-weight="600" font-size="11" letter-spacing="2.4" fill="${INK}">SOCKET?</text>`,
  },
  // Black tag: beaten, then fixed.
  beaten: {
    w: 270, h: 100, label: 'Beaten, then fixed',
    svg: () => `
      <rect x="3" y="3" width="264" height="94" rx="16" fill="#fff"/>
      <rect x="10" y="10" width="250" height="80" rx="11" fill="${INK}"/>
      <text x="30" y="61" font-family="${SANS}" font-weight="800" font-size="29" letter-spacing="-0.6" fill="#fff">BEATEN</text>
      <path d="M148 50 H174 M166 42 L175 50 L166 58" stroke="${SOLAR}" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="183" y="30" width="62" height="40" rx="8" fill="${SOLAR}"/>
      <text x="214" y="58" text-anchor="middle" font-family="${SANS}" font-weight="800" font-size="20" fill="${INK}">FIXED</text>`,
  },
  // A ticket with notched sides: the brand line.
  handy: {
    w: 236, h: 132, label: 'Handy is the new cool',
    svg: () => `
      <path d="M14 4 H222 a10 10 0 0 0 10 10 V52 a14 14 0 0 0 0 28 V118 a10 10 0 0 0 -10 10 H14 a10 10 0 0 0 -10 -10 V80 a14 14 0 0 0 0 -28 V14 a10 10 0 0 0 10 -10 Z" fill="#fff"/>
      <path d="M20 11 H216 a9 9 0 0 0 9 9 V54 a12 12 0 0 0 0 24 V112 a9 9 0 0 0 -9 9 H20 a9 9 0 0 0 -9 -9 V78 a12 12 0 0 0 0 -24 V20 a9 9 0 0 0 9 -9 Z" fill="${SOLAR}"/>
      <line x1="42" y1="24" x2="42" y2="108" stroke="${INK}" stroke-width="1.6" stroke-dasharray="1.6 5" stroke-linecap="round"/>
      <text x="55" y="57" font-family="${SANS}" font-weight="800" font-size="22" letter-spacing="-0.5" fill="${INK}">HANDY IS</text>
      <text x="55" y="84" font-family="${SANS}" font-weight="800" font-size="22" letter-spacing="-0.5" fill="${INK}">THE NEW COOL</text>
      <text x="56" y="105" font-family="${MONO}" font-weight="600" font-size="8.4" letter-spacing="1.5" fill="${INK}">ATO · CARS WORTH FIXING</text>`,
  },
  // A die-cut wrench with the name on the handle.
  wrench: {
    w: 280, h: 96, label: 'Ato wrench',
    svg: (id) => `
      <g transform="translate(140 48) scale(1.72)">${wrench(INK, `${id}w`, true)}</g>
      <text x="140" y="55" text-anchor="middle" font-family="${MONO}" font-weight="700" font-size="17" letter-spacing="4" fill="${SOLAR}">ATO</text>`,
  },
  // ASCII on black: a tiny car and a blinking cursor.
  ascii: {
    w: 196, h: 150, label: 'ato terminal',
    svg: () => `
      <rect x="3" y="3" width="190" height="144" rx="22" fill="#fff"/>
      <rect x="10" y="10" width="176" height="130" rx="16" fill="${INK}"/>
      <g font-family="${MONO}" font-weight="600" font-size="14" fill="#fff">
        <text x="27" y="44">&#160;&#160;&#160;&#160;______</text>
        <text x="27" y="63">&#160;__/_|&#160;&#160;|_\\___</text>
        <text x="27" y="82">|&#160;&#160;_&#160;&#160;&#160;&#160;&#160;&#160;_&#160;&#160;&#160;)</text>
        <text x="27" y="101">'-(_)----(_)--'</text>
      </g>
      <text x="30" y="128" font-family="${MONO}" font-weight="600" font-size="13" fill="${SOLAR}">&gt; ato fix --all</text>
      <rect x="150" y="117" width="8" height="14" fill="${SOLAR}"><animate attributeName="opacity" values="1;1;0;0" dur="1.2s" repeatCount="indefinite"/></rect>`,
  },
} satisfies Record<string, Def>;

export type StickerName = keyof typeof STICKERS;
let uid = 0;

/** One sticker. `size` is its width in px; it keeps its own shape. */
export function Sticker({ name, size = 120, rot = 0, className = '', style }: { name: StickerName; size?: number; rot?: number; className?: string; style?: React.CSSProperties }) {
  const d: Def = STICKERS[name];
  const id = `stk${++uid}`;
  return (
    <span
      className={`sticker ${className}`}
      style={{ width: size, height: (size * d.h) / d.w, ['--rot' as string]: `${rot}deg`, ...style }}
      role="img"
      aria-label={`Sticker: ${d.label}`}
      dangerouslySetInnerHTML={{ __html: `<svg viewBox="0 0 ${d.w} ${d.h}" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">${d.svg(id)}</svg>` }}
    />
  );
}

/** A sticker as an image URL, for places that need a picture (the 3D car's doors). */
export function stickerUrl(name: StickerName) {
  const d: Def = STICKERS[name];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${d.w} ${d.h}" width="${d.w * 2}" height="${d.h * 2}">${d.svg('u')}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
