// Mock data for the DenialGuard Phase 4 prototype.
// Every person, claim and identifier here is invented. No real patient data.

export const TODAY = '2026-12-04';

export const USERS = [
  { email: 'saira@demo.denialguard.com', password: 'Billing2026', name: 'Saira Bashir', role: 'AR specialist', initials: 'SB' },
  { email: 'imran@demo.denialguard.com', password: 'Coding2026', name: 'Imran Qureshi', role: 'Medical coder', initials: 'IQ' },
];

export const CLIENTS = ['Riverside Family Medicine', 'Lakeview Pediatrics', 'Summit Orthopedics'];
export const PAYERS = ['Blue Shield', 'Aetna', 'UnitedHealthcare', 'Cigna', 'Medicare'];

// Unpaid claims (AR queue). deadlineDays = days left before the filing deadline.
export const UNPAID = [
  { id: 'CLM-10482', patient: 'Hughes, Anna', payer: 'Aetna', client: CLIENTS[0], dos: '2026-09-02', age: 93, balance: 1240.0, score: 97, deadlineDays: 3, lastAction: 'Sent 2026-09-04', next: 'Check status' },
  { id: 'CLM-10455', patient: 'Patel, Ravi', payer: 'Medicare', client: CLIENTS[2], dos: '2026-08-21', age: 105, balance: 3410.5, score: 95, deadlineDays: 5, lastAction: 'Call 2026-11-20', next: 'Call insurer' },
  { id: 'CLM-10391', patient: 'Nguyen, Linh', payer: 'Blue Shield', client: CLIENTS[0], dos: '2026-10-01', age: 64, balance: 860.0, score: 88, deadlineDays: 41, lastAction: 'Sent 2026-10-03', next: 'Check status' },
  { id: 'CLM-10377', patient: 'Garcia, Marco', payer: 'UnitedHealthcare', client: CLIENTS[1], dos: '2026-10-08', age: 57, balance: 2115.0, score: 84, deadlineDays: 63, lastAction: 'Sent 2026-10-10', next: 'Check status' },
  { id: 'CLM-10350', patient: 'Okafor, Grace', payer: 'Cigna', client: CLIENTS[2], dos: '2026-10-12', age: 53, balance: 430.0, score: 71, deadlineDays: 77, lastAction: 'Sent 2026-10-14', next: 'Check status', lockedBy: 'Ahmed R.' },
  { id: 'CLM-10322', patient: 'Kowalski, Jan', payer: 'Aetna', client: CLIENTS[1], dos: '2026-10-15', age: 50, balance: 975.25, score: 66, deadlineDays: 80, lastAction: 'Sent 2026-10-17', next: 'Check status' },
  { id: 'CLM-10301', patient: 'Silva, Beatriz', payer: 'Blue Shield', client: CLIENTS[0], dos: '2026-10-20', age: 45, balance: 310.0, score: 52, deadlineDays: 95, lastAction: 'Sent 2026-10-22', next: 'Check status' },
  { id: 'CLM-10288', patient: 'Ahmed, Sana', payer: 'UnitedHealthcare', client: CLIENTS[2], dos: '2026-10-24', age: 41, balance: 1580.0, score: 49, deadlineDays: 99, lastAction: 'Sent 2026-10-26', next: 'Check status' },
  { id: 'CLM-10274', patient: 'Brown, Tyler', payer: 'Cigna', client: CLIENTS[1], dos: '2026-10-28', age: 37, balance: 225.0, score: 33, deadlineDays: 103, lastAction: 'Sent 2026-10-30', next: 'Check status' },
  { id: 'CLM-10261', patient: 'Rossi, Elena', payer: 'Medicare', client: CLIENTS[0], dos: '2026-11-02', age: 32, balance: 642.8, score: 28, deadlineDays: 330, lastAction: 'Sent 2026-11-04', next: 'Check status' },
];

export const REFUSED = [
  { id: 'CLM-10198', patient: 'Martin, Chloe', payer: 'Aetna', client: CLIENTS[0], dos: '2026-09-28', balance: 540.0, score: 91, deadlineDays: 6, group: 'CO', carc: '16', reason: 'Missing information: referring provider NPI', category: 'Missing information', action: 'Correct and resubmit', field: 'referringNpi', fieldLabel: 'Referring provider NPI', before: '', hint: 'Enter the 10-digit NPI of the doctor who referred the patient.' },
  { id: 'CLM-10177', patient: 'Ali, Hamza', payer: 'Blue Shield', client: CLIENTS[2], dos: '2026-09-30', balance: 1890.0, score: 83, deadlineDays: 34, group: 'CO', carc: '97', reason: 'Bundled into another service on the same day', category: 'Bundling', action: 'Correct and resubmit', field: 'modifier', fieldLabel: 'Modifier on line 2', before: '', hint: 'Add modifier 59 only if the service was distinct from the office visit.' },
  { id: 'CLM-10160', patient: 'Dubois, Marie', payer: 'Cigna', client: CLIENTS[1], dos: '2026-10-05', balance: 120.0, score: 40, deadlineDays: 70, group: 'PR', carc: '1', reason: 'Deductible: the patient owes this amount', category: 'Patient responsibility', action: 'Bill patient', field: null },
  { id: 'CLM-10141', patient: 'Lee, Daniel', payer: 'UnitedHealthcare', client: CLIENTS[0], dos: '2026-10-09', balance: 75.0, score: 22, deadlineDays: 88, group: 'CO', carc: '45', reason: 'Charge exceeds the contracted fee', category: 'Contractual', action: 'Write off', field: null },
];

export const BLOCKED = [
  { id: 'CLM-10416', patient: 'Garcia, Marco', payer: 'Blue Shield', client: CLIENTS[1], dos: '2026-11-20', balance: 2115.0, deadlineDays: 76, blockedSince: '2026-11-21', problem: 'Member ID is not in the format Blue Shield accepts', field: 'memberId', fieldLabel: 'Member ID', before: 'W12345', rule: 'BS-ID-04 · Member ID format', hint: 'Blue Shield member IDs start with a letter and have 9 to 12 letters or digits, e.g. W123456789.' },
  { id: 'CLM-10402', patient: 'Hughes, Anna', payer: 'Aetna', client: CLIENTS[0], dos: '2026-11-24', balance: 310.0, deadlineDays: 85, blockedSince: '2026-11-25', problem: 'Modifier 25 is missing on the office visit', field: 'modifier', fieldLabel: 'Modifier on line 1', before: '', rule: 'AET-MOD-25 · E/M with procedure', hint: 'This payer requires modifier 25 when an office visit is billed with a procedure on the same day.' },
  { id: 'CLM-10411', patient: 'Kowalski, Jan', payer: 'Cigna', client: CLIENTS[1], dos: '2026-11-26', balance: 640.0, deadlineDays: 88, blockedSince: '2026-11-27', problem: 'Prior authorisation number is missing', field: 'priorAuth', fieldLabel: 'Prior authorisation number', before: '', rule: 'CIG-PA-12 · MRI needs authorisation', hint: 'Cigna requires a prior authorisation number for this MRI. It starts with PA followed by 8 digits.' },
];

export const VALIDATORS = {
  memberId: { re: /^[A-Z][A-Z0-9]{8,11}$/, msg: 'Use a letter followed by 8 to 11 letters or digits, e.g. W123456789.' },
  modifier: { re: /^(25|59|XU)$/, msg: 'Enter modifier 25, 59 or XU.' },
  priorAuth: { re: /^PA\d{8}$/, msg: 'Enter PA followed by 8 digits, e.g. PA77821903.' },
  referringNpi: { re: /^\d{10}$/, msg: 'An NPI has exactly 10 digits.' },
};

export const LINES = [
  { n: 1, code: '99214', mods: '25', desc: 'Office visit, established patient', charge: 210.0, allowed: 142.5, paid: null, status: 'Pending' },
  { n: 2, code: '93000', mods: '', desc: 'Electrocardiogram, complete', charge: 85.0, allowed: null, paid: null, status: 'Pending' },
  { n: 3, code: '36415', mods: '', desc: 'Routine venipuncture', charge: 20.0, allowed: 3.0, paid: null, status: 'Pending' },
];

export const DIAGNOSES = [
  { code: 'E11.65', desc: 'Type 2 diabetes with hyperglycaemia' },
  { code: 'I10', desc: 'Essential hypertension' },
];

export const CHARTS = [
  {
    id: 'CH-2291', patient: 'Hughes, Anna', provider: 'Dr. K. Mensah', dos: '2026-11-28', type: 'Office visit', flags: 1,
    note: [
      { id: 1, text: 'Chief complaint: follow-up of type 2 diabetes and blood pressure. Patient reports fatigue in the afternoons.' },
      { id: 2, text: 'HbA1c today 8.4%, up from 7.6% in August. Fasting glucose 182 mg/dL. Diagnosis: type 2 diabetes with hyperglycaemia.', cite: 'cited' },
      { id: 3, text: 'Blood pressure 148/92. Continues lisinopril 20 mg. Essential hypertension, not at goal.', cite: 'cited' },
      { id: 4, text: 'ECG performed in clinic: normal sinus rhythm, no acute changes. Ordered because of new palpitations reported last week.', cite: 'low' },
      { id: 5, text: 'Plan: increase metformin, recheck HbA1c in 3 months. Moderate complexity decision making, 32 minutes.', cite: 'cited' },
      { id: 6, text: 'Review of systems unchanged from prior visit. Exam unchanged from prior visit.', cite: 'flagged' },
    ],
    codes: [
      { id: 'c1', code: '99214', kind: 'Procedure', desc: 'Office visit, established patient, moderate complexity', confidence: 'High', source: 5 },
      { id: 'c2', code: 'E11.65', kind: 'Diagnosis', desc: 'Type 2 diabetes mellitus with hyperglycaemia', confidence: 'High', source: 2 },
      { id: 'c3', code: 'I10', kind: 'Diagnosis', desc: 'Essential (primary) hypertension', confidence: 'High', source: 3 },
      { id: 'c4', code: '93000', kind: 'Procedure', desc: 'Electrocardiogram with interpretation and report', confidence: 'Medium', source: 4 },
    ],
  },
  {
    id: 'CH-2304', patient: 'Patel, Ravi', provider: 'Dr. L. Ortiz', dos: '2026-11-29', type: 'Knee injection', flags: 0,
    note: [
      { id: 1, text: 'Right knee pain, 6 months. X-ray shows moderate osteoarthritis of the right knee.', cite: 'cited' },
      { id: 2, text: 'Corticosteroid injection, right knee, under sterile technique. Tolerated well.', cite: 'cited' },
      { id: 3, text: 'Return in 3 months or sooner if pain worsens.' },
    ],
    codes: [
      { id: 'c1', code: '20610', kind: 'Procedure', desc: 'Arthrocentesis or injection, major joint', confidence: 'High', source: 2 },
      { id: 'c2', code: 'M17.11', kind: 'Diagnosis', desc: 'Primary osteoarthritis, right knee', confidence: 'High', source: 1 },
    ],
  },
  {
    id: 'CH-2310', patient: 'Okafor, Grace', provider: 'Dr. K. Mensah', dos: '2026-11-30', type: 'Office visit', flags: 0,
    note: [
      { id: 1, text: 'Annual review. Mild persistent asthma, controlled on inhaled steroid.', cite: 'cited' },
      { id: 2, text: 'Low complexity. 18 minutes.', cite: 'cited' },
    ],
    codes: [
      { id: 'c1', code: '99213', kind: 'Procedure', desc: 'Office visit, established patient, low complexity', confidence: 'High', source: 2 },
      { id: 'c2', code: 'J45.30', kind: 'Diagnosis', desc: 'Mild persistent asthma, uncomplicated', confidence: 'Medium', source: 1 },
    ],
  },
];

export const RULES = [
  { id: 'R-104', name: 'Modifier 25 on office visit with same-day procedure', payer: 'Aetna', status: 'Active', verified: '2026-11-02', caught: 41, backtest: { fp: 2.1 } },
  { id: 'R-118', name: 'Member ID format check', payer: 'Blue Shield', status: 'Active', verified: '2026-10-15', caught: 27, backtest: { fp: 0.8 } },
  { id: 'R-121', name: 'Prior authorisation for advanced imaging', payer: 'Cigna', status: 'Active', verified: '2026-07-30', caught: 12, backtest: { fp: 3.4 } },
  { id: 'R-130', name: 'Referring NPI required for specialist claims', payer: 'Aetna', status: 'Draft', verified: '2026-11-20', caught: 0, backtest: null },
  { id: 'R-133', name: 'Timely filing within 90 days', payer: 'UnitedHealthcare', status: 'Draft', verified: '2026-11-25', caught: 0, backtest: null },
];

export const REPORT = {
  daysInAR: 38.4, denialRate: 9.6, recovered: 48210.75, queueDepth: 142, slaBreaches: 9,
  byInsurer: [
    { name: 'Aetna', rate: 12.4 }, { name: 'Blue Shield', rate: 10.1 }, { name: 'Cigna', rate: 8.7 },
    { name: 'UnitedHealthcare', rate: 7.9 }, { name: 'Medicare', rate: 4.2 },
  ],
  byClient: [
    { name: 'Riverside Family Medicine', rate: 11.2 }, { name: 'Summit Orthopedics', rate: 9.4 }, { name: 'Lakeview Pediatrics', rate: 6.8 },
  ],
};

export const TIMELINE = [
  { date: '2026-11-20', text: 'Status check: in process, no payment yet' },
  { date: '2026-10-03', text: 'Insurer accepted the claim (277CA A2)' },
  { date: '2026-10-02', text: 'Clearinghouse accepted the file (999)' },
  { date: '2026-10-02', text: 'Claim sent to the insurer' },
  { date: '2026-10-01', text: 'Passed all prevention rules' },
];

export const DECISIONS = [
  { type: 'Prioritise', version: 'priority-heuristic v1.3', output: 'Score 97 · pinned: deadline in 3 days', inputs: 'Balance $1,240.00 · age 93 days · payer Aetna · deadline 2026-12-07' },
  { type: 'Scrub', version: 'rules registry 2026-11-02', output: 'Passed 14 rules', inputs: '14 active Aetna rules' },
];
