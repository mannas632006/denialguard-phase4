import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useApp, useLoad, Loaded, Money, Deadline, Score, Btn, Chip, DenialCode, money } from '../lib.jsx';
import { ClaimDetail } from './Claim.jsx';
import { Chart } from './Chart.jsx';

// Version B designs used for the A/B comparison (?variant=b).

// S4 B: no big start card — one combined priority list across all queues.
export function HomeB() {
  const { lists, go, user, db } = useApp();
  const q = useLoad(() => true);
  const items = [
    ...lists.unpaid.map(c => ({ ...c, q: 'unpaid', what: c.next, kind: 'Unpaid' })),
    ...lists.refused.map(c => ({ ...c, q: 'refused', what: c.action, kind: 'Refused' })),
    ...lists.blocked.map(c => ({ ...c, q: 'blocked', what: 'Fix and send again', kind: 'Blocked', score: null })),
  ].sort((a, b) => (a.deadlineDays < 7) === (b.deadlineDays < 7) ? (b.score ?? 0) - (a.score ?? 0) : a.deadlineDays < 7 ? -1 : 1).slice(0, 10);
  return (
    <div className="page">
      <div className="page-head"><div className="grow"><h1>Good morning, {user.name.split(' ')[0]}</h1><p className="muted">Your top 10 items across all queues, most urgent first</p></div>
        <span className="muted">Resolved today: <b>{db.resolvedToday}</b> · Recovered: <b>{money(db.recovered)}</b></span></div>
      <Loaded q={q} label="your work" cols={7} empty={items.length === 0} emptyTitle="Queue clear" emptyText="38 items resolved today.">
        <div className="table-wrap"><table className="grid"><thead><tr><th>#</th><th>Type</th><th>Claim</th><th>Patient</th><th>Insurer</th><th style={{ textAlign: 'right' }}>Balance</th><th>Deadline</th><th>Score</th><th>Do this</th></tr></thead>
          <tbody>{items.map((c, i) => (
            <tr key={c.q + c.id} className={c.deadlineDays < 7 ? 'pinned' : ''} onClick={() => go(`/claim/${c.q}/${c.id}`)}>
              <td>{i + 1}</td><td><Chip tone={c.kind === 'Unpaid' ? 'neutral' : 'danger'}>{c.kind}</Chip></td><td className="mono">{c.id}</td><td>{c.patient}</td><td>{c.payer}</td>
              <td className="num"><Money v={c.balance} /></td><td><Deadline days={c.deadlineDays} /></td><td>{c.score != null ? <Score value={c.score} /> : <span className="muted">—</span>}</td>
              <td><button className="btn ghost" style={{ padding: 0 }} tabIndex={-1}>{c.what}<ArrowRight size={14} aria-hidden /></button></td>
            </tr>))}</tbody></table></div>
      </Loaded>
    </div>
  );
}

export const ClaimB = ({ queue, id }) => <ClaimDetail key={queue + id} queue={queue} id={id} layout="b" />;
export const ChartB = ({ id }) => <Chart key={id} id={id} layout="b" />;
