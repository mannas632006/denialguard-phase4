import React, { useEffect, useMemo, useState } from 'react';
import { HelpCircle, Download, Lock } from 'lucide-react';
import { useApp, useLoad, Loaded, Kbd, Money, Deadline, Score, DenialCode, Chip, Btn, Modal, money } from '../lib.jsx';
import { PAYERS, CLIENTS } from '../data.js';

// Shared keyboard-driven table (design guide 7.1 WorkQueueTable).
function QueueTable({ cols, rows, onOpen, pinned = () => false, pinLabel, caption }) {
  const { sim } = useApp();
  const restLabel = sim.score === 'down' ? 'Score unavailable: sorted oldest first' : 'Sorted by priority score';
  const [sel, setSel] = useState(0);
  useEffect(() => { setSel(0); }, [rows.length]);
  useEffect(() => {
    const onKey = e => {
      const tag = (e.target.tagName || '').toLowerCase();
      if (['input', 'textarea', 'select'].includes(tag) || document.querySelector('.scrim')) return;
      if (e.key === 'j' || e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(rows.length - 1, s + 1)); }
      if (e.key === 'k' || e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(0, s - 1)); }
      if (e.key === 'Enter' && rows[sel] && e.target.tagName !== 'BUTTON') onOpen(rows[sel]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [rows, sel, onOpen]);
  const pinnedCount = rows.filter(pinned).length;
  return (
    <div className="table-wrap">
      <table className="grid" aria-label={caption}>
        <thead><tr>{cols.map(c => <th key={c.h} style={{ width: c.w, textAlign: c.num ? 'right' : 'left' }} scope="col">{c.h}</th>)}</tr></thead>
        <tbody>
          {pinnedCount > 0 && <tr className="pin-label"><td colSpan={cols.length}>{pinLabel(pinnedCount)}</td></tr>}
          {rows.map((r, i) => (
            <React.Fragment key={r.id}>
              {pinnedCount > 0 && i === pinnedCount && <tr className="pin-label"><td colSpan={cols.length} style={{ background: 'var(--surface-alt)', color: 'var(--text-muted)' }}>{restLabel}</td></tr>}
              <tr className={`${pinned(r) ? 'pinned ' : ''}${i === sel ? 'focused' : ''}`} aria-selected={i === sel} onClick={() => onOpen(r)} onMouseEnter={() => setSel(i)}>
                {cols.map(c => <td key={c.h} className={c.num ? 'num' : ''}>{c.r(r)}</td>)}
              </tr>
            </React.Fragment>
          ))}
        </tbody>
      </table>
      <div className="table-foot"><span>{rows.length} claims · {money(rows.reduce((s, r) => s + (r.balance || 0), 0))}</span><span style={{ marginLeft: 'auto' }}><span className="kbd">j</span> <span className="kbd">k</span> move · <span className="kbd">Enter</span> open</span></div>
    </div>
  );
}

function WhyOrder({ onClose }) {
  return (
    <Modal title="Why this order?" onClose={onClose} footer={<Btn kind="primary" onClick={onClose}>Got it</Btn>}>
      <p>Claims are ordered in two steps:</p>
      <ol style={{ paddingLeft: 20, lineHeight: '22px' }}>
        <li><b>Pinned first:</b> any claim whose filing deadline is less than 7 days away, closest deadline first. These are never pushed down by score.</li>
        <li><b>Then by priority score (0–100):</b> how likely the claim is to be paid if worked today, weighted by balance and age.</li>
      </ol>
      <p className="muted" style={{ marginTop: 8 }}>If the score service is down, rows show “Score unavailable” and fall back to oldest first. A missing score is never treated as 0.</p>
    </Modal>
  );
}

function Filters({ f, setF, extra }) {
  return (
    <div className="filters" role="group" aria-label="Filters">
      <label className="sr-only" htmlFor="f-payer">Insurer</label>
      <select id="f-payer" className="input" value={f.payer} onChange={e => setF({ ...f, payer: e.target.value })}><option value="">All insurers</option>{PAYERS.map(p => <option key={p}>{p}</option>)}</select>
      <label className="sr-only" htmlFor="f-client">Practice</label>
      <select id="f-client" className="input" value={f.client} onChange={e => setF({ ...f, client: e.target.value })}><option value="">All practices</option>{CLIENTS.map(p => <option key={p}>{p}</option>)}</select>
      {extra}
      {(f.payer || f.client || f.min) && <button className="btn ghost" onClick={() => setF({ payer: '', client: '', min: '' })}>Clear filters</button>}
    </div>
  );
}
const applyF = (rows, f) => rows.filter(r => r.deadlineDays < 7 || ((!f.payer || r.payer === f.payer) && (!f.client || r.client === f.client) && (!f.min || r.balance >= Number(f.min))));  // FR-02: pinned claims are never hidden by a filter

// S5 Unpaid claims
function exportCsv(rows, toast) {
  const body = 'claim,patient,insurer,service_date,balance,deadline_days,score\n' + rows.map(r => [r.id, `"${r.patient}"`, r.payer, r.dos, r.balance, r.deadlineDays, r.score ?? ''].join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([body], { type: 'text/csv' }));
  Object.assign(document.createElement('a'), { href: url, download: 'unpaid-claims-view.csv' }).click(); URL.revokeObjectURL(url);
  toast({ text: `Exported ${rows.length} claims in the current view.` });
}

export function UnpaidQueue() {
  const { lists, go, toast } = useApp();
  const q = useLoad(() => true);
  const [f, setF] = useState({ payer: '', client: '', min: '' });
  const [why, setWhy] = useState(false);
  const rows = useMemo(() => applyF(lists.unpaid, f), [lists.unpaid, f]);
  const filtered = rows.length === 0 && lists.unpaid.length > 0;
  const cols = [
    { h: 'Claim', w: 110, r: r => <span className="mono">{r.id}</span> },
    { h: 'Patient', r: r => <>{r.patient}{r.lockedBy && <span title={`Open by ${r.lockedBy}`} style={{ marginLeft: 6 }}><Lock size={12} aria-label={`Being worked by ${r.lockedBy}`} /></span>}</> },
    { h: 'Insurer', r: r => r.payer },
    { h: 'Service date', w: 110, r: r => r.dos },
    { h: 'Age', w: 60, num: true, r: r => `${r.age}d` },
    { h: 'Balance', w: 110, num: true, r: r => <Money v={r.balance} /> },
    { h: 'Deadline', w: 150, r: r => <Deadline days={r.deadlineDays} /> },
    { h: 'Score', w: 80, r: r => <Score value={r.score} /> },
    { h: 'Next step', w: 120, r: r => r.next },
  ];
  return (
    <div className="page">
      <div className="page-head"><div className="grow"><h1>Unpaid claims</h1><p className="muted">Claims sent to insurers with no payment yet</p></div>
        <Btn kind="ghost" onClick={() => setWhy(true)}><HelpCircle size={16} aria-hidden />Why this order?</Btn>
        <Btn onClick={() => exportCsv(rows, toast)} disabled={!rows.length}><Download size={14} aria-hidden />Export view</Btn>
        <Btn kind="primary" disabled={!rows.length} onClick={() => go(`/claim/unpaid/${rows[0].id}`)}>Open top item <Kbd k="Enter" /></Btn></div>
      <Filters f={f} setF={setF} extra={<><label className="sr-only" htmlFor="f-min">Minimum balance</label>
        <select id="f-min" className="input" value={f.min} onChange={e => setF({ ...f, min: e.target.value })}><option value="">Any balance</option><option value="500">$500 or more</option><option value="1000">$1,000 or more</option></select></>} />
      <Loaded q={q} label="unpaid claims" cols={9} empty={rows.length === 0}
        emptyKind={filtered ? 'empty' : 'done'} emptyTitle={filtered ? 'No claims match these filters' : 'Queue clear'}
        emptyText={filtered ? 'Try another insurer or practice, or clear the filters. Claims due within 7 days always stay visible.' : '38 items resolved today. New claims arrive at 2 pm.'}
        emptyAction={filtered ? 'Clear filters' : null} onEmpty={() => setF({ payer: '', client: '', min: '' })}>
        <QueueTable caption="Unpaid claims" cols={cols} rows={rows} onOpen={r => go(`/claim/unpaid/${r.id}`)} pinned={r => r.deadlineDays < 7}
          pinLabel={n => `Pinned: ${n} claims expire within 7 days`} />
      </Loaded>
      {why && <WhyOrder onClose={() => setWhy(false)} />}
    </div>
  );
}

// S6 Refused claims
export function RefusedQueue() {
  const { lists, go } = useApp();
  const q = useLoad(() => true);
  const [f, setF] = useState({ payer: '', client: '', min: '' });
  const rows = useMemo(() => applyF(lists.refused, f), [lists.refused, f]);
  const filtered = rows.length === 0 && lists.refused.length > 0;
  const cols = [
    { h: 'Claim', w: 110, r: r => <span className="mono">{r.id}</span> },
    { h: 'Patient', r: r => r.patient },
    { h: 'Insurer', r: r => r.payer },
    { h: 'Reason code', w: 110, r: r => <DenialCode group={r.group} carc={r.carc} /> },
    { h: 'Why refused', r: r => r.reason },
    { h: 'Balance', w: 110, num: true, r: r => <Money v={r.balance} /> },
    { h: 'Appeal deadline', w: 150, r: r => <Deadline days={r.deadlineDays} /> },
    { h: 'Suggested action', w: 160, r: r => <Chip tone={r.action === 'Write off' ? 'warn' : 'accent'}>{r.action}</Chip> },
  ];
  return (
    <div className="page">
      <div className="page-head"><div className="grow"><h1>Refused claims</h1><p className="muted">Claims the insurer refused to pay, with the reason and the fix</p></div><Btn kind="primary" disabled={!rows.length} onClick={() => go(`/claim/refused/${rows[0].id}`)}>Open top item <Kbd k="Enter" /></Btn></div>
      <Filters f={f} setF={setF} />
      <Loaded q={q} label="refused claims" cols={8} empty={rows.length === 0} emptyKind={filtered ? 'empty' : 'done'}
        emptyTitle={filtered ? 'No claims match these filters' : 'No refused claims'} emptyText={filtered ? 'Try another insurer or practice.' : 'Every refusal has been worked. Nice.'}
        emptyAction={filtered ? 'Clear filters' : null} onEmpty={() => setF({ payer: '', client: '', min: '' })}>
        <QueueTable caption="Refused claims" cols={cols} rows={rows} onOpen={r => go(`/claim/refused/${r.id}`)} pinned={r => r.deadlineDays < 7} pinLabel={n => `Pinned: ${n} appeal deadline within 7 days`} />
      </Loaded>
    </div>
  );
}

// S8 Blocked before sending (queue)
export function BlockedQueue() {
  const { lists, go } = useApp();
  const q = useLoad(() => true);
  const cols = [
    { h: 'Claim', w: 110, r: r => <span className="mono">{r.id}</span> },
    { h: 'Patient', r: r => r.patient },
    { h: 'Insurer', r: r => r.payer },
    { h: 'What is wrong', r: r => r.problem },
    { h: 'Rule', w: 220, r: r => <span className="mono">{r.rule}</span> },
    { h: 'Balance', w: 110, num: true, r: r => <Money v={r.balance} /> },
    { h: 'Blocked since', w: 120, r: r => r.blockedSince },
  ];
  return (
    <div className="page">
      <div className="page-head"><div className="grow"><h1>Blocked before sending</h1><p className="muted">DenialGuard stopped these claims because the insurer would refuse them. Fix one field and send again.</p></div><Btn kind="primary" disabled={!lists.blocked.length} onClick={() => go(`/claim/blocked/${lists.blocked[0].id}`)}>Open top item <Kbd k="Enter" /></Btn></div>
      <Loaded q={q} label="blocked claims" cols={7} empty={lists.blocked.length === 0} emptyTitle="Nothing blocked" emptyText="Every claim passed the insurer rules before sending.">
        <QueueTable caption="Blocked claims" cols={cols} rows={lists.blocked} onOpen={r => go(`/claim/blocked/${r.id}`)} />
      </Loaded>
    </div>
  );
}

// S7 Coding review (queue)
export function CodingQueue() {
  const { lists, go } = useApp();
  const q = useLoad(() => true);
  const cols = [
    { h: 'Chart', w: 100, r: r => <span className="mono">{r.id}</span> },
    { h: 'Patient', r: r => r.patient },
    { h: 'Provider', r: r => r.provider },
    { h: 'Visit date', w: 110, r: r => r.dos },
    { h: 'Visit type', r: r => r.type },
    { h: 'Suggested codes', w: 140, num: true, r: r => r.codes.length },
    { h: 'Needs a look', w: 150, r: r => (r.flags ? <Chip tone="danger">{r.flags} passage flagged</Chip> : <span className="muted">—</span>) },
  ];
  return (
    <div className="page">
      <div className="page-head"><div className="grow"><h1>Coding review</h1><p className="muted">Charts with suggested codes waiting for a coder to check</p></div><Btn kind="primary" disabled={!lists.charts.length} onClick={() => go(`/chart/${lists.charts[0].id}`)}>Open top item <Kbd k="Enter" /></Btn></div>
      <Loaded q={q} label="charts" cols={7} empty={lists.charts.length === 0} emptyTitle="No charts waiting" emptyText="All charts are coded. New charts arrive when providers sign their notes.">
        <QueueTable caption="Charts to review" cols={cols} rows={lists.charts} onOpen={r => go(`/chart/${r.id}`)} />
      </Loaded>
    </div>
  );
}
