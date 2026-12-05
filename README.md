# DenialGuard — Phase 4 working prototype

DenialGuard is a workspace for medical billing teams. It puts the claims most likely to be lost first, says in plain words what is wrong with each one, and stops claims that an insurer would refuse before they are sent.

This is the CS3014 (Applied HCI, Fall 2026) Phase 4 prototype by Muhammad Anas (24F-0576), Shaheer Ahmed (24F-0804) and Mawadat Zahra (24F-0690), section 5A.

**Every claim, patient, insurer and person in this app is invented. There is no real patient data.**

## Run it

Option 1, no install: open `dist/index.html` in Chrome, Edge or Firefox.

Option 2, build from source (Node 18 or newer):

```bash
npm install
npm run build      # writes dist/index.html
```

Host it: push the repo to GitHub, then Settings → Pages → deploy from branch, folder `/dist` (or copy `dist/index.html` to the repo root). Vercel and Netlify also work, because the build is a single static file.

## Test logins (fake, for the demo only)

| Persona | Email | Password |
|---|---|---|
| Saira Bashir, AR specialist | saira@demo.denialguard.com | Billing2026 |
| Imran Qureshi, medical coder | imran@demo.denialguard.com | Coding2026 |

These are made-up accounts checked in the browser. They are not secrets. The repo has no API keys or passwords. A real back end would read its secrets from environment variables (`.env` is git-ignored).

## The three core tasks

| Task | How |
|---|---|
| T1 Work the next unpaid claim | My work → **Start next claim** → **Check status** → **Done — next claim** (or press `]`) |
| T2 Check suggested codes | Coding review → open chart → Accept, Change or Reject each code → **Save codes and send to billing** |
| T3 Fix a blocked claim | Blocked before sending → open claim → type the corrected value → **Preview change** → **Send** |

## Keyboard shortcuts

| Keys | Action |
|---|---|
| `/` | Search |
| `j` / `k` | Move through a queue |
| `Enter` | Open the selected item |
| `]` / `[` | Go to the next or previous claim |
| `1` `2` `3` | Show the Timeline, Decisions or Documents tab |
| `Esc` | Go back to the queue |
| `Ctrl+Enter` | Accept the focused code |
| `g q` / `g d` | Go to Unpaid claims or Reports |
| `?` | Show every shortcut |

## Demo controls (forcing states)

Open the avatar menu, then **Demo controls**. From there you can make the server slow or failing, go offline, empty the queues, mark the risk score as unavailable, or switch between design versions A and B.

You can do the same with URL parameters:

| Parameter | Effect |
|---|---|
| `?auth=saira` | Skip sign-in (`?auth=imran` signs in as Imran) |
| `variant=b` | Show the B versions of My work, Claim detail and Chart |
| `net=slow` / `net=error` | Make the server slow, or make it fail |
| `offline=1` | Simulate being offline |
| `empty=1` | Empty every queue |
| `score=down` | Mark the risk score as unavailable |
| `freeze=1` | Stay in the loading state |
| `theme=dark` | Use dark mode |
| `keepToasts=1` | Keep toast messages on screen |

Example: `dist/index.html?auth=saira&net=error#/unpaid`

## Screen URLs (for importing into Figma with html.to.design)

`#/login` · `#/welcome` · `#/home` · `#/unpaid` · `#/refused` · `#/coding` · `#/blocked` · `#/claim/unpaid/CLM-10482` · `#/claim/refused/CLM-10198` · `#/claim/blocked/CLM-10416` · `#/chart/CH-2291` · `#/reports` · `#/rules` · `#/styleguide`

Every screen opens at 1440 × 900. The app is also checked at 1366 × 768.

## Tests

You need Python 3 and Playwright (`pip install playwright && playwright install chromium`).

```bash
python3 test/e2e.py     # runs T1, T2 and T3 end to end: 10 checks
python3 test/shots.py   # saves a screenshot of every screen and state to shots/
```

## Folder layout

```
src/data.js          synthetic mock data and field-format rules
src/lib.jsx          shared components, fake network layer, loading/error/empty states
src/App.jsx          app shell, routes, top bar, sidebar, keyboard model, demo controls
src/screens/         Auth, Home, Queues, Claim, Chart, Insight (Reports, Payer rules), VariantsB, Styleguide
src/styles.css       design tokens (light and dark) and component styles
build.mjs            esbuild bundle into dist/index.html
test/                Playwright checks and screenshot scripts
docs/demo-script.md  script for the 3–5 minute demo video
```

## Who built what

[Confirm before submitting. This must match Section 1 of the report.]

- Muhammad Anas: app set-up, T1 and T3 flows, README, demo video
- Shaheer Ahmed: design system, queue screens and states, Figma library and prototype
- Mawadat Zahra: Coding review and Chart, Reports, Payer rules, accessibility checks

## Credits

- React (MIT)
- Lucide icons (ISC)
- Inter typeface (SIL OFL 1.1), with a fallback to the system font
- esbuild (MIT)

## Generative AI declaration

Anthropic Claude was used to write the application code, the mock data, the tests and a first draft of the report. The group reviewed and edited all of it. The full declaration is in Section 1 of the Phase 4 report.
