import { useState } from 'react';
import { useLeahMaster } from './hooks/useLeahMaster';
import NdaForm from './components/NdaForm';

// ── Contract type catalogue ────────────────────────────────────────────────────
const CONTRACT_TYPES = [
  {
    id: 'nda',
    label: 'Non-Disclosure Agreement',
    abbr: 'NDA',
    desc: 'Protect confidential information shared between two parties during exploratory business discussions.',
    tag: 'Mutual & One-Way',
    available: true,
    color: '#2a5fdb',
    colorBg: '#eef3fd',
    icon: (
      <svg viewBox="0 0 28 28" fill="none">
        <path d="M6 3h12l5 5v17a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/>
        <path d="M18 3v5h5" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/>
        <path d="M9 12h10M9 16h10M9 20h6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>
      </svg>
    ),
  },
  {
    id: 'msa',
    label: 'Master Service Agreement',
    abbr: 'MSA',
    desc: 'Set long-term terms for ongoing services and repeated business engagements between parties.',
    tag: 'Services Framework',
    available: false,
    color: '#0f766e',
    colorBg: '#f0fdfa',
    icon: (
      <svg viewBox="0 0 28 28" fill="none">
        <rect x="4" y="3" width="20" height="22" rx="2" stroke="currentColor" strokeWidth="1.7"/>
        <path d="M8 9h12M8 13h8M8 17h12M8 21h5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>
      </svg>
    ),
  },
  {
    id: 'sow',
    label: 'Statement of Work',
    abbr: 'SOW',
    desc: 'Define deliverables, timelines, and milestones for a specific project or engagement.',
    tag: 'Project Scoping',
    available: false,
    color: '#b45309',
    colorBg: '#fffbeb',
    icon: (
      <svg viewBox="0 0 28 28" fill="none">
        <rect x="3" y="6" width="22" height="18" rx="2" stroke="currentColor" strokeWidth="1.7"/>
        <path d="M3 12h22" stroke="currentColor" strokeWidth="1.7"/>
        <path d="M9 6V4M19 6V4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>
        <path d="M8 17.5h3M13 17.5h7M8 21h5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>
      </svg>
    ),
  },
  {
    id: 'saas',
    label: 'SaaS Agreement',
    abbr: 'SaaS',
    desc: 'Govern software-as-a-service delivery terms, licensing, uptime SLAs, and data rights.',
    tag: 'Software License',
    available: false,
    color: '#6d28d9',
    colorBg: '#f5f3ff',
    icon: (
      <svg viewBox="0 0 28 28" fill="none">
        <path d="M7 20a5.5 5.5 0 01-.5-11A7 7 0 0121 12a4.5 4.5 0 010 9H7z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/>
        <path d="M11 16l2.5 2.5L17 14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
];

const STEPS = [
  {
    n: '1',
    title: 'Identify the parties',
    body: 'Search for the counterparty company and select the Extreme Networks legal entity that will sign.',
  },
  {
    n: '2',
    title: 'Set up the contract',
    body: 'Choose whether to generate from a template or upload a document provided by the counterparty.',
  },
  {
    n: '3',
    title: 'Add signatories',
    body: 'Provide the full name and email of every person who needs to sign — both internal and external.',
  },
  {
    n: '4',
    title: 'Review & submit',
    body: 'Confirm all details in the summary screen before the request is created.',
  },
];

const NEEDS = [
  'Counterparty company name',
  'Signatory names and email addresses',
  'NDA document (if uploading counterparty paper)',
];

const TIPS = [
  'If the counterparty is not found, you can create it directly from the search field.',
  'Sending for e-signature is optional — you can submit without adding any signatories.',
  'Templates can be previewed before selecting, or you can let the system pick one automatically.',
];

// ── ContractSelector ───────────────────────────────────────────────────────────
function ContractSelector({ onSelect }: { onSelect: (id: string) => void }) {
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <div className="selector-shell">

      {/* ── Left guide panel ── */}
      <div className="selector-panel">
        <div className="selector-panel-inner">

          {/* Logo — name only, no subtitle */}
          <div className="selector-logo">
            <div className="selector-logo-icon">
              <svg viewBox="0 0 22 18" fill="white">
                <rect x="0" y="0" width="22" height="4" rx="1.5"/>
                <rect x="0" y="7" width="15" height="4" rx="1.5"/>
                <rect x="0" y="14" width="22" height="4" rx="1.5"/>
              </svg>
            </div>
            <div className="selector-logo-name">Extreme Networks</div>
          </div>

          {/* Guide heading */}
          <div className="guide-heading">
            <div className="guide-label">How it works</div>
            <p className="guide-sub">
              Complete the form in three short steps. The whole process typically takes under five minutes.
            </p>
          </div>

          {/* Numbered steps */}
          <ol className="guide-steps">
            {STEPS.map((s, i) => (
              <li key={s.n} className="guide-step">
                <div className="guide-step-num">{s.n}</div>
                <div className="guide-step-body">
                  <div className="guide-step-title">{s.title}</div>
                  <div className="guide-step-text">{s.body}</div>
                  {i < STEPS.length - 1 && <div className="guide-step-line" />}
                </div>
              </li>
            ))}
          </ol>

          {/* What to have ready */}
          <div className="guide-needs">
            <div className="guide-needs-label">Have these ready</div>
            <ul className="guide-needs-list">
              {NEEDS.map(n => (
                <li key={n} className="guide-needs-item">
                  <svg viewBox="0 0 10 10" fill="none"><circle cx="5" cy="5" r="4.5" stroke="rgba(255,255,255,0.25)"/><circle cx="5" cy="5" r="2" fill="rgba(255,255,255,0.45)"/></svg>
                  {n}
                </li>
              ))}
            </ul>
          </div>

          {/* Good to know tips */}
          <div className="guide-tips">
            <div className="guide-needs-label">Good to know</div>
            <ul className="guide-tips-list">
              {TIPS.map(t => (
                <li key={t} className="guide-tip-item">
                  <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="6" cy="6" r="5"/>
                    <path d="M6 5.5v3M6 4h.01"/>
                  </svg>
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="selector-blob" aria-hidden />
        </div>
      </div>

      {/* ── Right card panel ── */}
      <div className="selector-right">
        <div className="selector-right-inner">
          <div className="selector-question">
            <h2 className="selector-question-title">What type of contract do you want to create?</h2>
            <p className="selector-question-sub">
              Select an agreement type below to begin filling out the request.
            </p>
          </div>

          <div className="selector-cards">
            {CONTRACT_TYPES.map(ct => (
              <div
                key={ct.id}
                className={`sel-card ${ct.available ? 'sel-card--on' : 'sel-card--off'} ${hovered === ct.id ? 'sel-card--hover' : ''}`}
                style={{ '--card-color': ct.color, '--card-bg': ct.colorBg } as React.CSSProperties}
                onClick={() => ct.available && onSelect(ct.id)}
                onMouseEnter={() => setHovered(ct.id)}
                onMouseLeave={() => setHovered(null)}
                role={ct.available ? 'button' : undefined}
                tabIndex={ct.available ? 0 : undefined}
                onKeyDown={e => ct.available && e.key === 'Enter' && onSelect(ct.id)}
              >
                {/* Icon + badge row */}
                <div className="sel-card-head">
                  <div className="sel-card-icon">{ct.icon}</div>
                  {ct.available
                    ? <span className="sel-card-tag" style={{ color: ct.color, background: ct.colorBg }}>{ct.tag}</span>
                    : <span className="sel-card-soon">Coming Soon</span>
                  }
                </div>

                {/* Text */}
                <div className="sel-card-abbr">{ct.abbr}</div>
                <div className="sel-card-name">{ct.label}</div>
                <div className="sel-card-desc">{ct.desc}</div>

                {/* CTA row (available only) */}
                {ct.available && (
                  <div className="sel-card-cta">
                    <span>Start Request</span>
                    <svg viewBox="0 0 16 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 6h14M9 1l6 5-6 5"/>
                    </svg>
                  </div>
                )}
              </div>
            ))}
          </div>

          <p className="selector-note">
            Additional contract types will appear here once configured in Leah CLM.
          </p>
        </div>
      </div>
    </div>
  );
}

// ── App ────────────────────────────────────────────────────────────────────────
export default function App() {
  const [selected, setSelected] = useState<string | null>(null);
  const { intakeFieldGroups, templates, loading, error } = useLeahMaster();

  if (!selected) {
    return <ContractSelector onSelect={setSelected} />;
  }

  return (
    <>
      {error && (
        <div className="error-banner" style={{ margin: '0 auto 16px', maxWidth: 1060 }}>
          ⚠️ Failed to load form data: {error}. Please refresh the page.
        </div>
      )}
      <NdaForm
        intakeFieldGroups={intakeFieldGroups}
        templates={templates}
        loading={loading}
        onBack={() => setSelected(null)}
      />
    </>
  );
}
