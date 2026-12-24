// The home page: every car live on Ato. Make, model and price lead each card.
// Filter on the left (a sheet on phones), grid or list, and a slider for card size.

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { Bookmark, Box, Columns2, Grid2x2, Image as ImageIcon, List, Search, SlidersHorizontal, Square, X } from 'lucide-react';
import { LOTS, MAKES } from '../data/lots';
import { estimate, lotName, photoUrl, type Damage, type Lot, type Runs, type TitleKind } from '../data/types';
import { standingOf, toggleWatch, useAuction, useLive, useNow, useWatch, type State } from '../lib/auction';
import { launch } from '../lib/flight';
import { useHover, usePhone, useWide } from '../lib/hooks';
import { usd } from '../lib/money';
import { NO_FILTERS, filterCount, setFilters, setPrefs, toggle, usePrefs, type Filters, type Sort, type Tab } from '../lib/prefs';
import { onLink } from '../lib/router';
import { sfx } from '../lib/sound';
import { EASE, Rolling, glide, softSpring, spring, timeLeft, urgency } from '../components/Bits';
import { Sticker } from '../components/Stickers';
import { openLegal } from '../lib/sheets';
import { withAccount } from '../lib/account';

const SIZES = [168, 236, 320, 440];
const LIVE_MS = 15 * 60_000;
const SOON_MS = 3 * 3_600_000;

const left = (s: State, l: Lot) => s.lots[l.slug].endAt - s.now;
const isOpen = (s: State, l: Lot) => s.lots[l.slug].phase === 'live';

function matches(l: Lot, f: Filters, q: string, s: State) {
  if (q) {
    const hay = `${l.year} ${l.make} ${l.model} ${l.number} ${l.city} ${l.body}`.toLowerCase();
    if (!q.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return false;
  }
  if (f.makes.length && !f.makes.includes(l.make)) return false;
  if (f.damage.length && !f.damage.includes(l.damage) && !(l.damage2 && f.damage.includes(l.damage2))) return false;
  if (f.runs.length && !f.runs.includes(l.runs)) return false;
  if (f.title.length && !f.title.includes(l.title)) return false;
  if (f.maxPrice && s.lots[l.slug].current > f.maxPrice) return false;
  if (f.maxMiles && l.odometer > f.maxMiles) return false;
  if (f.yearMin && l.year < f.yearMin) return false;
  if (f.keys && !l.keys) return false;
  if (f.has3d && !l.has3d) return false;
  return true;
}

function inTab(l: Lot, tab: Tab, s: State) {
  if (tab === 'live') return isOpen(s, l) && left(s, l) < LIVE_MS;
  if (tab === 'soon') return isOpen(s, l) && left(s, l) < SOON_MS;
  if (tab === 'watching') return s.watch.includes(l.slug);
  return true;
}

const SORTS: { id: Sort; label: string }[] = [
  { id: 'ending', label: 'Ends first' },
  { id: 'newest', label: 'Newly listed' },
  { id: 'price', label: 'Lowest bid' },
  { id: 'repair', label: 'Cheapest to fix' },
  { id: 'watched', label: 'Most watched' },
];

function sorted(list: Lot[], sort: Sort, s: State) {
  const by: Record<Sort, (l: Lot) => number> = {
    ending: (l) => (isOpen(s, l) ? s.lots[l.slug].endAt : Number.MAX_SAFE_INTEGER),
    newest: (l) => l.listed,
    price: (l) => s.lots[l.slug].current,
    repair: (l) => estimate(l).total,
    watched: (l) => -s.lots[l.slug].watching,
  };
  return [...list].sort((a, b) => by[sort](a) - by[sort](b));
}

/* ---------- one car ---------- */

const CarCard = memo(function CarCard({ lot, view, watched }: { lot: Lot; view: 'grid' | 'list'; watched: boolean }) {
  const l = useLive(lot.slug);
  const now = useNow();
  const hover = useHover();
  const [shown, setShown] = useState(0);
  const media = useRef<HTMLDivElement>(null);
  const photos = lot.photos.slice(0, 5);
  const ms = l.endAt - now;
  const open = l.phase === 'live';
  const standing = standingOf(l);
  const u = urgency(ms);
  const est = estimate(lot);
  const href = `/lot/${lot.slug}`;

  const scrub = (e: React.PointerEvent) => {
    if (!hover || photos.length < 2 || !media.current) return;
    const r = media.current.getBoundingClientRect();
    setShown(Math.min(photos.length - 1, Math.floor(((e.clientX - r.left) / r.width) * photos.length)));
  };
  const go = (e: React.MouseEvent) => onLink(e, href, () => {
    sfx.tap();
    const img = media.current?.querySelector('img.on') as HTMLImageElement | null;
    const r = (img ?? media.current)!.getBoundingClientRect();
    launch({ slug: lot.slug, src: photoUrl(photos[shown], 'm'), rect: { left: r.left, top: r.top, width: r.width, height: r.height } });
  });

  return (
    <motion.article layout="position" transition={glide} className={`car car-${view} ${open ? '' : 'is-closed'}`}>
      <a href={href} className="car-link" onClick={go} aria-label={`${lotName(lot)}, current bid ${usd(l.current)}`} />
      <div className="car-media" ref={media} onPointerMove={scrub} onPointerLeave={() => setShown(0)}>
        {photos.map((p, i) => (
          <img key={p.id} className={i === shown ? 'on' : ''} src={photoUrl(p, view === 'list' ? 's' : 'm')} srcSet={`${photoUrl(p, 's')} 240w, ${photoUrl(p, 'm')} 640w`} sizes={view === 'list' ? '240px' : '(max-width: 760px) 100vw, 440px'} alt="" loading={i === 0 ? 'eager' : 'lazy'} draggable={false} />
        ))}
        <span className={`car-time t-${open ? u : 'closed'}`}>
          {open && ms < LIVE_MS && <i aria-hidden />}
          {open ? timeLeft(ms) : l.phase === 'won' ? 'Won' : 'Sold'}
        </span>
        <button type="button" className={`car-watch ${watched ? 'on' : ''}`} onClick={(e) => { e.preventDefault(); sfx.tap(); withAccount('watch', lot.slug, () => toggleWatch(lot.slug)); }} aria-pressed={watched} aria-label={watched ? 'Stop watching' : 'Watch this car'}>
          <Bookmark size={15} />
        </button>
        <span className="car-badges">
          {lot.has3d && <span className="badge-3d"><Box size={12} aria-hidden /> 3D</span>}
          <AnimatePresence>
            {standing !== 'none' && open && (
              <motion.span key={standing} className={`badge-standing s-${standing}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={spring}>
                {standing === 'winning' ? 'You’re winning' : 'Outbid'}
              </motion.span>
            )}
          </AnimatePresence>
        </span>
        {hover && photos.length > 1 && (
          <span className="car-dots" aria-hidden>{photos.map((p, i) => <i key={p.id} className={i === shown ? 'on' : ''} />)}</span>
        )}
      </div>

      <div className="car-body">
        <div className="car-head">
          <h3 className="car-name"><span className="car-year">{lot.year}</span> {lot.make} {lot.model}</h3>
          <span className="car-price">
            <Rolling value={l.current} />
            <small>{open ? `${l.bids.length} bids` : l.phase === 'won' ? 'You won' : 'Sold'}</small>
          </span>
        </div>
        <p className="car-facts">
          <span className="f-damage">{lot.damage}</span>
          <span>{lot.runs}</span>
          <span>{Math.round(lot.odometer / 1000)}k mi</span>
          {view === 'list' && <span>{lot.title}</span>}
        </p>
        {view === 'list' ? (
          <dl className="car-more">
            <div><dt>Repair estimate</dt><dd>{usd(est.total)}</dd></div>
            <div><dt>Value fixed</dt><dd>{usd(lot.retail)}</dd></div>
            <div><dt>Yard</dt><dd>{lot.city}, {lot.state}</dd></div>
          </dl>
        ) : (
          <p className="car-where">{lot.city}, {lot.state} · Fix about {usd(est.total)}</p>
        )}
      </div>
    </motion.article>
  );
});

/* ---------- filters ---------- */

const DAMAGES: Damage[] = ['Front end', 'Side', 'Rollover', 'Roof', 'Paint'];
const RUNS: Runs[] = ['Runs and drives', 'Starts', 'Won’t start'];
const TITLES: TitleKind[] = ['Salvage', 'Clean'];

function ChipGroup<T extends string | number | null>({ label, options, on, onPick }: { label: string; options: { v: T; l: string }[]; on: (v: T) => boolean; onPick: (v: T) => void }) {
  return (
    <fieldset className="fgroup">
      <legend>{label}</legend>
      <div className="chips">
        {options.map((o) => <button key={String(o.v)} type="button" className={`chip ${on(o.v) ? 'on' : ''}`} onClick={() => { sfx.tap(); onPick(o.v); }} aria-pressed={on(o.v)}>{o.l}</button>)}
      </div>
    </fieldset>
  );
}

function FilterPanel({ f }: { f: Filters }) {
  const s = useAuction();
  const count = (pred: (l: Lot) => boolean) => LOTS.filter(pred).length;
  return (
    <div className="filter-panel">
      <fieldset className="fgroup">
        <legend>Make</legend>
        <ul className="checks">
          {MAKES.map((m) => (
            <li key={m}>
              <label>
                <input type="checkbox" checked={f.makes.includes(m)} onChange={() => { sfx.tap(); setFilters({ makes: toggle(f.makes, m) }); }} />
                <span className="check" aria-hidden />
                <span>{m}</span>
                <small>{count((l) => l.make === m)}</small>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
      <ChipGroup label="Damage" options={DAMAGES.map((d) => ({ v: d, l: d }))} on={(v) => f.damage.includes(v)} onPick={(v) => setFilters({ damage: toggle(f.damage, v) })} />
      <ChipGroup label="Condition" options={RUNS.map((d) => ({ v: d, l: d }))} on={(v) => f.runs.includes(v)} onPick={(v) => setFilters({ runs: toggle(f.runs, v) })} />
      <ChipGroup label="Title" options={TITLES.map((d) => ({ v: d, l: d }))} on={(v) => f.title.includes(v)} onPick={(v) => setFilters({ title: toggle(f.title, v) })} />
      <ChipGroup label="Current bid" options={[{ v: null, l: 'Any' }, { v: 1000, l: 'Under $1k' }, { v: 2500, l: 'Under $2.5k' }, { v: 5000, l: 'Under $5k' }, { v: 10000, l: 'Under $10k' }]} on={(v) => f.maxPrice === v} onPick={(v) => setFilters({ maxPrice: v })} />
      <ChipGroup label="Year" options={[{ v: null, l: 'Any' }, { v: 2000, l: '2000+' }, { v: 2005, l: '2005+' }, { v: 2010, l: '2010+' }]} on={(v) => f.yearMin === v} onPick={(v) => setFilters({ yearMin: v })} />
      <ChipGroup label="Miles" options={[{ v: null, l: 'Any' }, { v: 50000, l: 'Under 50k' }, { v: 100000, l: 'Under 100k' }, { v: 150000, l: 'Under 150k' }]} on={(v) => f.maxMiles === v} onPick={(v) => setFilters({ maxMiles: v })} />
      <fieldset className="fgroup">
        <legend>More</legend>
        <label className="switch"><input type="checkbox" checked={f.keys} onChange={() => setFilters({ keys: !f.keys })} /><span className="track" aria-hidden><i /></span>Has keys</label>
        <label className="switch"><input type="checkbox" checked={f.has3d} onChange={() => setFilters({ has3d: !f.has3d })} /><span className="track" aria-hidden><i /></span>3D model</label>
      </fieldset>
      <span className="sr-only">{Object.keys(s.lots).length} cars in total</span>
    </div>
  );
}

function ActiveChips({ f, q }: { f: Filters; q: string }) {
  const chips: { k: string; l: string; off: () => void }[] = [
    ...(q ? [{ k: 'q', l: `“${q}”`, off: () => setPrefs({ q: '' }) }] : []),
    ...f.makes.map((m) => ({ k: `m${m}`, l: m, off: () => setFilters({ makes: f.makes.filter((x) => x !== m) }) })),
    ...f.damage.map((m) => ({ k: `d${m}`, l: m, off: () => setFilters({ damage: f.damage.filter((x) => x !== m) }) })),
    ...f.runs.map((m) => ({ k: `r${m}`, l: m, off: () => setFilters({ runs: f.runs.filter((x) => x !== m) }) })),
    ...f.title.map((m) => ({ k: `t${m}`, l: `${m} title`, off: () => setFilters({ title: f.title.filter((x) => x !== m) }) })),
    ...(f.maxPrice ? [{ k: 'p', l: `Under ${usd(f.maxPrice)}`, off: () => setFilters({ maxPrice: null }) }] : []),
    ...(f.yearMin ? [{ k: 'y', l: `${f.yearMin}+`, off: () => setFilters({ yearMin: null }) }] : []),
    ...(f.maxMiles ? [{ k: 'mi', l: `Under ${f.maxMiles / 1000}k mi`, off: () => setFilters({ maxMiles: null }) }] : []),
    ...(f.keys ? [{ k: 'k', l: 'Has keys', off: () => setFilters({ keys: false }) }] : []),
    ...(f.has3d ? [{ k: '3', l: '3D model', off: () => setFilters({ has3d: false }) }] : []),
  ];
  if (!chips.length) return null;
  return (
    <div className="active-chips">
      <AnimatePresence initial={false}>
        {chips.map((c) => (
          <motion.button layout key={c.k} type="button" className="chip on chip-x" onClick={() => { sfx.tap(); c.off(); }} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={spring}>
            {c.l} <X size={13} aria-hidden />
          </motion.button>
        ))}
      </AnimatePresence>
      <button type="button" className="link-btn" onClick={() => { sfx.tap(); setPrefs({ q: '', f: NO_FILTERS }); }}>Clear all</button>
    </div>
  );
}

/* ---------- the page ---------- */

export function ListPage() {
  const s = useAuction();
  const watch = useWatch();
  const p = usePrefs();
  const wide = useWide();
  const phone = usePhone();
  const [sheet, setSheet] = useState(false);

  const base = useMemo(() => LOTS.filter((l) => matches(l, p.f, p.q, s)), [p.f, p.q, s]);
  const tabCount = (t: Tab) => base.filter((l) => inTab(l, t, s)).length;
  const shown = sorted(base.filter((l) => inTab(l, p.tab, s)), p.sort, s);
  const liveNow = LOTS.filter((l) => isOpen(s, l) && left(s, l) < LIVE_MS).length;
  const nf = filterCount(p.f);
  const min = phone ? (p.size >= 2 ? 300 : 150) : SIZES[p.size - 1];

  useEffect(() => {
    if (!sheet) return;
    document.documentElement.classList.add('lock');
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setSheet(false); };
    window.addEventListener('keydown', k);
    return () => { document.documentElement.classList.remove('lock'); window.removeEventListener('keydown', k); };
  }, [sheet]);

  const tabs: { id: Tab; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'live', label: 'Live now' },
    { id: 'soon', label: 'Ending soon' },
    { id: 'watching', label: 'Watching' },
  ];

  return (
    <main className="list-page">
      <motion.header className="list-hero" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
        <span className="live hero-live"><i aria-hidden />{liveNow} closing in the next 15 minutes</span>
        <h1>Cars worth fixing.</h1>
        <p>Damaged cars, captured on site, with every dent pinned and priced. Bid in a tap, fix it yourself.</p>
      </motion.header>

      <div className="list-bar">
        <div className="tabs" role="tablist" aria-label="Show">
          <LayoutGroup id="tabs">
            {tabs.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={p.tab === t.id} className={p.tab === t.id ? 'on' : ''} onClick={() => { sfx.tap(); setPrefs({ tab: t.id }); }}>
                {p.tab === t.id && <motion.span layoutId="tab-pill" className="tab-pill" transition={softSpring} />}
                <span>{t.label}<small>{t.id === 'watching' ? base.filter((l) => watch.includes(l.slug)).length : tabCount(t.id)}</small></span>
              </button>
            ))}
          </LayoutGroup>
        </div>
        <label className="search">
          <Search size={16} aria-hidden />
          <input type="search" value={p.q} onChange={(e) => setPrefs({ q: e.target.value })} placeholder="Make, model or lot" aria-label="Search cars" />
        </label>
        <div className="bar-tools">
          {!wide && (
            <button type="button" className="tool-btn" onClick={() => { sfx.tap(); setSheet(true); }}>
              <SlidersHorizontal size={15} aria-hidden /> Filters{nf > 0 && <span className="tool-n">{nf}</span>}
            </button>
          )}
          <label className="sort">
            <span className="sr-only">Sort</span>
            <select value={p.sort} onChange={(e) => { sfx.tap(); setPrefs({ sort: e.target.value as Sort }); }}>
              {SORTS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </label>
          <div className="view-seg" role="radiogroup" aria-label="View">
            {(['grid', 'list'] as const).map((v) => (
              <button key={v} type="button" role="radio" aria-checked={p.view === v} className={p.view === v ? 'on' : ''} onClick={() => { sfx.tap(); setPrefs({ view: v }); }} aria-label={v === 'grid' ? 'Grid' : 'List'}>
                {p.view === v && <motion.span layoutId="view-pill" className="seg-pill" transition={spring} />}
                <span>{v === 'grid' ? <Grid2x2 size={15} /> : <List size={15} />}</span>
              </button>
            ))}
          </div>
          {p.view === 'grid' && phone && (
            <button type="button" className="tool-btn size-btn" onClick={() => { sfx.tap(); setPrefs({ size: p.size >= 2 ? 1 : 2 }); }} aria-label={p.size >= 2 ? 'Smaller photos' : 'Bigger photos'}>
              {p.size >= 2 ? <Columns2 size={16} /> : <Square size={16} />}
            </button>
          )}
          {p.view === 'grid' && !phone && (
            <label className="size" title="Card size">
              <ImageIcon size={12} aria-hidden />
              <input type="range" min={1} max={4} step={1} value={p.size} onChange={(e) => setPrefs({ size: Number(e.target.value) })} aria-label="Card size" style={{ ['--p' as string]: `${((p.size - 1) / 3) * 100}%` }} />
              <ImageIcon size={17} aria-hidden />
            </label>
          )}
        </div>
      </div>

      <div className="list-body">
        {wide && (
          <aside className="filters-side" aria-label="Filters">
            <div className="filters-head"><strong>Filters</strong>{nf > 0 && <button type="button" className="link-btn" onClick={() => setPrefs({ f: NO_FILTERS })}>Reset</button>}</div>
            <FilterPanel f={p.f} />
          </aside>
        )}
        <section className="results" aria-label="Cars">
          <div className="results-head">
            <span className="results-count"><strong>{shown.length}</strong> {shown.length === 1 ? 'car' : 'cars'}</span>
            <ActiveChips f={p.f} q={p.q} />
          </div>
          {shown.length === 0 ? (
            <motion.div className="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={softSpring}>
              <motion.span className="empty-sticker" initial={{ opacity: 0, scale: 0.6, rotate: -18 }} animate={{ opacity: 1, scale: 1, rotate: -6 }} transition={{ type: 'spring', stiffness: 240, damping: 16, delay: 0.1 }} aria-hidden>
                <Sticker name={p.tab === 'watching' ? 'tenmm' : 'ascii'} size={p.tab === 'watching' ? 104 : 120} />
              </motion.span>
              <strong>{p.tab === 'watching' ? 'Nothing saved yet' : 'No cars match'}</strong>
              <p>{p.tab === 'watching' ? 'Tap the bookmark on a car to keep an eye on it.' : 'Try fewer filters, or another tab.'}</p>
              {(nf > 0 || p.q) && <button type="button" className="btn btn-quiet btn-sm" onClick={() => setPrefs({ q: '', f: NO_FILTERS })}>Clear filters</button>}
            </motion.div>
          ) : (
            <motion.div layout className={`cars cars-${p.view}`} style={{ ['--min' as string]: `${min}px` }} transition={glide}>
              <AnimatePresence initial={false} mode="popLayout">
                {shown.map((l, i) => (
                  <motion.div key={l.slug} className="car-cell" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE, delay: Math.min(i, 8) * 0.035 } }} exit={{ opacity: 0, transition: { duration: 0.18 } }} layout="position">
                    <CarCard lot={l} view={p.view} watched={watch.includes(l.slug)} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </section>
      </div>

      <p className="list-legal">
        Ato is a prototype. ·{' '}
        <button type="button" className="tiny-link" onClick={() => { sfx.tap(); openLegal('terms'); }}>Terms</button> ·{' '}
        <button type="button" className="tiny-link" onClick={() => { sfx.tap(); openLegal('privacy'); }}>Privacy</button> ·{' '}
        <button type="button" className="tiny-link" onClick={() => { sfx.tap(); openLegal('credits'); }}>Credits</button>
      </p>

      <AnimatePresence>
        {sheet && !wide && (
          <>
            <motion.div className="scrim" style={{ zIndex: 70 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={softSpring} onClick={() => setSheet(false)} />
            <motion.div className="sheet filter-sheet" role="dialog" aria-modal="true" aria-label="Filters" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.5, ease: EASE }}>
              <div className="sheet-head">
                <strong>Filters</strong>
                <button type="button" className="icon-btn" onClick={() => setSheet(false)} aria-label="Close"><X size={16} /></button>
              </div>
              <div className="sheet-scroll"><FilterPanel f={p.f} /></div>
              <div className="sheet-foot">
                <button type="button" className="btn btn-quiet" onClick={() => setPrefs({ f: NO_FILTERS })} disabled={!nf}>Reset</button>
                <button type="button" className="btn btn-primary" onClick={() => { sfx.tap(); setSheet(false); }}>Show {shown.length} {shown.length === 1 ? 'car' : 'cars'}</button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </main>
  );
}
