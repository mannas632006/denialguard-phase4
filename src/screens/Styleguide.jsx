import React from 'react';
import { Check, Search, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Btn, Chip, Deadline, Score, DenialCode, FieldError } from '../lib.jsx';

// Design system reference page (#/styleguide). Used for the Phase 4 report and the Figma import.
const COLORS = [
  ['Primary', '--accent', '#2F6FA8'], ['Primary soft', '--accent-soft', '#E8F1FB'], ['Secondary (nav)', '--nav', '#22303F'], ['Background', '--bg', '#FFFFFF'],
  ['Surface', '--surface', '#F7F9FC'], ['Surface alt', '--surface-alt', '#EEF2F7'], ['Border', '--border', '#C9D4E0'], ['Text', '--text', '#1A222C'],
  ['Text muted', '--text-muted', '#5E6B78'], ['Error', '--danger', '#B03426'], ['Error soft', '--danger-soft', '#FDECEA'], ['Warning', '--warn', '#9A5A0E'],
  ['Warning soft', '--warn-soft', '#FEF6E7'], ['Success', '--success', '#276B46'], ['Success soft', '--success-soft', '#DCF0E4'], ['Disabled text', '--disabled-text', '#5E6B78'],
];
const Row = ({ label, children }) => <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: 16, alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border)' }}><span className="muted" style={{ fontWeight: 600 }}>{label}</span><div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>{children}</div></div>;

export function Styleguide({ part }) {
  return (
    <div className="page" style={{ maxWidth: 1200 }}>
      {(!part || part === 'colors') && <section>
        <h1>Colour</h1>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: 12, marginTop: 12 }}>
          {COLORS.map(([n, v]) => <div key={n}><div style={{ height: 56, borderRadius: 6, background: `var(${v})`, border: '1px solid var(--border)' }} /><b style={{ display: 'block', marginTop: 6 }}>{n}</b><span className="mono muted">{getComputedStyle(document.documentElement).getPropertyValue(v).trim()}</span></div>)}
        </div>
      </section>}
      {(!part || part === 'type') && <section style={{ marginTop: 32 }}>
        <h1>Type and spacing</h1>
        <Row label="H1 · 20/28 · 600"><h1 style={{ margin: 0 }}>Unpaid claims</h1></Row>
        <Row label="H2 · 17/24 · 600"><h2>Start with this claim</h2></Row>
        <Row label="H3 · 14/20 · 600"><h3>Service lines</h3></Row>
        <Row label="Body · 13/18 · 400"><span>No update from Aetna since 2026-09-04. Check the claim status first.</span></Row>
        <Row label="Caption · 12/16 · 400"><span style={{ fontSize: 12 }} className="muted">Code A2 · 20 · checked 2026-12-04 09:42</span></Row>
        <Row label="Label · 11/14 · 600 caps"><span style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.03em' }} className="muted">Service date</span></Row>
        <Row label="Button · 14/20 · 600"><span style={{ fontSize: 14, fontWeight: 600 }}>Start next claim</span></Row>
        <Row label="Mono · 12/16"><span className="mono">CLM-10482 · CO-16 · W123456789</span></Row>
        <Row label="Spacing (px)">{[4, 8, 12, 16, 24, 32, 48].map(s => <div key={s} style={{ textAlign: 'center' }}><div style={{ width: s, height: s, background: 'var(--accent)', margin: '0 auto' }} /><span className="mono" style={{ fontSize: 11 }}>{s}</span></div>)}</Row>
        <Row label="Radius"><div style={{ width: 48, height: 32, border: '1px solid var(--text)', borderRadius: 4 }} /><span className="mono">4 controls</span><div style={{ width: 48, height: 32, border: '1px solid var(--text)', borderRadius: 6 }} /><span className="mono">6 panels</span><span className="chip neutral">999 pills</span></Row>
      </section>}
      {(!part || part === 'components') && <section style={{ marginTop: 32 }}>
        <h1>Components</h1>
        <Row label="Button primary"><Btn kind="primary">Start next claim</Btn><Btn kind="primary" style={{ filter: 'brightness(.94)' }}>Hover</Btn><Btn kind="primary" style={{ outline: '2px solid var(--accent)', outlineOffset: 2 }}>Focus</Btn><Btn kind="primary" loading>Sending…</Btn><Btn kind="primary" disabled>Disabled</Btn></Row>
        <Row label="Button secondary"><Btn>Log a call</Btn><Btn style={{ background: 'var(--surface-alt)' }}>Hover</Btn><Btn disabled>Disabled</Btn><Btn kind="ghost">Why this order?</Btn></Row>
        <Row label="Button destructive"><Btn kind="danger">Write off $75.00</Btn></Row>
        <Row label="Input"><div style={{ width: 200 }}><input className="input" placeholder="Default" readOnly /></div><div style={{ width: 200 }}><input className="input" style={{ borderColor: 'var(--accent)', outline: '2px solid var(--accent)' }} defaultValue="Focus" readOnly /></div><div style={{ width: 200 }}><input className="input changed mono" defaultValue="W123456789" readOnly /></div><div style={{ width: 220 }}><input className="input err mono" defaultValue="W123" readOnly /><FieldError>Use a letter followed by 8 to 11…</FieldError></div><div style={{ width: 160 }}><input className="input" disabled placeholder="Disabled" /></div></Row>
        <Row label="Navigation"><div style={{ width: 212, background: 'var(--surface)', padding: 8, borderRadius: 6 }}><button className="nav-item" aria-current="page">Unpaid claims<span className="n">10</span></button><button className="nav-item">Refused claims<span className="n">4</span></button></div>
          <div style={{ background: 'var(--nav)', color: '#fff', height: 52, display: 'flex', alignItems: 'center', gap: 12, padding: '0 16px', borderRadius: 6, width: 360 }}><b>DenialGuard</b><span style={{ opacity: .7 }}><Search size={14} /> Search…</span></div></Row>
        <Row label="Status chips"><Deadline days={3} /><Deadline days={14} /><Deadline days={63} /><Score value={97} /><Score value={66} /><Score value={28} /><span className="chip neutral">Score unavailable</span><DenialCode group="CO" carc="16" /><Chip tone="success" icon={<Check size={12} />}>Accepted</Chip></Row>
        <Row label="Card / list row"><div className="card qcard" style={{ width: 220 }}><h3>Unpaid claims</h3><div className="big">10</div><div style={{ color: 'var(--danger)', fontWeight: 600 }}>2 due within 7 days</div></div>
          <div className="table-wrap" style={{ width: 560 }}><table className="grid"><tbody><tr className="pinned"><td className="mono">CLM-10482</td><td>Hughes, Anna</td><td>Aetna</td><td className="num">$1,240.00</td><td><Deadline days={3} /></td></tr><tr className="focused"><td className="mono">CLM-10391</td><td>Nguyen, Linh</td><td>Blue Shield</td><td className="num">$860.00</td><td><Deadline days={41} /></td></tr></tbody></table></div></Row>
        <Row label="Feedback"><div className="panel danger" style={{ width: 240 }}><b><AlertTriangle size={14} /> What is wrong</b><p>Member ID is not in the format Blue Shield accepts</p></div>
          <div className="panel success" style={{ width: 200 }}><b><CheckCircle2 size={14} /> In process</b><p>No payment issued yet.</p></div>
          <div className="toast" style={{ minWidth: 0, width: 330 }}><CheckCircle2 size={18} /><span>CLM-10416 sent to Blue Shield.</span><button>Undo</button></div></Row>
      </section>}
    </div>
  );
}
