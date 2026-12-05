import React, { useEffect, useState } from 'react';
import { ArrowLeft, Lock, PhoneCall, RefreshCw, CheckCircle2, AlertTriangle, FileText, Wrench, ChevronRight, ChevronLeft } from 'lucide-react';
import { useApp, useLoad, fakeApi, Btn, Money, Deadline, Score, DenialCode, Chip, Modal, FieldError, StateBox, money, Kbd } from '../lib.jsx';
import { LINES, DIAGNOSES, TIMELINE, DECISIONS, VALIDATORS } from '../data.js';

const HISTORY = { '16': '18 of 20 were paid after the missing field was added. Median 21 days to payment.', '97': '9 of 14 were paid after adding modifier 59. 5 stayed refused.', '1': 'Deductible refusals are not appealable. 96% were collected from the patient.', '45': 'Contractual refusals are never paid on appeal. Write off.' };
const QUEUE_LABEL = { unpaid: 'Unpaid claims', refused: 'Refused claims', blocked: 'Blocked before sending' };

// S10 Claim detail (unpaid / refused variants) and S8 blocked-claim fix.
// layout 'a' = three columns (290 / fluid / 314). layout 'b' = one column with tabs (A/B test).
export function ClaimDetail({ queue, id, layout = 'a' }) {
  const app = useApp();
  const { db, setDb, lists, go, toast, sim } = app;
  const claim = (db[queue] || []).find(c => c.id === id);
  const list = lists[queue] || [];
  const idx = list.findIndex(c => c.id === id);
  const q = useLoad(() => true, [id]);
  const [tab, setTab] = useState(0);
  const [worked, setWorked] = useState(false);       // unpaid: status checked or call logged
  const [modal, setModal] = useState(null);
  const [btab, setBtab] = useState('summary');       // layout b

  const nextClaim = () => {
    const rest = list.filter(c => c.id !== id);
    const n = rest[Math.min(Math.max(idx, 0), rest.length - 1)];
    return n;
  };
  const resolve = (msg, opts = {}) => {
    const n = nextClaim();
    const prev = { ...claim };
    setDb(d => ({ ...d, [queue]: d[queue].map(c => (c.id === id ? { ...c, done: true, ...(opts.patch || {}) } : c)), resolvedToday: d.resolvedToday + 1, recovered: d.recovered + (opts.recovered || 0) }));
    toast({ text: msg, undo: opts.noUndo ? null : () => { setDb(d => ({ ...d, [queue]: d[queue].map(c => (c.id === id ? prev : c)), resolvedToday: d.resolvedToday - 1 })); go(`/claim/${queue}/${id}`); } });
    go(n ? `/claim/${queue}/${n.id}` : `/${queue}`);
  };
  const canNext = queue !== 'unpaid' || worked;
  const doneNext = () => {
    if (!canNext) { toast({ kind: 'info', text: 'Check the status or log a call before moving on, so the claim has a record of today’s work.' }); return; }
    resolve(`${id} marked worked. Next follow-up in 14 days.`);
  };

  // keyboard: ] next, [ previous, 1 2 3 tabs, Esc back
  useEffect(() => {
    const onKey = e => {
      const tag = (e.target.tagName || '').toLowerCase();
      if (['input', 'textarea', 'select'].includes(tag) || document.querySelector('.scrim')) return;
      if (e.key === ']') { e.preventDefault(); queue === 'unpaid' ? doneNext() : (nextClaim() && go(`/claim/${queue}/${nextClaim().id}`)); }
      if (e.key === '[' && idx > 0) go(`/claim/${queue}/${list[idx - 1].id}`);
      if (['1', '2', '3'].includes(e.key)) setTab(Number(e.key) - 1);
      if (e.key === 'Escape') go(`/${queue}`);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!claim) return <div className="page"><StateBox kind="empty" title="Claim not found" text={`There is no claim ${id} in ${QUEUE_LABEL[queue] || 'this queue'}. It may have been resolved by someone else.`} action="Back to the queue" onAction={() => go(`/${queue}`)} /></div>;
  if (q.loading) return <div className="page" aria-busy="true"><span className="sr-only">Loading claim {id}</span><div className="skel" style={{ width: 300, height: 24, marginBottom: 16 }} />
    <div className="detail">{[290, 600, 314].map(w => <div key={w} className="card col">{[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="skel" style={{ width: `${40 + i * 9}%` }} />)}</div>)}</div></div>;
  if (q.error) return <div className="page"><StateBox kind={sim.offline ? 'offline' : 'error'} title={sim.offline ? 'You are offline' : `Could not load ${id}`} text={sim.offline ? 'This claim was not saved for offline use. Reconnect and try again.' : 'Could not reach the clearinghouse. Try again in a minute.'} action="Try again" onAction={q.retry} /></div>;

  const head = (
    <div style={{ marginBottom: 16 }}>
      <button className="btn ghost" style={{ padding: 0, height: 24 }} onClick={() => go(`/${queue}`)}><ArrowLeft size={14} aria-hidden />{QUEUE_LABEL[queue]}</button>
      <div className="claim-head" style={{ marginTop: 4 }}>
        <h1><span className="mono" style={{ fontSize: 20 }}>{claim.id}</span> · {claim.patient}</h1>
        {queue === 'refused' && <DenialCode group={claim.group} carc={claim.carc} />}
        {queue === 'blocked' && <Chip tone="danger">Blocked</Chip>}
        <Deadline days={claim.deadlineDays} />
        {queue !== 'blocked' && <span>Priority <Score value={claim.score} /></span>}
        <span style={{ marginLeft: 'auto' }} className="muted">{idx + 1} of {list.length} in queue</span>
      </div>
    </div>
  );

  const locked = claim.lockedBy ? <div className="panel warn" role="status" style={{ marginBottom: 16, display: 'flex', gap: 8, alignItems: 'center' }}><Lock size={16} aria-hidden /><b>{claim.lockedBy} has this claim open.</b><span style={{ color: 'var(--text)' }}>You can read it, but actions are paused until they close it.</span></div> : null;

  const summary = (
    <div className="card">
      <h3>Claim</h3>
      <dl className="kv">
        <dt>Insurer</dt><dd>{claim.payer}</dd><dt>Practice</dt><dd>{claim.client}</dd><dt>Service date</dt><dd>{claim.dos}</dd>
        <dt>Balance</dt><dd><Money v={claim.balance} /></dd>
        {claim.age != null && <><dt>Age</dt><dd>{claim.age} days</dd></>}
        <dt>Member ID</dt><dd className="mono">{claim.field === 'memberId' ? (claim.after || claim.before) : 'W884120375'}</dd>
        <dt>Provider</dt><dd>Dr. K. Mensah</dd>
      </dl>
      <h3 style={{ marginTop: 16 }}>Diagnoses</h3>
      <ul style={{ margin: '8px 0 0', paddingLeft: 0, listStyle: 'none' }}>{DIAGNOSES.map(d => <li key={d.code} style={{ marginBottom: 4 }}><span className="chip neutral mono">{d.code}</span> {d.desc}</li>)}</ul>
    </div>
  );

  const lines = (
    <div className="card">
      <h3>Service lines</h3>
      <div className="table-wrap" style={{ marginTop: 8 }}>
        <table className="grid"><thead><tr><th>Code</th><th>Mod</th><th>Description</th><th style={{ textAlign: 'right' }}>Charge</th><th style={{ textAlign: 'right' }}>Allowed</th><th style={{ textAlign: 'right' }}>Paid</th></tr></thead>
          <tbody>{LINES.map(l => {
            const fixMod = claim.field === 'modifier' && ((queue === 'blocked' && l.n === 1) || (queue === 'refused' && l.n === 2));
            const mods = fixMod ? (claim.after || '—') : (l.mods || '—');
            return <tr key={l.n} style={{ cursor: 'default' }}><td className="mono">{l.code}</td><td className="mono" style={fixMod ? { color: 'var(--danger)', fontWeight: 600 } : undefined}>{mods}</td><td>{l.desc}{queue === 'refused' && l.n === 2 && <> <Chip tone="danger">Refused</Chip></>}</td><td className="num"><Money v={l.charge} /></td><td className="num">{l.allowed == null ? <span className="muted">—</span> : <Money v={l.allowed} />}</td><td className="num"><Money v={0} /></td></tr>;
          })}</tbody></table>
      </div>
    </div>
  );

  const history = (
    <div className="card">
      <div className="tabs" role="tablist" aria-label="Claim history">
        {['Timeline', 'Decisions', 'Documents'].map((t, i) => <button key={t} role="tab" aria-selected={tab === i} onClick={() => setTab(i)}>{t} <Kbd k={i + 1} /></button>)}
      </div>
      <div role="tabpanel">
        {tab === 0 && <ol className="timeline">{(claim.log || []).concat(TIMELINE).map((t, i) => <li key={i}><div className="muted" style={{ fontSize: 12 }}>{t.date}</div>{t.text}</li>)}</ol>}
        {tab === 1 && DECISIONS.map(d => <div key={d.type} className="code-card"><div className="code-row"><b>{d.type}</b><span className="mono muted">{d.version}</span></div><p style={{ marginTop: 4 }}>{d.output}</p><p className="muted" style={{ fontSize: 12 }}>Inputs: {d.inputs}</p></div>)}
        {tab === 2 && <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>{['Claim form (837P).pdf', 'Insurer response (277CA).txt', 'Visit note 2026-09-02.pdf'].map(f => <li key={f} style={{ padding: '6px 0', display: 'flex', gap: 8 }}><FileText size={16} aria-hidden />{f}</li>)}</ul>}
      </div>
    </div>
  );

  const actions = queue === 'unpaid' ? <UnpaidPanel claim={claim} worked={worked} setWorked={setWorked} setModal={setModal} />
    : queue === 'refused' ? <RefusedPanel claim={claim} setModal={setModal} />
      : <FixPanel claim={claim} setModal={setModal} />;

  const bar = (
    <div className="actionbar">
      {queue === 'unpaid' && <>
        <Btn kind="primary" onClick={doneNext} aria-disabled={!canNext} disabled={!!claim.lockedBy} title={canNext ? 'Mark worked and open the next claim' : 'Check status or log a call first'}>Done — next claim <Kbd k="]" /></Btn>
        {!canNext && <span className="muted">Check status or log a call first.</span>}
      </>}
      {queue !== 'unpaid' && <span className="muted">Use the panel on the right to fix this claim.</span>}
      <span style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
        <Btn onClick={() => go(`/claim/${queue}/${list[idx - 1]?.id}`)} disabled={idx <= 0}><ChevronLeft size={14} aria-hidden />Previous <Kbd k="[" /></Btn>
        <Btn onClick={() => go(`/${queue}`)}>Back to queue <Kbd k="Esc" /></Btn>
      </span>
    </div>
  );

  return (
    <div className="page" style={{ paddingBottom: 48 }}>
      {head}{locked}
      {layout === 'a' ? (
        <div className="detail">
          <div className="col">{summary}</div>
          <div className="col">{lines}{history}</div>
          <div className="col" style={{ pointerEvents: claim.lockedBy ? 'none' : undefined, opacity: claim.lockedBy ? 0.6 : 1 }} aria-disabled={!!claim.lockedBy}>{actions}</div>
        </div>
      ) : (
        <div style={{ maxWidth: 880 }}>
          <div style={{ marginBottom: 16 }}>{actions}</div>
          <div className="tabs" role="tablist" aria-label="Claim sections">
            {[['summary', 'Summary'], ['lines', 'Service lines'], ['history', 'History']].map(([k, l]) => <button key={k} role="tab" aria-selected={btab === k} onClick={() => setBtab(k)}>{l}</button>)}
          </div>
          {btab === 'summary' && summary}{btab === 'lines' && lines}{btab === 'history' && history}
        </div>
      )}
      {bar}
      {modal && modal.type === 'call' && <LogCall claim={claim} onClose={() => setModal(null)} onSave={entry => { setDb(d => ({ ...d, unpaid: d.unpaid.map(c => (c.id === id ? { ...c, log: [entry, ...(c.log || [])] } : c)) })); setWorked(true); setModal(null); toast({ text: `Call logged on ${id}.` }); }} />}
      {modal && modal.type === 'preview' && <PreviewSend claim={claim} after={modal.after} queue={queue} onClose={() => setModal(null)} onSent={() => { setModal(null); resolve(`${id} sent to ${claim.payer}.`, { patch: { after: modal.after } }); }} />}
      {modal && modal.type === 'override' && <Override claim={claim} onClose={() => setModal(null)} onConfirm={r => { setModal(null); resolve(`${id} sent to ${claim.payer} without the fix. Override reason saved: ${r}.`); }} />}
      {modal && modal.type === 'writeoff' && <ConfirmWriteOff claim={claim} onClose={() => setModal(null)} onConfirm={() => { setModal(null); resolve(`Wrote off ${money(claim.balance)} on ${id}.`, { noUndo: true }); }} />}
      {modal && modal.type === 'bill' && <ConfirmBill claim={claim} onClose={() => setModal(null)} onConfirm={() => { setModal(null); resolve(`${money(claim.balance)} moved to patient billing for ${claim.patient}.`); }} />}
    </div>
  );
}

// -------------------------------------------------------------- right-hand panels
function UnpaidPanel({ claim, worked, setWorked, setModal }) {
  const { sim, toast } = useApp();
  const [st, setSt] = useState({ busy: false, res: null, err: null });
  const check = async () => {
    setSt({ busy: true, res: null, err: null });
    try {
      await fakeApi(sim, null);
      setSt({ busy: false, err: null, res: { status: 'In process', code: 'A2 · 20', text: 'Received and being reviewed. No payment issued yet.', checked: '2026-12-04 09:42' } });
      setWorked(true);
    } catch (e) {
      setSt({ busy: false, res: null, err: sim.offline ? 'You are offline. Status checks need a connection.' : 'Could not reach the clearinghouse. Try again in a minute.' });
    }
  };
  return (
    <>
      <div className="panel accent next-step">
        <h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Wrench size={16} aria-hidden />Next step: {claim.next}</h3>
        <p>{claim.next === 'Call insurer' ? 'The last status check was 14 days ago with no change. Call the insurer and log what they say.' : `No update from ${claim.payer} since ${claim.lastAction.replace('Sent ', '')}. Check the claim status first.`}</p>
      </div>
      <div className="card">
        <Btn kind={claim.next === 'Check status' ? 'primary' : ''} onClick={check} loading={st.busy} style={{ width: '100%', justifyContent: 'center' }}>{!st.busy && <RefreshCw size={14} aria-hidden />}{st.busy ? 'Checking with insurer…' : 'Check status'}</Btn>
        {st.err && <div className="panel danger result" role="alert"><b>Status check failed</b><p>{st.err}</p><Btn style={{ marginTop: 8 }} onClick={check}>Try again</Btn></div>}
        {st.res && <div className="panel success result" role="status"><b style={{ display: 'flex', gap: 6, alignItems: 'center' }}><CheckCircle2 size={16} aria-hidden />{st.res.status}</b><p>{st.res.text}</p><p className="muted" style={{ fontSize: 12 }}>Code {st.res.code} · checked {st.res.checked}</p></div>}
        <Btn kind={claim.next === 'Call insurer' ? 'primary' : ''} style={{ width: '100%', justifyContent: 'center', marginTop: 12 }} onClick={() => setModal({ type: 'call' })}><PhoneCall size={14} aria-hidden />Log a call</Btn>
      </div>
      <div className="card"><h3>Last action</h3><p style={{ marginTop: 4 }}>{claim.lastAction}</p>{worked && <p style={{ marginTop: 8, color: 'var(--success)', fontWeight: 600 }}>Today’s work recorded. Press <Kbd k="]" /> for the next claim.</p>}</div>
    </>
  );
}

function FieldFix({ claim, onPreview, cta }) {
  const v = VALIDATORS[claim.field];
  const [val, setVal] = useState(claim.after || '');
  const [err, setErr] = useState('');
  const [touched, setTouched] = useState(false);
  const check = x => (!x.trim() ? `Enter the ${claim.fieldLabel.toLowerCase()}.` : !v.re.test(x.trim().toUpperCase()) ? v.msg : '');
  const go = () => { const e = check(val); setErr(e); setTouched(true); if (e) { document.getElementById('fix-field')?.focus(); return; } onPreview(val.trim().toUpperCase()); };
  return (
    <div className="card">
      <div className="field" style={{ marginBottom: 8 }}>
        <label htmlFor="fix-field">{claim.fieldLabel}</label>
        {claim.before && <span className="helper">Current value: <span className="mono" style={{ color: 'var(--danger)' }}>{claim.before}</span></span>}
        <input id="fix-field" className={`input mono${err ? ' err' : val ? ' changed' : ''}`} value={val} onChange={e => { setVal(e.target.value); if (touched) setErr(check(e.target.value)); }} onBlur={() => { if (val) { setTouched(true); setErr(check(val)); } }}
          onKeyDown={e => e.key === 'Enter' && go()} aria-invalid={!!err} aria-describedby="fix-hint fix-err" placeholder={claim.field === 'memberId' ? 'W123456789' : claim.field === 'priorAuth' ? 'PA00000000' : claim.field === 'referringNpi' ? '10 digits' : '25'} autoComplete="off" />
        <span className="helper" id="fix-hint">{claim.hint}</span>
        <FieldError id="fix-err">{err}</FieldError>
      </div>
      <Btn kind="primary" onClick={go} style={{ width: '100%', justifyContent: 'center' }}>{cta}<ChevronRight size={14} aria-hidden /></Btn>
    </div>
  );
}

function FixPanel({ claim, setModal }) {
  return (
    <>
      <div className="panel danger" role="note">
        <h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><AlertTriangle size={16} aria-hidden />What is wrong</h3>
        <p>{claim.problem}</p>
        <p className="mono muted" style={{ fontSize: 12, marginTop: 6 }}>Rule {claim.rule}</p>
      </div>
      <FieldFix claim={claim} cta="Preview change" onPreview={after => setModal({ type: 'preview', after })} />
      <p className="muted" style={{ fontSize: 12 }}>Nothing is sent until you confirm on the next step.</p>
      <button className="btn ghost" style={{ justifyContent: 'flex-start', padding: 0 }} onClick={() => setModal({ type: 'override' })}>The rule is wrong for this claim — send anyway…</button>
    </>
  );
}

function RefusedPanel({ claim, setModal }) {
  return (
    <>
      <div className="panel danger" role="note">
        <h3 style={{ display: 'flex', gap: 8, alignItems: 'center' }}><AlertTriangle size={16} aria-hidden />Why the insurer refused</h3>
        <p><DenialCode group={claim.group} carc={claim.carc} /> {claim.reason}</p>
        <p className="muted" style={{ fontSize: 12, marginTop: 6 }}>Category: {claim.category} · Preventable: {claim.field ? 'Yes' : 'No'}</p>
      </div>
      <div className="card"><h3>Similar refusals</h3><p style={{ marginTop: 4 }}>{HISTORY[claim.carc]}</p><p className="muted" style={{ fontSize: 12 }}>{claim.group}-{claim.carc} at {claim.payer}, last 12 months</p></div>
      <div className="panel accent"><h3>Suggested action: {claim.action}</h3>
        <p>{claim.action === 'Write off' ? 'The insurer paid the contracted amount. The rest cannot be billed to anyone.' : claim.action === 'Bill patient' ? 'The insurer applied this amount to the patient’s deductible. Send it to patient billing.' : 'Fix the field below and send a corrected claim.'}</p></div>
      {claim.field && <FieldFix claim={claim} cta="Preview corrected claim" onPreview={after => setModal({ type: 'preview', after })} />}
      {claim.action === 'Bill patient' && <Btn kind="primary" onClick={() => setModal({ type: 'bill' })}>Move to patient billing</Btn>}
      {claim.action === 'Write off' && <Btn kind="danger" onClick={() => setModal({ type: 'writeoff' })}>Write off {money(claim.balance)}</Btn>}
      {claim.action !== 'Write off' && <button className="btn ghost" style={{ justifyContent: 'flex-start', padding: 0 }} onClick={() => setModal({ type: 'writeoff' })}>Write off instead…</button>}
    </>
  );
}

// -------------------------------------------------------------- modals
function LogCall({ claim, onClose, onSave }) {
  const [f, setF] = useState({ who: '', ref: '', outcome: '', follow: '2026-12-18', note: '' });
  const [errs, setErrs] = useState({});
  const save = () => {
    const e = {};
    if (!f.who.trim()) e.who = 'Enter who you spoke to.';
    if (!/^[A-Z0-9-]{6,20}$/i.test(f.ref.trim())) e.ref = 'Enter the call reference the insurer gave you (6 to 20 letters or digits).';
    if (!f.outcome) e.outcome = 'Choose what the insurer said.';
    if (!f.follow || f.follow <= '2026-12-04') e.follow = 'Choose a follow-up date after today.';
    setErrs(e);
    if (Object.keys(e).length) { document.getElementById('call-' + Object.keys(e)[0])?.focus(); return; }
    onSave({ date: '2026-12-04', text: `Call with ${claim.payer} (${f.who}, ref ${f.ref.toUpperCase()}): ${f.outcome}. Follow up ${f.follow}.` });
  };
  const fld = (k, label, input) => <div className="field">{React.cloneElement(<label htmlFor={'call-' + k}>{label}</label>)}{input}<FieldError id={`call-${k}-err`}>{errs[k]}</FieldError></div>;
  const p = k => ({ id: 'call-' + k, value: f[k], onChange: e => setF({ ...f, [k]: e.target.value }), 'aria-invalid': !!errs[k], 'aria-describedby': errs[k] ? `call-${k}-err` : undefined, className: `input${errs[k] ? ' err' : ''}` });
  return (
    <Modal title={`Log a call — ${claim.id}`} onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" onClick={save}>Save call</Btn></>}>
      <p className="muted" style={{ marginBottom: 16 }}>{claim.payer} provider line · {claim.patient}</p>
      {fld('who', 'Who did you speak to?', <input {...p('who')} placeholder="First name or agent ID" />)}
      {fld('ref', 'Call reference number', <input {...p('ref')} className={p('ref').className + ' mono'} placeholder="e.g. AET-55120934" />)}
      {fld('outcome', 'What did they say?', <select {...p('outcome')}><option value="">Choose…</option><option>Claim is in process, no action needed</option><option>Claim was never received, resubmit</option><option>More information requested</option><option>Payment issued, check posted</option></select>)}
      {fld('follow', 'Follow up on', <input type="date" {...p('follow')} min="2026-12-05" />)}
      <div className="field"><label htmlFor="call-note">Notes (optional)</label><textarea id="call-note" className="input" value={f.note} onChange={e => setF({ ...f, note: e.target.value })} /></div>
    </Modal>
  );
}

function PreviewSend({ claim, after, queue, onClose, onSent }) {
  const { sim } = useApp();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const send = async () => {
    setBusy(true); setErr('');
    try { await fakeApi(sim, null); onSent(); } catch { setErr(sim.offline ? 'You are offline. The corrected claim is saved and will be sent when you reconnect.' : 'Could not reach the clearinghouse. Try again in a minute. Your change is kept.'); setBusy(false); }
  };
  return (
    <Modal title={queue === 'refused' ? 'Send the corrected claim?' : 'Send this claim again?'} onClose={onClose}
      footer={<><Btn onClick={onClose}>Edit again</Btn><Btn kind="primary" onClick={send} loading={busy}>{busy ? 'Sending…' : `Send to ${claim.payer}`}</Btn></>}>
      <p>One field changes. Everything else on the claim stays the same.</p>
      <table className="diff"><thead><tr><th>Field</th><th>Before</th><th>After</th></tr></thead>
        <tbody><tr><td>{claim.fieldLabel}</td><td className="before mono">{claim.before || '(empty)'}</td><td className="after mono">{after}</td></tr></tbody></table>
      <p className="muted" style={{ marginTop: 12 }}>DenialGuard re-ran the {claim.payer} rules on the corrected claim: all passed.</p>
      {err && <div className="panel danger" role="alert" style={{ marginTop: 12 }}>{err}</div>}
    </Modal>
  );
}

function ConfirmWriteOff({ claim, onClose, onConfirm }) {
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  return (
    <Modal title={`Write off ${money(claim.balance)} on ${claim.id}?`} onClose={onClose}
      footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="danger" onClick={() => (reason ? onConfirm() : setErr('Choose a reason. It is kept in the audit log.'))}>Write off {money(claim.balance)}</Btn></>}>
      <div className="panel danger" style={{ marginBottom: 16 }}><b>This cannot be undone.</b><p>The balance is removed from the practice’s receivables and cannot be billed later.</p></div>
      <div className="field"><label htmlFor="wo-reason">Reason</label>
        <select id="wo-reason" className={`input${err ? ' err' : ''}`} value={reason} onChange={e => { setReason(e.target.value); setErr(''); }} aria-describedby="wo-err" aria-invalid={!!err}>
          <option value="">Choose…</option><option>Contractual adjustment</option><option>Past filing deadline</option><option>Small balance under policy limit</option></select>
        <FieldError id="wo-err">{err}</FieldError></div>
    </Modal>
  );
}

function ConfirmBill({ claim, onClose, onConfirm }) {
  return (
    <Modal title={`Move ${money(claim.balance)} to patient billing?`} onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" onClick={onConfirm}>Move to patient billing</Btn></>}>
      <p>{claim.patient} will get a statement for {money(claim.balance)} in the next billing run (Monday). You can undo this until then.</p>
    </Modal>
  );
}

function Override({ claim, onClose, onConfirm }) {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const ok = () => { if (!reason) return setErr('Choose a reason. It is sent to the rules team and kept in the audit log.'); if (reason === 'Other' && note.trim().length < 10) return setErr('Describe the reason in at least 10 characters.'); onConfirm(reason === 'Other' ? note.trim() : reason); };
  return (
    <Modal title={`Send ${claim.id} without fixing it?`} onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="danger" onClick={ok}>Send anyway</Btn></>}>
      <div className="panel warn" style={{ marginBottom: 16 }}><b>{claim.payer} will probably refuse this claim.</b><p>Rule {claim.rule} found: {claim.problem.toLowerCase()}.</p></div>
      <div className="field"><label htmlFor="ov-reason">Why is the rule wrong here?</label>
        <select id="ov-reason" className={`input${err ? ' err' : ''}`} value={reason} onChange={e => { setReason(e.target.value); setErr(''); }} aria-invalid={!!err} aria-describedby="ov-err">
          <option value="">Choose…</option><option>Insurer confirmed by phone the value is correct</option><option>Rule is out of date</option><option>Patient has a special plan</option><option>Other</option></select></div>
      {reason === 'Other' && <div className="field"><label htmlFor="ov-note">Describe the reason</label><input id="ov-note" className="input" value={note} onChange={e => setNote(e.target.value)} /></div>}
      <FieldError id="ov-err">{err}</FieldError>
    </Modal>
  );
}
