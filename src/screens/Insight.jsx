import React, { useState } from 'react';
import { Download, Plus, FlaskConical, AlertTriangle, TrendingDown, TrendingUp } from 'lucide-react';
import { useApp, useLoad, fakeApi, Btn, Chip, Modal, FieldError, StateBox, SkeletonTable, money } from '../lib.jsx';
import { REPORT, PAYERS } from '../data.js';

// S11 Reports
export function Reports() {
  const { sim, toast } = useApp();
  const [seg, setSeg] = useState('insurer');
  const [range, setRange] = useState('30');
  const q = useLoad(() => REPORT, [range]);
  const rows = q.data ? (seg === 'insurer' ? q.data.byInsurer : q.data.byClient) : [];
  const max = Math.max(...rows.map(r => r.rate), 1);
  const csv = () => {
    const body = 'segment,denial_rate_percent\n' + rows.map(r => `"${r.name}",${r.rate}`).join('\n');
    const url = URL.createObjectURL(new Blob([body], { type: 'text/csv' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `denial-rate-by-${seg}-last-${range}-days.csv` });
    a.click(); URL.revokeObjectURL(url);
    toast({ text: `Downloaded denial rate by ${seg} (${rows.length} rows).` });
  };
  const kpis = q.data ? [
    { l: 'Days in AR', v: q.data.daysInAR.toFixed(1), d: '−2.1 vs last period', good: true },
    { l: 'Denial rate', v: q.data.denialRate.toFixed(1) + '%', d: '−0.8 pts vs last period', good: true },
    { l: 'Recovered', v: money(q.data.recovered), d: '+$6,140.00 vs last period', good: true, up: true },
    { l: 'Past SLA', v: String(q.data.slaBreaches), d: '+3 vs last period', good: false, up: true },
    { l: 'Queue depth', v: String(q.data.queueDepth), d: '−11 vs last period', good: true },
  ] : [];
  return (
    <div className="page">
      <div className="page-head"><div className="grow"><h1>Reports</h1><p className="muted">How the practices are doing. Synthetic data.</p></div>
        <label className="sr-only" htmlFor="range">Date range</label>
        <select id="range" className="input" style={{ width: 160 }} value={range} onChange={e => setRange(e.target.value)}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select>
        <Btn onClick={csv} disabled={!q.data}><Download size={14} aria-hidden />Download CSV</Btn></div>
      {q.loading ? <><div className="kpis">{[1, 2, 3, 4].map(i => <div key={i} className="card kpi"><div className="skel" style={{ width: 80 }} /><div className="skel" style={{ width: 120, height: 24, marginTop: 8 }} /></div>)}</div><SkeletonTable cols={3} rows={5} label="Loading report" /></>
        : q.error ? <StateBox kind={sim.offline ? 'offline' : 'error'} title="Could not load the report" text="The reporting server did not respond. Try again in a minute." action="Try again" onAction={q.retry} />
          : <>
            <div className="kpis">{kpis.map(k => (
              <div key={k.l} className="card kpi"><div className="muted">{k.l}</div><div className="v">{k.v}</div>
                <div style={{ color: k.good ? 'var(--success)' : 'var(--danger)', fontSize: 12, display: 'flex', gap: 4, alignItems: 'center' }}>{k.up ? <TrendingUp size={12} aria-hidden /> : <TrendingDown size={12} aria-hidden />}{k.d}{k.good ? ' (better)' : ' (worse)'}</div></div>))}</div>
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center' }}><h2 style={{ flex: 1 }}>Denial rate by {seg === 'insurer' ? 'insurer' : 'practice'}</h2>
                <div className="segmented" role="group" aria-label="Segment by"><button aria-pressed={seg === 'insurer'} onClick={() => setSeg('insurer')}>Insurer</button><button aria-pressed={seg === 'client'} onClick={() => setSeg('client')}>Practice</button></div></div>
              <div className="bars" role="table" aria-label={`Denial rate by ${seg}`}>
                {rows.map((r, i) => (
                  <div className="bar-row" role="row" key={r.name}><span role="cell">{r.name}{i === 0 && <Chip tone="danger"> Highest</Chip>}</span>
                    <div role="cell" aria-hidden><div className={`bar${i === 0 ? ' top' : ''}`} style={{ width: `${(r.rate / max) * 100}%` }} /></div>
                    <span role="cell" className="num">{r.rate.toFixed(1)}%</span></div>))}
              </div>
              <p className="muted" style={{ marginTop: 12 }}>Target: under 8%. {rows.filter(r => r.rate > 8).length} of {rows.length} above target.</p>
            </div>
          </>}
    </div>
  );
}

// S12 Payer rules
const daysSince = iso => Math.round((new Date('2026-12-04') - new Date(iso)) / 86400000);

export function PayerRules() {
  const { db, setDb, sim, toast } = useApp();
  const q = useLoad(() => true);
  const [running, setRunning] = useState(null);
  const [creating, setCreating] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const upd = (id, patch) => setDb(d => ({ ...d, rules: d.rules.map(r => (r.id === id ? { ...r, ...patch } : r)) }));
  const backtest = async r => {
    setRunning(r.id);
    try {
      await fakeApi({ ...sim, net: sim.net === 'normal' ? 'slow' : sim.net }, null);
      upd(r.id, { backtest: { fp: r.id === 'R-133' ? 6.2 : 1.4, wouldCatch: r.id === 'R-133' ? 58 : 19 } });
      toast({ text: `Backtest finished for ${r.id}: would have caught ${r.id === 'R-133' ? 58 : 19} claims in the last 90 days.` });
    } catch { toast({ kind: 'error', text: `Backtest for ${r.id} failed. Could not reach the claims archive. Try again in a minute.` }); }
    setRunning(null);
  };
  return (
    <div className="page">
      <div className="page-head"><div className="grow"><h1>Payer rules</h1><p className="muted">Checks DenialGuard runs before a claim is sent. A rule must pass a backtest before it can go live.</p></div>
        <Btn kind="primary" onClick={() => setCreating(true)}><Plus size={14} aria-hidden />New rule</Btn></div>
      {q.loading ? <SkeletonTable cols={7} rows={5} label="Loading rules" /> : q.error ? <StateBox kind={sim.offline ? 'offline' : 'error'} title="Could not load payer rules" text="The rules server did not respond." action="Try again" onAction={q.retry} /> : (
        <div className="table-wrap"><table className="grid"><thead><tr><th>Rule</th><th>Name</th><th>Insurer</th><th>Status</th><th>Last verified</th><th style={{ textAlign: 'right' }}>Caught (30d)</th><th>Backtest</th><th style={{ width: 230 }}>Actions</th></tr></thead>
          <tbody>{db.rules.map(r => {
            const stale = daysSince(r.verified) > 90;
            return (
              <tr key={r.id} style={{ cursor: 'default' }}>
                <td className="mono">{r.id}</td><td>{r.name}</td><td>{r.payer}</td>
                <td><Chip tone={r.status === 'Active' ? 'success' : 'neutral'}>{r.status}</Chip></td>
                <td>{r.verified}{stale && <> <Chip tone="warn" icon={<AlertTriangle size={11} aria-hidden />}>Check: {daysSince(r.verified)} days old</Chip></>}</td>
                <td className="num">{r.caught}</td>
                <td>{r.backtest ? <span>{r.backtest.wouldCatch != null ? `${r.backtest.wouldCatch} caught · ` : ''}{r.backtest.fp}% false alarms</span> : <span className="muted">Not run</span>}</td>
                <td><div style={{ display: 'flex', gap: 8 }}>
                  {r.status === 'Draft' ? <>
                    <Btn onClick={() => backtest(r)} loading={running === r.id}>{running !== r.id && <FlaskConical size={14} aria-hidden />}{running === r.id ? 'Running…' : 'Run backtest'}</Btn>
                    <Btn kind="primary" disabled={!r.backtest} disabledReason="Run a backtest before activating this rule." onClick={() => setConfirm(r)}>Activate</Btn>
                  </> : <Btn onClick={() => { upd(r.id, { status: 'Draft' }); toast({ text: `${r.id} turned off. Claims are no longer checked against it.`, undo: () => upd(r.id, { status: 'Active' }) }); }}>Turn off</Btn>}
                </div></td>
              </tr>);
          })}</tbody></table>
          <div className="table-foot">{db.rules.filter(r => r.status === 'Active').length} active · {db.rules.filter(r => daysSince(r.verified) > 90).length} need re-checking against the insurer’s manual</div></div>
      )}
      {confirm && <Modal title={`Activate ${confirm.id}?`} onClose={() => setConfirm(null)} footer={<><Btn onClick={() => setConfirm(null)}>Cancel</Btn><Btn kind="primary" onClick={() => { upd(confirm.id, { status: 'Active' }); toast({ text: `${confirm.id} is live for every ${confirm.payer} claim.`, undo: () => upd(confirm.id, { status: 'Draft' }) }); setConfirm(null); }}>Activate rule</Btn></>}>
        <p>From now on every {confirm.payer} claim is checked against “{confirm.name}”. Claims that fail are blocked before sending.</p>
        <p style={{ marginTop: 8 }}>Backtest: {confirm.backtest.wouldCatch} claims would have been caught, {confirm.backtest.fp}% false alarms.</p>
        {confirm.backtest.fp > 5 && <div className="panel warn" style={{ marginTop: 12 }}><b>High false-alarm rate</b><p>More than 5% of good claims would be blocked. Consider narrowing the rule first.</p></div>}
      </Modal>}
      {creating && <NewRule onClose={() => setCreating(false)} onSave={r => { setDb(d => ({ ...d, rules: [...d.rules, r] })); setCreating(false); toast({ text: `${r.id} saved as a draft. Run a backtest before activating it.` }); }} nextId={`R-${134 + db.rules.length - 5}`} />}
    </div>
  );
}

function NewRule({ onClose, onSave, nextId }) {
  const [f, setF] = useState({ name: '', payer: '', field: '', check: '', source: '' });
  const [e, setE] = useState({});
  const p = k => ({ id: 'nr-' + k, value: f[k], onChange: ev => setF({ ...f, [k]: ev.target.value }), className: `input${e[k] ? ' err' : ''}`, 'aria-invalid': !!e[k], 'aria-describedby': `nr-${k}-err` });
  const save = () => {
    const er = {};
    if (f.name.trim().length < 8) er.name = 'Give the rule a clear name (at least 8 characters).';
    if (!f.payer) er.payer = 'Choose the insurer this rule applies to.';
    if (!f.field) er.field = 'Choose the claim field to check.';
    if (!f.check.trim()) er.check = 'Describe the check, e.g. “must be present” or “format W + 9 digits”.';
    if (!/^https?:\/\/\S+$/.test(f.source.trim())) er.source = 'Paste a link to the insurer’s policy page so the rule can be re-verified.';
    setE(er);
    if (Object.keys(er).length) { document.getElementById('nr-' + Object.keys(er)[0])?.focus(); return; }
    onSave({ id: nextId, name: f.name.trim(), payer: f.payer, status: 'Draft', verified: '2026-12-04', caught: 0, backtest: null });
  };
  const fld = (k, label, input) => <div className="field"><label htmlFor={'nr-' + k}>{label}</label>{input}<FieldError id={`nr-${k}-err`}>{e[k]}</FieldError></div>;
  return (
    <Modal title="New payer rule" onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" onClick={save}>Save as draft</Btn></>}>
      {fld('name', 'Rule name', <input {...p('name')} placeholder="e.g. Modifier 59 on same-day injection" />)}
      {fld('payer', 'Insurer', <select {...p('payer')}><option value="">Choose…</option>{PAYERS.map(x => <option key={x}>{x}</option>)}</select>)}
      {fld('field', 'Claim field', <select {...p('field')}><option value="">Choose…</option><option>Member ID</option><option>Modifier</option><option>Prior authorisation number</option><option>Referring provider NPI</option><option>Service date</option></select>)}
      {fld('check', 'Check', <input {...p('check')} />)}
      {fld('source', 'Insurer policy link', <input {...p('source')} placeholder="https://" />)}
      <p className="muted">New rules start as drafts. Nothing is blocked until the rule is backtested and activated.</p>
    </Modal>
  );
}
