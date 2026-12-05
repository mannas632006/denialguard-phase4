import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Search, ShieldCheck, Moon, Sun, LogOut, Keyboard, FlaskConical, HelpCircle, WifiOff, AlertTriangle } from 'lucide-react';
import { AppCtx, Toasts, useToasts, defaultSim, URLP, Modal, store, Btn, money } from './lib.jsx';
import * as D from './data.js';
import { Login, Onboarding } from './screens/Auth.jsx';
import { Home } from './screens/Home.jsx';
import { UnpaidQueue, RefusedQueue, BlockedQueue, CodingQueue } from './screens/Queues.jsx';
import { ClaimDetail } from './screens/Claim.jsx';
import { Chart } from './screens/Chart.jsx';
import { Reports, PayerRules } from './screens/Insight.jsx';
import { HomeB, ClaimB, ChartB } from './screens/VariantsB.jsx';
import { Styleguide } from './screens/Styleguide.jsx';

// ---------------------------------------------------------------- tiny hash router
function useRoute() {
  const get = () => (window.location.hash.replace(/^#/, '') || '/login');
  const [path, setPath] = useState(get());
  useEffect(() => { const f = () => setPath(get()); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  return path;
}
export const go = p => { window.location.hash = p; };

const NAV = [
  { group: 'Work', items: [
    { to: '/home', label: 'My work', key: 'home' },
    { to: '/unpaid', label: 'Unpaid claims', key: 'unpaid' },
    { to: '/refused', label: 'Refused claims', key: 'refused' },
    { to: '/coding', label: 'Coding review', key: 'coding' },
    { to: '/blocked', label: 'Blocked before sending', key: 'blocked' },
  ] },
  { group: 'Insight', items: [{ to: '/reports', label: 'Reports', key: 'reports' }] },
  { group: 'Admin', items: [{ to: '/rules', label: 'Payer rules', key: 'rules' }] },
];

export default function App() {
  const path = useRoute();
  const [sim, setSim] = useState(defaultSim());
  const [theme, setTheme] = useState(URLP.theme || store.get('dg-theme') || 'light');
  const [user, setUser] = useState(() => {
    if (URLP.auth) return D.USERS.find(u => u.email.startsWith(URLP.auth)) || D.USERS[0];
    try { return JSON.parse(store.get('dg-user', true)); } catch { return null; }
  });
  const [db, setDb] = useState(() => ({
    unpaid: D.UNPAID.map(c => ({ ...c })), refused: D.REFUSED.map(c => ({ ...c })), blocked: D.BLOCKED.map(c => ({ ...c })),
    charts: D.CHARTS.map(c => ({ ...c })), rules: D.RULES.map(r => ({ ...r })), resolvedToday: 12, recovered: 3940.0,
  }));
  const toast = useToasts();
  const [overlay, setOverlay] = useState(null); // 'keys' | 'demo'

  useEffect(() => { document.documentElement.dataset.theme = theme; store.set('dg-theme', theme); }, [theme]);

  // Lists as the queues see them (honouring the "empty" simulation).
  const lists = useMemo(() => {
    const open = l => (sim.empty ? [] : l.filter(c => !c.done));
    const rank = (a, b) => (sim.score === 'down' ? (b.age ?? 0) - (a.age ?? 0) : (b.score ?? 0) - (a.score ?? 0)); // score down: oldest first, never score 0
    const byScore = l => [...l].sort((a, b) => ((a.deadlineDays < 7) === (b.deadlineDays < 7) ? rank(a, b) : a.deadlineDays < 7 ? -1 : 1));
    return { unpaid: byScore(open(db.unpaid)), refused: byScore(open(db.refused)), blocked: open(db.blocked), charts: open(db.charts) };
  }, [db, sim.empty, sim.score]);

  const ctx = { sim, setSim, theme, setTheme, user, setUser, db, setDb, lists, toast: toast.push, go, path, setOverlay };

  // Global keyboard model (design guide section 9).
  const gPressed = useRef(false);
  useEffect(() => {
    const onKey = e => {
      const tag = (e.target.tagName || '').toLowerCase();
      if (['input', 'textarea', 'select'].includes(tag) || document.querySelector('.scrim')) return;
      if (e.key === '/') { e.preventDefault(); document.getElementById('global-search')?.focus(); }
      else if (e.key === '?') setOverlay('keys');
      else if (e.key === 'g') { gPressed.current = true; setTimeout(() => { gPressed.current = false; }, 800); }
      else if (gPressed.current && e.key === 'q') go('/unpaid');
      else if (gPressed.current && e.key === 'd') go('/reports');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  let screen;
  const [, seg, a, b] = path.split('/');
  if (!user && seg !== 'login') screen = <Login />;
  else if (seg === 'login') screen = <Login />;
  else if (seg === 'welcome') screen = <Onboarding />;
  else {
    const variantB = sim.variant === 'b';
    const routes = {
      home: () => (variantB ? <HomeB /> : <Home />),
      unpaid: () => <UnpaidQueue />, refused: () => <RefusedQueue />, blocked: () => <BlockedQueue />, coding: () => <CodingQueue />,
      claim: () => (variantB ? <ClaimB queue={a} id={b} /> : <ClaimDetail key={a + b} queue={a} id={b} />),
      chart: () => (variantB ? <ChartB id={a} /> : <Chart key={a} id={a} />),
      reports: () => <Reports />, rules: () => <PayerRules />, styleguide: () => <Styleguide part={a} />,
    };
    const active = seg === 'claim' ? a : seg === 'chart' ? 'coding' : seg;
    screen = <Shell active={active}>{(routes[seg] || routes.home)()}</Shell>;
  }

  return (
    <AppCtx.Provider value={ctx}>
      {screen}
      <Toasts toasts={toast.toasts} dismiss={toast.dismiss} />
      {overlay === 'keys' && <ShortcutHelp onClose={() => setOverlay(null)} />}
      {overlay === 'demo' && <DemoControls onClose={() => setOverlay(null)} />}
    </AppCtx.Provider>
  );
}

// ---------------------------------------------------------------- shell
function Shell({ active, children }) {
  const { lists, sim } = React.useContext(AppCtx);
  const atRisk = lists.unpaid.filter(c => c.deadlineDays < 7).concat(lists.refused.filter(c => c.deadlineDays < 7));
  const counts = { unpaid: lists.unpaid.length, refused: lists.refused.length, coding: lists.charts.length, blocked: lists.blocked.length };
  return (
    <div className="app" style={{ gridTemplateRows: atRisk.length ? '52px 34px 1fr' : '52px 0 1fr' }}>
      <TopBar alerts={atRisk.length} />
      {atRisk.length ? (
        <div className="alertbar" role="alert">
          <AlertTriangle size={16} aria-hidden />
          Filing deadline risk — {atRisk.length} claims expire within 7 days ({lists.unpaid.filter(c => c.deadlineDays < 7).length} unpaid, {lists.refused.filter(c => c.deadlineDays < 7).length} refused) · {money(atRisk.reduce((s, c) => s + c.balance, 0))} at risk
          <button className="btn danger" onClick={() => go(`/claim/${lists.unpaid.includes(atRisk[0]) ? 'unpaid' : 'refused'}/${atRisk[0].id}`)}>Work now</button>
        </div>
      ) : <div />}
      <div className="body">
        <nav className="sidebar" aria-label="Main">
          {NAV.map(g => (
            <div key={g.group}>
              <h4>{g.group}</h4>
              {g.items.map(it => (
                <button key={it.key} className="nav-item" aria-current={active === it.key ? 'page' : undefined} onClick={() => go(it.to)}>
                  {it.label}{counts[it.key] != null && <span className="n" aria-label={`${counts[it.key]} open`}>{counts[it.key]}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <main className="content" id="main">
          {sim.offline && <div className="offline" role="status"><WifiOff size={16} aria-hidden />You are offline. Changes are saved on this computer and sent when the connection returns.</div>}
          {children}
        </main>
      </div>
    </div>
  );
}

function TopBar({ alerts }) {
  const { user, theme, setTheme, setUser, setOverlay, db } = React.useContext(AppCtx);
  const [q, setQ] = useState('');
  const [menu, setMenu] = useState(false);
  const all = [...db.unpaid.map(c => ({ ...c, queue: 'unpaid' })), ...db.refused.map(c => ({ ...c, queue: 'refused' })), ...db.blocked.map(c => ({ ...c, queue: 'blocked' }))];
  const hits = q.trim().length >= 2 ? all.filter(c => (c.id + ' ' + c.patient + ' ' + c.payer).toLowerCase().includes(q.toLowerCase())).slice(0, 6) : [];
  return (
    <header className="topbar">
      <button className="brand" onClick={() => go('/home')} aria-label="DenialGuard, go to My work"><ShieldCheck size={22} color="#5EC8B8" aria-hidden />Denial<b>Guard</b></button>
      <div className="search" role="search">
        <Search size={16} aria-hidden />
        <label className="sr-only" htmlFor="global-search">Search claims, patients, insurers</label>
        <input id="global-search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search claims, patients, insurers   ( / )" autoComplete="off"
          onKeyDown={e => { if (e.key === 'Escape') { setQ(''); e.target.blur(); } if (e.key === 'Enter' && hits[0]) { go(`/claim/${hits[0].queue}/${hits[0].id}`); setQ(''); } }} />
        {q.trim().length >= 2 && (
          <div className="search-results">
            {hits.length ? hits.map(h => (
              <button key={h.id + h.queue} onClick={() => { go(`/claim/${h.queue}/${h.id}`); setQ(''); }}>
                <span className="mono">{h.id}</span><span>{h.patient}</span><span className="muted">{h.payer}</span>
              </button>
            )) : <div style={{ padding: 12 }} className="muted">No claims match “{q}”. Check the claim number or patient name.</div>}
          </div>
        )}
      </div>
      <div className="top-right">
        <button className="icon-btn" aria-label={`${alerts} deadline alerts`} onClick={() => go('/unpaid')}><Bell size={18} />{alerts > 0 && <span className="count-dot">{alerts}</span>}</button>
        <button className="avatar" aria-haspopup="menu" aria-expanded={menu} aria-label={`Account menu for ${user.name}`} onClick={() => setMenu(m => !m)}>{user.initials}</button>
        {menu && (
          <div className="menu" role="menu" onMouseLeave={() => setMenu(false)}>
            <div style={{ padding: '8px 12px' }}><b>{user.name}</b><div className="muted">{user.role}</div></div>
            <hr />
            <button role="menuitem" onClick={() => { setTheme(theme === 'dark' ? 'light' : 'dark'); setMenu(false); }}>{theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}{theme === 'dark' ? 'Light mode' : 'Dark mode'}</button>
            <button role="menuitem" onClick={() => { setOverlay('keys'); setMenu(false); }}><Keyboard size={16} />Keyboard shortcuts <span className="kbd" style={{ marginLeft: 'auto' }}>?</span></button>
            <button role="menuitem" onClick={() => { go('/welcome'); setMenu(false); }}><HelpCircle size={16} />Replay the tour</button>
            <button role="menuitem" onClick={() => { setOverlay('demo'); setMenu(false); }}><FlaskConical size={16} />Demo controls</button>
            <hr />
            <button role="menuitem" onClick={() => { store.del('dg-user', true); setUser(null); go('/login'); }}><LogOut size={16} />Sign out</button>
          </div>
        )}
      </div>
    </header>
  );
}

function ShortcutHelp({ onClose }) {
  const rows = [['/', 'Search claims'], ['g then q', 'Go to Unpaid claims'], ['g then d', 'Go to Reports'], ['j / k', 'Move down / up a row in a queue'], ['Enter', 'Open the selected item'],
    [']  /  [', 'Next / previous claim, from claim detail'], ['1 2 3', 'Timeline · Decisions · Documents'], ['Esc', 'Back to the queue'], ['Ctrl + Enter', 'Accept the focused code'], ['?', 'This list']];
  return (
    <Modal title="Keyboard shortcuts" onClose={onClose} footer={<Btn kind="primary" onClick={onClose}>Close</Btn>}>
      <table className="diff"><tbody>{rows.map(([k, d]) => <tr key={k}><td style={{ width: 140 }}><span className="kbd" style={{ fontSize: 12 }}>{k}</span></td><td>{d}</td></tr>)}</tbody></table>
    </Modal>
  );
}

function DemoControls({ onClose }) {
  const { sim, setSim } = React.useContext(AppCtx);
  const set = (k, v) => setSim(s => ({ ...s, [k]: v }));
  return (
    <Modal title="Demo controls" onClose={onClose} footer={<Btn kind="primary" onClick={onClose}>Done</Btn>}>
      <p className="muted" style={{ marginBottom: 16 }}>For testing and the demo video: force the states a real network would cause. Not part of the product.</p>
      <div className="field"><label htmlFor="sim-net">Server responses</label>
        <select id="sim-net" className="input" value={sim.net} onChange={e => set('net', e.target.value)}>
          <option value="normal">Normal</option><option value="slow">Slow (shows loading states)</option><option value="error">Failing (shows error states)</option>
        </select></div>
      <div className="field"><label htmlFor="sim-score">Risk score service</label>
        <select id="sim-score" className="input" value={sim.score} onChange={e => set('score', e.target.value)}>
          <option value="up">Available</option><option value="down">Unavailable (partial state)</option>
        </select></div>
      <div className="field"><label htmlFor="sim-var">Design version (A/B test)</label>
        <select id="sim-var" className="input" value={sim.variant} onChange={e => set('variant', e.target.value)}>
          <option value="a">A: start card, three-column claim, side-by-side chart</option><option value="b">B: combined list, one-column claim, stacked chart</option>
        </select></div>
      <label className="keyrow"><input type="checkbox" checked={sim.offline} onChange={e => set('offline', e.target.checked)} /> Offline</label>
      <label className="keyrow"><input type="checkbox" checked={sim.empty} onChange={e => set('empty', e.target.checked)} /> Empty queues</label>
    </Modal>
  );
}
