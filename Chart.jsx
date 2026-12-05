import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Pencil, X, AlertTriangle, ChevronDown, ChevronUp, Undo2 } from 'lucide-react';
import { useApp, useLoad, Btn, Chip, Modal, FieldError, StateBox, Kbd } from '../lib.jsx';

const CITE_LABEL = { cited: 'Supports a code', low: 'Needs review — note does not clearly justify this code', flagged: 'Copied from an earlier note' };
const CODE_RE = /^([A-TV-Z]\d{2}(\.[0-9A-Z]{1,4})?|\d{5})$/;

// S7.1 Chart — check suggested codes. layout 'a' = 55/45 split; 'b' = stacked, note collapsed (A/B test).
export function Chart({ id, layout = 'a' }) {
  const { db, setDb, lists, go, toast, sim } = useApp();
  const chart = db.charts.find(c => c.id === id);
  const q = useLoad(() => true, [id]);
  const [dec, setDec] = useState({});          // codeId -> {status:'accepted'|'changed'|'rejected', to, reason}
  const [hl, setHl] = useState(null);
  const [edit, setEdit] = useState(null);      // {id, mode:'change'|'reject'}
  const [confirm, setConfirm] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const noteRef = useRef(null);

  useEffect(() => {
    const onKey = e => {
      if (document.querySelector('.scrim')) return;
      if (e.key === 'Escape' && !edit) go('/coding');
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const card = document.activeElement?.closest?.('[data-code]');
        if (card) { e.preventDefault(); accept(card.dataset.code); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!chart) return <div className="page"><StateBox kind="empty" title="Chart not found" text={`Chart ${id} is not waiting for review.`} action="Back to coding review" onAction={() => go('/coding')} /></div>;
  if (q.loading) return <div className="page" aria-busy="true"><div className="skel" style={{ width: 280, height: 24, marginBottom: 16 }} /><div className="split"><div className="card">{[1, 2, 3, 4, 5].map(i => <div key={i} className="skel" style={{ height: 40, marginBottom: 8 }} />)}</div><div className="card">{[1, 2, 3].map(i => <div key={i} className="skel" style={{ height: 80, marginBottom: 8 }} />)}</div></div></div>;
  if (q.error) return <div className="page"><StateBox kind={sim.offline ? 'offline' : 'error'} title={`Could not load chart ${id}`} text="The note server did not respond. No decisions were lost." action="Try again" onAction={q.retry} /></div>;

  const decided = chart.codes.filter(c => dec[c.id]).length;
  const all = decided === chart.codes.length;
  const flagged = chart.note.filter(p => p.cite === 'flagged');

  function accept(cid) { setDec(d => ({ ...d, [cid]: { status: 'accepted' } })); focusNext(cid); }
  function focusNext(cid) {
    const i = chart.codes.findIndex(c => c.id === cid);
    const n = chart.codes.slice(i + 1).find(c => !dec[c.id]);
    setTimeout(() => document.querySelector(`[data-code="${n ? n.id : ''}"] button`)?.focus() || document.getElementById('submit-codes')?.focus(), 0);
  }
  const showSource = src => {
    setHl(src); setNoteOpen(true);
    setTimeout(() => noteRef.current?.querySelector(`[data-p="${src}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 0);
  };
  const submit = () => {
    setConfirm(false);
    setDb(d => ({ ...d, charts: d.charts.map(c => (c.id === id ? { ...c, done: true } : c)), resolvedToday: d.resolvedToday + 1 }));
    const rest = lists.charts.filter(c => c.id !== id);
    toast({ text: `${chart.codes.length} codes saved for ${id}. Sent to billing.` });
    go(rest[0] ? `/chart/${rest[0].id}` : '/coding');
  };

  const note = (
    <section className="card note" ref={noteRef} aria-labelledby="note-h">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <h2 id="note-h" style={{ flex: 1 }}>Visit note</h2>
        {layout === 'b' && <Btn kind="ghost" onClick={() => setNoteOpen(o => !o)} aria-expanded={noteOpen}>{noteOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}{noteOpen ? 'Hide note' : 'Show note'}</Btn>}
      </div>
      <p className="muted" style={{ margin: '4px 0 12px' }}>{chart.provider} · {chart.dos} · {chart.type}</p>
      {(layout === 'a' || noteOpen) && <>
        <div style={{ display: 'flex', gap: 12, marginBottom: 12, flexWrap: 'wrap', fontSize: 12 }}>
          <span><span className="chip accent">Blue</span> supports a code</span><span><span className="chip warn">Amber</span> needs review</span><span><span className="chip danger">Red</span> copied text</span>
        </div>
        {chart.note.map(p => (
          <p key={p.id} data-p={p.id} className={`${p.cite || ''}${hl === p.id ? ' hl' : ''}`}>
            {p.cite && <span className="tag" style={{ color: p.cite === 'flagged' ? 'var(--danger)' : p.cite === 'low' ? 'var(--warn)' : 'var(--accent)' }}>{CITE_LABEL[p.cite]}:</span>}{p.text}
          </p>
        ))}
      </>}
    </section>
  );

  const codes = (
    <section aria-labelledby="codes-h">
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
        <h2 id="codes-h" style={{ flex: 1 }}>Suggested codes</h2>
        <span className="muted" aria-live="polite">{decided} of {chart.codes.length} decided</span>
      </div>
      {flagged.length > 0 && <div className="panel danger" style={{ marginBottom: 12 }}><b style={{ display: 'flex', gap: 6, alignItems: 'center' }}><AlertTriangle size={14} aria-hidden />{flagged.length} passage looks copied from an earlier visit</b><p>Check that the exam really supports the visit level before you accept 99214.</p></div>}
      {chart.codes.map(c => {
        const d = dec[c.id];
        return (
          <div key={c.id} className={`code-card${d ? ' done' : ''}`} data-code={c.id}>
            <div className="code-row">
              <span className="chip neutral mono" style={{ fontSize: 13, height: 24 }}>{d?.status === 'changed' ? <><s style={{ opacity: .6 }}>{c.code}</s>&nbsp;{d.to}</> : c.code}</span>
              <span className="muted">{c.kind}</span>
              <span style={{ marginLeft: 'auto' }}><Chip tone={c.confidence === 'High' ? 'success' : 'warn'}>{c.confidence} confidence</Chip></span>
            </div>
            <p style={{ marginTop: 6 }}>{c.desc}</p>
            <button className="btn ghost" style={{ padding: 0, height: 24, fontSize: 12 }} onClick={() => showSource(c.source)}>Show where this comes from in the note</button>
            {d ? (
              <div className="code-row" style={{ marginTop: 8 }}>
                <Chip tone={d.status === 'rejected' ? 'danger' : d.status === 'changed' ? 'accent' : 'success'} icon={d.status === 'rejected' ? <X size={12} /> : <Check size={12} />}>{d.status === 'accepted' ? 'Accepted' : d.status === 'changed' ? `Changed to ${d.to}` : 'Rejected'}</Chip>
                {d.reason && <span className="muted" style={{ fontSize: 12 }}>“{d.reason}”</span>}
                <button className="btn ghost" style={{ marginLeft: 'auto', height: 24 }} onClick={() => setDec(x => { const y = { ...x }; delete y[c.id]; return y; })}><Undo2 size={12} aria-hidden />Undo</button>
              </div>
            ) : edit && edit.id === c.id ? (
              <DecisionForm mode={edit.mode} code={c} onCancel={() => setEdit(null)} onSave={v => { setDec(x => ({ ...x, [c.id]: v })); setEdit(null); focusNext(c.id); }} />
            ) : (
              <div className="code-actions">
                <Btn kind="primary" onClick={() => accept(c.id)} aria-label={`Accept ${c.code}`}><Check size={14} aria-hidden />Accept</Btn>
                <Btn onClick={() => setEdit({ id: c.id, mode: 'change' })} aria-label={`Change ${c.code}`}><Pencil size={14} aria-hidden />Change</Btn>
                <Btn onClick={() => setEdit({ id: c.id, mode: 'reject' })} aria-label={`Reject ${c.code}`}><X size={14} aria-hidden />Reject</Btn>
              </div>
            )}
          </div>
        );
      })}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 4 }}>
        <Btn id="submit-codes" kind="primary lg" disabled={!all} onClick={() => setConfirm(true)} title={all ? '' : 'Decide every code first'}>Save codes and send to billing</Btn>
        {!all && <span className="muted">Decide every code first ({chart.codes.length - decided} left). There is no “accept all”.</span>}
      </div>
    </section>
  );

  return (
    <div className="page">
      <button className="btn ghost" style={{ padding: 0, height: 24 }} onClick={() => go('/coding')}><ArrowLeft size={14} aria-hidden />Coding review</button>
      <div className="claim-head" style={{ margin: '4px 0 16px' }}><h1><span className="mono" style={{ fontSize: 20 }}>{chart.id}</span> · {chart.patient}</h1>
        <span className="muted" style={{ marginLeft: 'auto' }}><Kbd k="Ctrl+Enter" /> accept focused code · <Kbd k="Tab" /> next</span></div>
      {layout === 'a' ? <div className="split">{note}<div>{codes}</div></div> : <div style={{ maxWidth: 880, display: 'flex', flexDirection: 'column', gap: 16 }}>{codes}{note}</div>}
      {confirm && (
        <Modal title={`Save ${chart.codes.length} codes for ${chart.id}?`} onClose={() => setConfirm(false)} footer={<><Btn onClick={() => setConfirm(false)}>Go back</Btn><Btn kind="primary" onClick={submit}>Save and send</Btn></>}>
          <table className="diff"><thead><tr><th>Suggested</th><th>Decision</th></tr></thead>
            <tbody>{chart.codes.map(c => <tr key={c.id}><td className="mono">{c.code}</td><td>{dec[c.id].status === 'accepted' ? 'Accepted' : dec[c.id].status === 'changed' ? `Changed to ${dec[c.id].to}` : `Rejected — ${dec[c.id].reason}`}</td></tr>)}</tbody></table>
          <p className="muted" style={{ marginTop: 12 }}>Your decisions and reasons are kept in the audit log.</p>
        </Modal>
      )}
    </div>
  );
}

function DecisionForm({ mode, code, onCancel, onSave }) {
  const [to, setTo] = useState('');
  const [reason, setReason] = useState('');
  const [err, setErr] = useState({});
  const save = () => {
    const e = {};
    if (mode === 'change') { if (!CODE_RE.test(to.trim().toUpperCase())) e.to = 'Enter a valid code: 5 digits (CPT) or a letter, 2 digits and an optional decimal part (ICD-10).'; else if (to.trim().toUpperCase() === code.code) e.to = 'The new code is the same as the suggestion. Accept it instead.'; }
    if (reason.trim().length < 5) e.reason = 'Give a short reason (at least 5 characters). It is kept in the audit log.';
    setErr(e);
    if (Object.keys(e).length) return;
    onSave({ status: mode === 'change' ? 'changed' : 'rejected', to: to.trim().toUpperCase(), reason: reason.trim() });
  };
  return (
    <div style={{ marginTop: 10, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
      {mode === 'change' && <div className="field" style={{ marginBottom: 8 }}><label htmlFor={`to-${code.id}`}>Replace {code.code} with</label>
        <input id={`to-${code.id}`} autoFocus className={`input mono${err.to ? ' err' : ''}`} value={to} onChange={e => setTo(e.target.value)} aria-invalid={!!err.to} aria-describedby={`to-${code.id}-err`} placeholder={code.kind === 'Diagnosis' ? 'E11.9' : '99213'} />
        <FieldError id={`to-${code.id}-err`}>{err.to}</FieldError></div>}
      <div className="field" style={{ marginBottom: 8 }}><label htmlFor={`rs-${code.id}`}>Reason {mode === 'reject' ? 'for rejecting' : 'for the change'}</label>
        <input id={`rs-${code.id}`} autoFocus={mode === 'reject'} className={`input${err.reason ? ' err' : ''}`} value={reason} onChange={e => setReason(e.target.value)} onKeyDown={e => e.key === 'Enter' && save()} aria-invalid={!!err.reason} aria-describedby={`rs-${code.id}-err`} placeholder={mode === 'reject' ? 'e.g. ECG not documented as performed today' : 'e.g. Exam copied, supports low complexity only'} />
        <FieldError id={`rs-${code.id}-err`}>{err.reason}</FieldError></div>
      <div className="code-actions"><Btn kind={mode === 'reject' ? 'danger' : 'primary'} onClick={save}>{mode === 'reject' ? 'Reject code' : 'Save change'}</Btn><Btn onClick={onCancel}>Cancel</Btn></div>
    </div>
  );
}
