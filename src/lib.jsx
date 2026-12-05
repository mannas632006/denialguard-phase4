import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, Loader2, Clock, WifiOff, RefreshCw, Inbox } from 'lucide-react';

// ---------------------------------------------------------------- app context
export const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);

const params = new URLSearchParams(window.location.search);
export const URLP = Object.fromEntries(params.entries());

// Simulation settings: let testers and the demo video show every state on purpose.
export function defaultSim() {
  return {
    net: URLP.net || 'normal',          // normal | slow | error
    offline: URLP.offline === '1',
    score: URLP.score || 'up',          // up | down (risk score service)
    empty: URLP.empty === '1',
    freeze: URLP.freeze === '1',
    variant: URLP.variant === 'b' ? 'b' : 'a', // A/B design versions        // keep loading forever (for screenshots)
  };
}

// Fake network call honouring the simulation settings.
export function fakeApi(sim, value, { failMsg = 'Could not load data from the server.' } = {}) {
  return new Promise((resolve, reject) => {
    if (sim.freeze) return;               // never resolves: loading state
    const delay = sim.net === 'slow' ? 1800 : 450;
    setTimeout(() => {
      if (sim.offline) reject(new Error('offline'));
      else if (sim.net === 'error') reject(new Error(failMsg));
      else resolve(typeof value === 'function' ? value() : value);
    }, delay);
  });
}

// Load hook: data / loading / error + retry.
export function useLoad(getter, deps = []) {
  const { sim } = useApp();
  const [state, setState] = useState({ loading: true, error: null, data: null });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    setState(s => ({ ...s, loading: true, error: null }));
    fakeApi(sim, getter).then(
      d => live && setState({ loading: false, error: null, data: d }),
      e => live && setState({ loading: false, error: e.message, data: null }),
    );
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, sim.net, sim.offline, sim.empty, sim.freeze, ...deps]);
  return { ...state, retry: () => setTick(t => t + 1) };
}

// ---------------------------------------------------------------- formatting
export const money = v => (v == null ? '—' : (v < 0 ? '−' : '') + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
export const fmtDate = iso => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]} ${y}`;
};

// ---------------------------------------------------------------- small components
export function Money({ v }) { return <span className="num" style={{ color: v < 0 ? 'var(--danger)' : undefined }}>{money(v)}</span>; }

export function Chip({ tone = 'neutral', mono, children, icon }) {
  return <span className={`chip ${tone}${mono ? ' mono' : ''}`}>{icon}{children}</span>;
}

export function Deadline({ days }) {
  const tone = days < 7 ? 'danger' : days < 30 ? 'warn' : 'neutral';
  const label = days < 7 ? 'Due' : days < 30 ? 'Soon' : '';
  return <Chip tone={tone} icon={days < 30 ? <Clock size={12} aria-hidden /> : null}>{label ? `${label}: ` : ''}{days} days left</Chip>;
}

export function Score({ value }) {
  const { sim } = useApp();
  if (sim.score === 'down' || value == null) return <span className="chip neutral" title="The risk score service is unavailable. The claim is still fully workable.">Score unavailable</span>;
  const tone = value >= 80 ? ['var(--danger-soft)', 'var(--danger)'] : value >= 50 ? ['var(--warn-soft)', 'var(--warn)'] : ['var(--surface-alt)', 'var(--text)'];
  return <span className="score" style={{ background: tone[0], color: tone[1] }} aria-label={`Priority score ${value}`}>{value}</span>;
}

export function DenialCode({ group, carc }) { return <Chip tone="danger" mono>{group}-{carc}</Chip>; }

export function Kbd({ k }) { return <span className="kbd" aria-hidden>{k}</span>; }

export function Spinner({ size = 16 }) { return <Loader2 size={size} className="spin" style={{ animation: 'spin 1s linear infinite' }} aria-hidden />; }

export function Btn({ kind = '', loading, children, disabledReason, ...rest }) {
  const disabled = rest.disabled || loading;
  return (
    <button className={`btn ${kind}`} {...rest} disabled={disabled} title={disabled && disabledReason ? disabledReason : rest.title} aria-busy={loading || undefined}>
      {loading ? <Spinner /> : null}{children}
    </button>
  );
}

export function SkeletonTable({ cols = 6, rows = 8, label = 'Loading' }) {
  return (
    <div className="table-wrap" aria-busy="true">
      <span className="sr-only">{label}</span>
      <table className="grid"><thead><tr>{Array.from({ length: cols }, (_, i) => <th key={i}><div className="skel" style={{ width: 60 }} /></th>)}</tr></thead>
        <tbody>{Array.from({ length: rows }, (_, r) => <tr key={r}>{Array.from({ length: cols }, (_, c) => <td key={c}><div className="skel" style={{ width: `${50 + ((r + c) % 4) * 12}%` }} /></td>)}</tr>)}</tbody></table>
      <div className="table-foot">{label}…</div>
    </div>
  );
}

export function StateBox({ kind, title, text, action, onAction, secondary }) {
  const icon = kind === 'error' ? <AlertTriangle size={28} color="var(--danger)" aria-hidden />
    : kind === 'offline' ? <WifiOff size={28} color="var(--warn)" aria-hidden />
      : kind === 'done' ? <CheckCircle2 size={28} color="var(--success)" aria-hidden />
        : <Inbox size={28} color="var(--text-muted)" aria-hidden />;
  return (
    <div className={`state-box ${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {icon}
      <h2>{title}</h2>
      <p className="muted">{text}</p>
      {action && <Btn kind="primary" onClick={onAction}>{kind === 'error' && <RefreshCw size={14} aria-hidden />}{action}</Btn>}
      {secondary}
    </div>
  );
}

// Render data with the standard loading / error / empty states.
export function Loaded({ q, label, empty, emptyKind = 'done', emptyTitle, emptyText, emptyAction, onEmpty, cols, children }) {
  const { sim } = useApp();
  if (q.loading) return <SkeletonTable cols={cols} label={`Loading ${label}`} />;
  if (q.error) {
    return sim.offline
      ? <StateBox kind="offline" title={`You are offline, so ${label} could not load`} text="Check your connection. Your filters and place in the queue are kept." action="Try again" onAction={q.retry} />
      : <StateBox kind="error" title={`Could not load ${label}`} text="The server did not respond. Your filters and place in the queue are kept." action="Try again" onAction={q.retry} />;
  }
  if (empty) return <StateBox kind={emptyKind} title={emptyTitle} text={emptyText} action={emptyAction} onAction={onEmpty} />;
  return children;
}

export function Modal({ title, children, onClose, footer, labelledBy = 'modal-title' }) {
  const ref = useRef(null);
  const opener = useRef(document.activeElement);
  useEffect(() => {
    const el = ref.current;
    const first = el && el.querySelector('input, select, textarea, button:not(.close)');
    first && first.focus();
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => { window.removeEventListener('keydown', onKey, true); opener.current && opener.current.focus && opener.current.focus(); };
  }, []);
  return (
    <div className="scrim" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={labelledBy} ref={ref}>
        <div style={{ display: 'flex', alignItems: 'start' }}>
          <h2 id={labelledBy} style={{ flex: 1 }}>{title}</h2>
          <button className="icon-btn close" aria-label="Close" onClick={onClose}><X size={18} /></button>
        </div>
        {children}
        {footer && <div className="foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Toasts({ toasts, dismiss }) {
  return (
    <div className="toasts" aria-live="polite" role="status">
      {toasts.map(t => (
        <div key={t.id} className={`toast ${t.kind || ''}`}>
          {t.kind === 'error' ? <AlertTriangle size={18} aria-hidden /> : t.kind === 'info' ? <Info size={18} aria-hidden /> : <CheckCircle2 size={18} aria-hidden />}
          <span>{t.text}</span>
          {t.undo && <button onClick={() => { t.undo(); dismiss(t.id); }}>Undo</button>}
          {!t.undo && <button aria-label="Dismiss" onClick={() => dismiss(t.id)} style={{ border: 0 }}><X size={14} /></button>}
        </div>
      ))}
    </div>
  );
}

export function useToasts() {
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback(id => setToasts(ts => ts.filter(t => t.id !== id)), []);
  const push = useCallback(t => {
    const id = Math.random().toString(36).slice(2);
    setToasts(ts => [...ts, { ...t, id }]);
    if (!URLP.keepToasts) setTimeout(() => dismiss(id), t.undo ? 8000 : 5000);
  }, [dismiss]);
  return { toasts, push, dismiss };
}

export function FieldError({ id, children }) {
  if (!children) return null;
  return <span className="field-err" id={id} role="alert"><AlertTriangle size={12} aria-hidden />{children}</span>;
}

// Browser storage can be missing or blocked (private mode, sandboxed frames): never let it crash the app.
export const store = {
  get: (k, session) => { try { return (session ? sessionStorage : localStorage).getItem(k); } catch { return null; } },
  set: (k, v, session) => { try { (session ? sessionStorage : localStorage).setItem(k, v); } catch { /* ignore */ } },
  del: (k, session) => { try { (session ? sessionStorage : localStorage).removeItem(k); } catch { /* ignore */ } },
};
