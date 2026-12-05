import React from 'react';
import { ArrowRight, FileWarning, Ban, FileCode2, Clock4 } from 'lucide-react';
import { useApp, useLoad, Btn, Money, Deadline, Score, Chip, money, StateBox } from '../lib.jsx';

// S4 My work — version A: one big "Start next claim" card + four queue cards.
export function Home() {
  const { lists, go, user, db } = useApp();
  const q = useLoad(() => true);
  const next = lists.unpaid[0];
  const first = user.name.split(' ')[0];
  const cards = [
    { key: 'unpaid', icon: Clock4, label: 'Unpaid claims', n: lists.unpaid.length, sub: `${lists.unpaid.filter(c => c.deadlineDays < 7).length} due within 7 days`, tone: 'danger' },
    { key: 'refused', icon: FileWarning, label: 'Refused claims', n: lists.refused.length, sub: money(lists.refused.reduce((s, c) => s + c.balance, 0)) + ' to recover' },
    { key: 'coding', icon: FileCode2, label: 'Coding review', n: lists.charts.length, sub: `${lists.charts.reduce((s, c) => s + c.flags, 0)} passage flagged` },
    { key: 'blocked', icon: Ban, label: 'Blocked before sending', n: lists.blocked.length, sub: 'Fix and send again' },
  ];
  return (
    <div className="page">
      <div className="page-head"><div className="grow"><h1>Good morning, {first}</h1><p className="muted">Friday 4 December 2026</p></div></div>
      {q.loading ? <div className="next-card" aria-busy="true"><div><div className="skel" style={{ width: 200, height: 16 }} /><div className="skel" style={{ width: 420, marginTop: 12 }} /></div><div className="skel" style={{ width: 160, height: 40 }} /></div>
        : q.error ? <StateBox kind="error" title="Could not load your work" text="The server did not respond. Nothing was lost." action="Try again" onAction={q.retry} />
          : next ? (
            <section className="next-card" aria-labelledby="next-h">
              <div>
                <h2 id="next-h">Start with this claim</h2>
                <dl>
                  <dt>Claim</dt><dt>Patient</dt><dt>Insurer</dt><dt>Balance</dt><dt>Deadline</dt>
                  <dd className="mono">{next.id}</dd><dd>{next.patient}</dd><dd>{next.payer}</dd><dd><Money v={next.balance} /></dd><dd><Deadline days={next.deadlineDays} /></dd>
                </dl>
                <p className="muted" style={{ marginTop: 8 }}>Why first: closest to its filing deadline, priority score <Score value={next.score} /></p>
              </div>
              <Btn kind="primary lg" onClick={() => go(`/claim/unpaid/${next.id}`)}>Start next claim <ArrowRight size={16} aria-hidden /></Btn>
            </section>
          ) : <StateBox kind="done" title="Queue clear" text={`${db.resolvedToday} items resolved today. New claims arrive at 2 pm.`} />}
      <h2 style={{ margin: '8px 0 12px' }}>Your queues</h2>
      <div className="queue-cards">
        {cards.map(c => (
          <button key={c.key} className="card qcard" style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => go('/' + c.key)} aria-label={`${c.label}: ${c.n} open. ${c.sub}`}>
            <h3><c.icon size={20} aria-hidden color="var(--accent)" />{c.label}</h3>
            <div className="big">{q.loading ? '–' : c.n}</div>
            <div className={c.tone === 'danger' && c.n ? '' : 'muted'} style={c.tone === 'danger' ? { color: 'var(--danger)', fontWeight: 600 } : undefined}>{c.sub}</div>
          </button>
        ))}
      </div>
      <div className="progress-foot"><span>Resolved today: <b>{db.resolvedToday}</b></span><span>Recovered today: <b>{money(db.recovered)}</b></span></div>
    </div>
  );
}
