import React, { useState } from 'react';
import { ShieldCheck, Eye, EyeOff, ListOrdered, MousePointerClick, Keyboard } from 'lucide-react';
import { useApp, Btn, FieldError, fakeApi, store } from '../lib.jsx';
import { USERS } from '../data.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// S3 Sign in
export function Login() {
  const { setUser, go, sim } = useApp();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [errs, setErrs] = useState({});
  const [formErr, setFormErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [fails, setFails] = useState(0);
  const locked = fails >= 5;

  const submit = async e => {
    e.preventDefault();
    if (locked) return;
    const er = {};
    if (!email.trim()) er.email = 'Enter your work email.';
    else if (!EMAIL_RE.test(email.trim())) er.email = 'Enter an email like name@practice.com.';
    if (!pw) er.pw = 'Enter your password.';
    setErrs(er); setFormErr('');
    if (Object.keys(er).length) { document.getElementById(er.email ? 'email' : 'pw')?.focus(); return; }
    setBusy(true);
    try {
      await fakeApi({ ...sim, net: sim.net === 'error' ? 'error' : 'normal' }, null);
      const u = USERS.find(x => x.email === email.trim().toLowerCase() && x.password === pw);
      if (!u) {
        const n = fails + 1; setFails(n);
        setFormErr(n >= 5 ? 'Too many attempts. Sign-in is paused for 15 minutes. Ask your admin to reset your password.' : `The email or password is wrong. ${5 - n} attempts left before sign-in is paused.`);
      } else {
        store.set('dg-user', JSON.stringify(u), true); setUser(u);
        go(store.get('dg-onboarded') ? '/home' : '/welcome');
      }
    } catch (err) {
      setFormErr(sim.offline ? 'You are offline. Connect to the internet to sign in.' : 'Could not reach the sign-in server. Try again in a minute.');
    }
    setBusy(false);
  };

  return (
    <div className="auth">
      <form className="auth-card" onSubmit={submit} noValidate aria-labelledby="login-title">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 24 }}>
          <ShieldCheck size={28} color="var(--accent)" aria-hidden /><span style={{ fontSize: 20, fontWeight: 600 }}>DenialGuard</span>
        </div>
        <h1 id="login-title">Sign in</h1>
        <p className="muted" style={{ margin: '4px 0 24px' }}>Use your work account.</p>
        {formErr && <div className="panel danger" role="alert" style={{ marginBottom: 16 }}>{formErr}</div>}
        <div className="field">
          <label htmlFor="email">Work email</label>
          <input id="email" className={`input${errs.email ? ' err' : ''}`} type="email" autoComplete="username" value={email}
            onChange={e => setEmail(e.target.value)} aria-invalid={!!errs.email} aria-describedby={errs.email ? 'email-err' : undefined} disabled={locked} />
          <FieldError id="email-err">{errs.email}</FieldError>
        </div>
        <div className="field">
          <label htmlFor="pw">Password</label>
          <div className="pw">
            <input id="pw" className={`input${errs.pw ? ' err' : ''}`} type={show ? 'text' : 'password'} autoComplete="current-password" value={pw}
              onChange={e => setPw(e.target.value)} aria-invalid={!!errs.pw} aria-describedby={errs.pw ? 'pw-err' : undefined} disabled={locked} />
            <button type="button" className="icon-btn" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(s => !s)}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          </div>
          <FieldError id="pw-err">{errs.pw}</FieldError>
        </div>
        <Btn kind="primary lg" type="submit" loading={busy} disabled={locked} style={{ width: '100%', justifyContent: 'center' }}>{busy ? 'Signing in…' : 'Sign in'}</Btn>
        <button type="button" className="btn ghost" style={{ marginTop: 8, padding: 0 }} onClick={() => setFormErr('Password reset is handled by your practice admin in this prototype.')}>Forgot password?</button>
        <div className="panel accent demo-note"><b>Demo accounts (synthetic)</b>
          <p>saira@demo.denialguard.com · Billing2026</p><p>imran@demo.denialguard.com · Coding2026</p></div>
      </form>
    </div>
  );
}

// S2 Onboarding (3 steps, skippable)
const STEPS = [
  { icon: ListOrdered, title: 'Your queue is already sorted', text: 'Claims closest to their filing deadline are pinned at the top. Below them, the claims most likely to pay back come first. Open “Why this order?” on any queue to see the reason.' },
  { icon: MousePointerClick, title: 'Every claim tells you the next step', text: 'Open a claim and the right-hand panel says what is wrong and what to do: check status, fix a field, or log a call. Finish with “Done — next claim”.' },
  { icon: Keyboard, title: 'Work without the mouse', text: null },
];

export function Onboarding() {
  const { go, user } = useApp();
  const [i, setI] = useState(0);
  const S = STEPS[i];
  const finish = () => { store.set('dg-onboarded', '1'); go('/home'); };
  return (
    <div className="auth">
      <div className="auth-card onb-card" role="dialog" aria-labelledby="onb-title" aria-describedby="onb-step">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="muted" id="onb-step">Step {i + 1} of 3</span>
          <button className="btn ghost" onClick={finish}>Skip tour</button>
        </div>
        {i === 0 && <p style={{ marginTop: 16 }}>Welcome, {user.name.split(' ')[0]}.</p>}
        <S.icon size={40} color="var(--accent)" style={{ marginTop: 16 }} aria-hidden />
        <h1 id="onb-title" style={{ marginTop: 12 }}>{S.title}</h1>
        {S.text ? <p style={{ marginTop: 8, fontSize: 14, lineHeight: '20px' }}>{S.text}</p> : (
          <div style={{ marginTop: 8 }}>
            {[['/', 'Search any claim'], ['j  k', 'Move through a queue'], ['Enter', 'Open the claim'], [']', 'Done — next claim'], ['?', 'See every shortcut']].map(([k, d]) => (
              <div className="keyrow" key={k}><span className="kbd">{k}</span><span>{d}</span></div>
            ))}
          </div>
        )}
        <div className="dots" aria-hidden>{STEPS.map((_, n) => <span key={n} className={n === i ? 'on' : ''} />)}</div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <Btn onClick={() => setI(i - 1)} disabled={i === 0}>Back</Btn>
          {i < 2 ? <Btn kind="primary" onClick={() => setI(i + 1)}>Next</Btn> : <Btn kind="primary" onClick={finish}>Start working</Btn>}
        </div>
      </div>
    </div>
  );
}
