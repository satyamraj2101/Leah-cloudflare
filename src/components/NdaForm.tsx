import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { LegalParty, Client, NdaFormState, Signatory, LeahUser, CreateLegalPartyPayload,
         CreateClientPayload, HIDDEN_GROUPS, HIDDEN_FIELD_LABELS, AUTO_FILL_FIELDS } from '../types';
import { useNdaSubmit } from '../hooks/useNdaSubmit';

function uid() { return Math.random().toString(36).slice(2); }
function emptyDraft(): CreateLegalPartyPayload { return { name: '' }; }
function emptySig(): Signatory { return { id: uid(), name: '', email: '' }; }
function isValidEmail(v: string) { return !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

// â"€â"€ Icons â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€
const Ic = {
  Search:       () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="7" cy="7" r="4.5"/><path d="M11 11l2.5 2.5"/></svg>,
  Building:     () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="12" height="11" rx="1"/><path d="M5 14V9h6v5M5.5 6.5h1m4 0h1M5.5 9h1"/></svg>,
  Institution:  () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 2l6 3H2l6-3z"/><rect x="3" y="5" width="2" height="6" rx="0.5"/><rect x="7" y="5" width="2" height="6" rx="0.5"/><rect x="11" y="5" width="2" height="6" rx="0.5"/><path d="M1 14h14"/></svg>,
  X:            () => <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M2 2l8 8M10 2l-8 8"/></svg>,
  Trash:        () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2 4h12M5 4V3a1 1 0 011-1h4a1 1 0 011 1v1m1 0l-.9 9.2a1 1 0 01-1 .8H5.9a1 1 0 01-1-.8L4 4"/></svg>,
  Pen:          () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M11 2l3 3-8 8H3V10l8-8z"/></svg>,
  FileText:     () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 2H4a1 1 0 00-1 1v10a1 1 0 001 1h8a1 1 0 001-1V6L9 2z"/><path d="M9 2v4h4M5.5 9.5h5M5.5 12h3"/></svg>,
  Upload:       () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 10V3M5 6l3-3 3 3"/><path d="M3 13h10"/></svg>,
  Folder:       () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2 5a1 1 0 011-1h3.5l1.5 2H13a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1V5z"/></svg>,
  CheckCircle:  () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="8" cy="8" r="6.5"/><path d="M5 8l2.5 2.5 4-4"/></svg>,
  Check:        () => <svg viewBox="0 0 10 8" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M1 4l3 3 5-5"/></svg>,
  AlertTriangle:() => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M7.13 2.67l-5.5 9.33A1 1 0 002.5 13.5h11a1 1 0 00.87-1.5l-5.5-9.33a1 1 0 00-1.74 0z"/><path d="M8 6.5v3M8 11h.01"/></svg>,
  Send:         () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M13.5 2.5l-11 4.5 4.5 1.5m6.5-6l-6.5 6M7 8.5l1.5 5 5-11"/></svg>,
  User:         () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="8" cy="5.5" r="3"/><path d="M2 14a6 6 0 0112 0"/></svg>,
  Users:        () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="5.5" cy="5" r="2.5"/><path d="M1 13.5a4.5 4.5 0 019 0"/><circle cx="12" cy="5.5" r="2"/><path d="M14.5 13.5a3 3 0 00-4-2.8"/></svg>,
  Handshake:    () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M1 8.5l3-3.5h3l1.5-1.5h2L14 7l-5 5-2-2-2 2-2-1.5"/><path d="M9.5 3.5L11 5"/></svg>,
  Clipboard:    () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="10" height="11" rx="1"/><path d="M6 3V2h4v1M5.5 8h5M5.5 11h3"/></svg>,
  FormInput:    () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="1.5" y="3" width="13" height="10" rx="1.5"/><path d="M4.5 7h7M4.5 10h4"/></svg>,
  Plus:         () => <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M6 2v8M2 6h8"/></svg>,
  Calendar:     () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="12" height="11" rx="1.5"/><path d="M5 2v2M11 2v2M2 7h12"/></svg>,
  Chevron:      () => <svg viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M1 1.5l5 5 5-5"/></svg>,
  ChevronRight: () => <svg viewBox="0 0 8 12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M1.5 1l5 5-5 5"/></svg>,
  ChevronLeft:  () => <svg viewBox="0 0 8 12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M6.5 1l-5 5 5 5"/></svg>,
  Mail:         () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="1.5" y="3.5" width="13" height="9" rx="1"/><path d="M1.5 5l6.5 4 6.5-4"/></svg>,
  ClipboardCheck:()=> <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="10" height="11" rx="1"/><path d="M6 3V2h4v1M5.5 9l2 2 3-3"/></svg>,
  Shield:       () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 2l5 2v4c0 3-2 5.5-5 6.5C5 13.5 3 11 3 8V4l5-2z"/></svg>,
  EnLogo:       () => <svg viewBox="0 0 64 64" fill="white"><path d="M15 10h37c2 0 3 1 3 3v6c0 2-1 3-3 3H26L15 33V10z"/><path d="M29 27h24c2 0 3 1 3 3v6c0 2-1 3-3 3H29V27z"/><path d="M15 33l12 11h26c2 0 3 1 3 3v6c0 2-1 3-3 3H25L15 47V33z"/></svg>,
  Download:     () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 2v7M5 6l3 3 3-3"/><path d="M3 13h10"/></svg>,
  Eye:          () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M1.8 8s2.2-4 6.2-4 6.2 4 6.2 4-2.2 4-6.2 4-6.2-4-6.2-4z"/><circle cx="8" cy="8" r="2"/></svg>,
};

// â"€â"€ SelectField â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€
function SelectField({ label, value, onChange, children, required, disabled }: {
  label?: string; value: string | number; onChange: (v: string) => void;
  children: React.ReactNode; required?: boolean; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0, width: 0, maxHeight: 320 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const options = React.Children.toArray(children)
    .filter(React.isValidElement)
    .map((child: any) => ({
      value: String(child.props.value ?? ''),
      label: String(child.props.children ?? ''),
      disabled: Boolean(child.props.disabled),
    }));
  const selected = options.find(o => o.value === String(value));

  function calcPos() {
    if (!btnRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    const footerBuffer = 88;
    const gap = 6;
    const preferred = Math.min(360, Math.max(90, options.length * 46 + 12));
    const spaceBelow = window.innerHeight - r.bottom - footerBuffer;
    const spaceAbove = r.top - 14;
    const openBelow = spaceBelow >= Math.min(preferred, 180) || spaceBelow >= spaceAbove;
    const maxHeight = Math.max(90, Math.min(preferred, openBelow ? spaceBelow : spaceAbove));
    const top = openBelow ? r.bottom + gap : Math.max(12, r.top - maxHeight - gap);
    setMenuPos({ top, left: r.left, width: r.width, maxHeight });
  }

  function toggle() { if (!open) calcPos(); setOpen(o => !o); }

  useEffect(() => {
    if (!open) return;
    function close(e: MouseEvent) {
      const t = e.target as Node;
      if (btnRef.current?.contains(t) || menuRef.current?.contains(t)) return;
      setOpen(false);
    }
    function repos() { calcPos(); }
    document.addEventListener('mousedown', close);
    window.addEventListener('scroll', repos, true);
    window.addEventListener('resize', repos);
    return () => {
      document.removeEventListener('mousedown', close);
      window.removeEventListener('scroll', repos, true);
      window.removeEventListener('resize', repos);
    };
  }, [open]);

  return (
    <div className="field">
      {label && <label>{label}{required && <span className="req"> *</span>}</label>}
      <div className={`select-wrapper ${open ? 'open' : ''}`}>
        <button type="button" className="select-control" ref={btnRef} disabled={disabled} onClick={toggle}>
          <span>{selected?.label || options[0]?.label || 'Select'}</span>
          <span className="select-chevron"><Ic.Chevron /></span>
        </button>
        {open && createPortal(
          <div className="select-menu" ref={menuRef}
            style={{ position: 'fixed', top: menuPos.top, left: menuPos.left, width: menuPos.width, maxHeight: menuPos.maxHeight, zIndex: 99999 }}>
            {options.map(opt => (
              <button type="button" key={`${opt.value}-${opt.label}`}
                className={`select-option ${String(value) === opt.value ? 'selected' : ''}`}
                disabled={opt.disabled}
                onClick={() => { onChange(opt.value); setOpen(false); }}>
                {opt.label}
              </button>
            ))}
          </div>,
          document.body
        )}
      </div>
    </div>
  );
}

// â"€â"€ DateField â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€
function DateField({ label, value, onChange, required }: {
  label: string; value: string; onChange: (v: string) => void; required?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  function openPicker() {
    const input = inputRef.current as any;
    try { input?.showPicker?.(); } catch { /* picker may already be open */ }
    inputRef.current?.focus();
  }
  return (
    <div className="field">
      <label>{label}{required && <span className="req"> *</span>}</label>
      <div className="date-wrapper" onClick={openPicker}>
        <input
          ref={inputRef}
          type="date"
          value={value}
          onKeyDown={e => e.preventDefault()}
          onPaste={e => e.preventDefault()}
          onBeforeInput={e => e.preventDefault()}
          onClick={openPicker}
          onChange={e => onChange(e.target.value)}
        />
        <span className="date-icon"><Ic.Calendar /></span>
      </div>
    </div>
  );
}

// â"€â"€ ClientSearch â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€
function emptyClientDraft(): CreateClientPayload { return { clientName: '' }; }

function ClientSearch({ selected, onSelect }: {
  selected: Client | null; onSelect: (c: Client | null) => void;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [draft, setDraft] = useState<CreateClientPayload>(emptyClientDraft());
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [clientTypes, setClientTypes] = useState<{ clientTypeId: number; clientTypeName: string }[]>([]);
  const [countries, setCountries] = useState<{ countryId: number; countryName: string }[]>([]);
  const [emailErr, setEmailErr] = useState('');
  const timer = useRef<any>(null);

  useEffect(() => {
    fetch('/api/master/countries').then(r => r.json())
      .then(d => {
        const inner = d?.data ?? d;
        const list: any[] = Array.isArray(inner) ? inner : Array.isArray(inner?.data) ? inner.data : [];
        setCountries(list.map((c: any) => ({ countryId: c.countryId ?? c.id, countryName: c.countryName ?? c.name ?? '' })));
      }).catch(() => {});
    fetch('/api/master/client-types').then(r => r.json())
      .then(d => {
        const inner = d?.data ?? d;
        const list: any[] = Array.isArray(inner) ? inner : Array.isArray(inner?.data) ? inner.data : [];
        setClientTypes(list.map((t: any) => ({ clientTypeId: t.clientTypeId ?? t.id, clientTypeName: t.clientTypeName ?? t.name ?? '' })));
      }).catch(() => {});
  }, []);

  function search(val: string) {
    setQuery(val); clearTimeout(timer.current);
    if (!val.trim()) { setResults([]); setShowResults(false); return; }
    setLoading(true); setShowResults(true);
    timer.current = setTimeout(async () => {
      try {
        const d = await (await fetch(`/api/master/client?search=${encodeURIComponent(val)}`)).json();
        setResults(Array.isArray(d?.data) ? d.data : []);
      } catch { setResults([]); }
      setLoading(false);
    }, 350);
  }

  function pick(c: Client) {
    onSelect(c); setQuery(''); setShowResults(false); setShowCreate(false); setCreateError(null); setEmailErr('');
  }

  async function handleCreate() {
    if (!draft.clientName?.trim()) return;
    if (draft.email && !isValidEmail(draft.email)) { setEmailErr('Please enter a valid email address'); return; }
    setCreating(true); setCreateError(null);
    try {
      const res = await fetch('/api/master/client-create', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draft),
      });
      if (!res.ok) {
        const txt = await res.text();
        let msg = txt;
        try { msg = JSON.parse(txt)?.error ?? txt; } catch { /* */ }
        throw new Error(msg.replace(/^Create client failed: \d+ - /, '').slice(0, 200));
      }
      const data = await res.json();
      if (!data?.clientId && !data?.id) throw new Error('Client created but no ID returned - please search for it.');
      pick({ clientId: data.clientId ?? data.id, name: data.clientName ?? data.name ?? draft.clientName, city: draft.city ?? '', country: draft.country ?? '', ...data });
      setDraft(emptyClientDraft());
    } catch (e: any) {
      setCreateError(e.message ?? 'Failed to create - please try again.');
    }
    setCreating(false);
  }

  if (selected) return (
    <div className="party-card">
      <div className="party-card-icon"><Ic.Building /></div>
      <div className="party-card-info">
        <div className="party-detail-row">
          <span>Counterparty Name</span>
          <strong>{selected.name}</strong>
        </div>
        <div className="party-detail-row">
          <span>Counterparty Address</span>
          <strong>{formatPartyAddress(selected) || 'No address on file'}</strong>
        </div>
      </div>
      <button className="party-card-clear" onClick={() => onSelect(null)}><Ic.X /></button>
    </div>
  );

  return (
    <div>
      <div className="search-wrapper">
        <span className="search-icon"><Ic.Search /></span>
        <input type="text" className="search-input" placeholder="Type company name to search..."
          value={query} onChange={e => search(e.target.value)}
          onFocus={() => query && setShowResults(true)}
          onBlur={() => setTimeout(() => setShowResults(false), 220)}
          autoComplete="new-password" autoCorrect="off" spellCheck={false} />
        {showResults && (
          <div className="search-results">
            {loading && <div className="search-no-results">Searching...</div>}
            {!loading && results.length === 0 && (
              <div className="search-no-results">
                No results for "{query}".<br />
                <button className="add-btn" style={{ marginTop: 8 }}
                  onMouseDown={() => { setShowCreate(true); setDraft({ ...emptyClientDraft(), clientName: query }); setShowResults(false); }}>
                  <Ic.Plus /> Add new counterparty
                </button>
              </div>
            )}
            {results.map(c => (
              <div key={c.clientId} className="search-result-item" onMouseDown={() => pick(c)}>
                <div className="search-result-name">{c.name}</div>
                <div className="search-result-meta">{(c as any).fullAddress || [c.city, c.country].filter(Boolean).join(', ') || 'No address'}</div>
              </div>
            ))}
          </div>
        )}
      </div>
      {!showResults && !showCreate && results.length === 0 && query.length > 1 && (
        <button className="add-btn" onClick={() => { setShowCreate(true); setDraft({ ...emptyClientDraft(), clientName: query }); }}>
          <Ic.Plus /> Add "{query}" as new counterparty
        </button>
      )}
      {showCreate && (
        <div className="create-panel">
          <div className="create-panel-title"><Ic.Building /> Add New Counterparty</div>
          <div className="grid-2" style={{ marginBottom: 12 }}>
            <div className="field" style={{ gridColumn: '1/-1' }}>
              <label>Company Name <span className="req">*</span></label>
              <input value={draft.clientName} onChange={e => setDraft(d => ({ ...d, clientName: e.target.value }))} placeholder="Acme Corporation" />
            </div>
            <div style={{ gridColumn: '1/-1' }}>
              <SelectField label="Client Type" value={draft.clientTypeId ?? ''}
                onChange={v => setDraft(d => ({ ...d, clientTypeId: v ? Number(v) : undefined }))}>
                <option value="">Select type (optional)</option>
                {clientTypes.map(t => <option key={t.clientTypeId} value={t.clientTypeId}>{t.clientTypeName}</option>)}
              </SelectField>
            </div>
            <div className="field">
              <label>Contact Name</label>
              <input value={draft.contactName ?? ''} onChange={e => setDraft(d => ({ ...d, contactName: e.target.value }))} placeholder="Jane Smith" />
            </div>
            <div className="field">
              <label>Contact Email</label>
              <input type="email" value={draft.email ?? ''}
                className={emailErr ? 'input-error' : ''}
                onChange={e => { setDraft(d => ({ ...d, email: e.target.value })); setEmailErr(''); }}
                onBlur={e => { if (e.target.value && !isValidEmail(e.target.value)) setEmailErr('Please enter a valid email address'); }}
                placeholder="jane@company.com" />
              {emailErr && <span className="field-error">{emailErr}</span>}
            </div>
            <div className="field">
              <label>Phone Number</label>
              <input type="tel" value={draft.contactNumber ?? ''} onChange={e => setDraft(d => ({ ...d, contactNumber: e.target.value }))} placeholder="+1 555 000 0000" />
            </div>
            <div className="field" style={{ gridColumn: '1/-1' }}>
              <SelectField label="Country" value={draft.countryId ?? ''}
                onChange={v => setDraft(d => ({ ...d, countryId: v ? Number(v) : undefined, country: countries.find(c => c.countryId === Number(v))?.countryName ?? d.country }))}>
                <option value="">{countries.length === 0 ? 'Loading countries...' : 'Select country (required for address)'}</option>
                {countries.map(c => <option key={c.countryId} value={c.countryId}>{c.countryName}</option>)}
              </SelectField>
            </div>
            <div className="field"><label>Street Address</label>
              <input value={draft.street1 ?? ''} onChange={e => setDraft(d => ({ ...d, street1: e.target.value }))} /></div>
            <div className="field"><label>City</label>
              <input value={draft.city ?? ''} onChange={e => setDraft(d => ({ ...d, city: e.target.value }))} /></div>
            <div className="field"><label>State / Region</label>
              <input value={draft.state ?? ''} onChange={e => setDraft(d => ({ ...d, state: e.target.value }))} /></div>
            <div className="field"><label>Zip / Post Code</label>
              <input value={draft.zipCode ?? ''} onChange={e => setDraft(d => ({ ...d, zipCode: e.target.value }))} /></div>
          </div>
          {createError && <div className="inline-error"><Ic.AlertTriangle />{createError}</div>}
          <div className="create-actions">
            <button className="submit-btn" style={{ flex: 1 }} onClick={handleCreate}
              disabled={creating || !draft.clientName?.trim()}>
              {creating ? <><div className="spinner" />Saving...</> : <><Ic.Plus /> Save Counterparty</>}
            </button>
            <button className="btn-cancel" onClick={() => { setShowCreate(false); setCreateError(null); setEmailErr(''); }}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

// â"€â"€ PartySearch (Legal Entity) â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€
function PartySearch({ label, selected, onSelect, onCreate }: {
  label: string; selected: LegalParty | null;
  onSelect: (p: LegalParty) => void; onCreate: (d: CreateLegalPartyPayload) => Promise<LegalParty>;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LegalParty[]>([]);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [draft, setDraft] = useState<CreateLegalPartyPayload>(emptyDraft());
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [countries, setCountries] = useState<{ countryId: number; countryName: string }[]>([]);
  const timer = useRef<any>(null);

  useEffect(() => {
    fetch('/api/master/countries').then(r => r.json())
      .then(d => setCountries(Array.isArray(d?.data) ? d.data : Array.isArray(d) ? d : []))
      .catch(() => {});
  }, []);

  function search(val: string) {
    setQuery(val); clearTimeout(timer.current);
    if (!val.trim()) { setResults([]); setShowResults(false); return; }
    setLoading(true); setShowResults(true);
    timer.current = setTimeout(async () => {
      try {
        const d = await (await fetch(`/api/master/legal-party?search=${encodeURIComponent(val)}`)).json();
        setResults(Array.isArray(d?.data) ? d.data : Array.isArray(d) ? d : []);
      } catch { setResults([]); }
      setLoading(false);
    }, 350);
  }

  function pick(p: LegalParty) { onSelect(p); setQuery(''); setShowResults(false); setShowCreate(false); setCreateError(null); }

  async function handleCreate() {
    if (!draft.name?.trim()) return;
    setCreating(true); setCreateError(null);
    try { const p = await onCreate(draft); pick(p); setDraft(emptyDraft()); }
    catch (e: any) { setCreateError(e.message ?? 'Failed to create - please try again.'); }
    setCreating(false);
  }

  if (selected) return (
    <div className="party-card">
      <div className="party-card-icon"><Ic.Institution /></div>
      <div className="party-card-info">
        <div className="party-detail-row">
          <span>Legal Entity Name</span>
          <strong>{selected.name}</strong>
        </div>
        <div className="party-detail-row">
          <span>Legal Entity Address</span>
          <strong>{formatPartyAddress(selected) || 'No address on file'}</strong>
        </div>
      </div>
      <button className="party-card-clear" onClick={() => onSelect(null as any)}><Ic.X /></button>
    </div>
  );

  return (
    <div>
      <div className="search-wrapper">
        <span className="search-icon"><Ic.Search /></span>
        <input type="text" className="search-input" placeholder={`Search ${label}...`}
          value={query} onChange={e => search(e.target.value)}
          onFocus={() => query && setShowResults(true)}
          onBlur={() => setTimeout(() => setShowResults(false), 200)}
          autoComplete="off" autoCorrect="off" spellCheck={false} />
        {showResults && (
          <div className="search-results">
            {loading && <div className="search-no-results">Searching...</div>}
            {!loading && results.length === 0 && (
              <div className="search-no-results">
                No results for "{query}".<br />
                <button className="add-btn" style={{ marginTop: 8 }}
                  onClick={() => { setShowCreate(true); setDraft({ ...emptyDraft(), name: query }); setShowResults(false); }}>
                  <Ic.Plus /> Create new {label}
                </button>
              </div>
            )}
            {results.map(p => (
              <div key={p.legalPartyId} className="search-result-item" onMouseDown={() => pick(p)}>
                <div className="search-result-name">{p.name}</div>
                <div className="search-result-meta">{[p.city, p.countryName].filter(Boolean).join(', ')}</div>
              </div>
            ))}
          </div>
        )}
      </div>
      {!showResults && results.length === 0 && query.length > 1 && !showCreate && (
        <button className="add-btn" onClick={() => { setShowCreate(true); setDraft({ ...emptyDraft(), name: query }); }}>
          <Ic.Plus /> Create new {label}
        </button>
      )}
      {showCreate && (
        <div className="create-panel">
          <div className="create-panel-title"><Ic.Pen /> Create New {label}</div>
          <div className="grid-2" style={{ marginBottom: 12 }}>
            <div className="field"><label>Name <span className="req">*</span></label>
              <input value={draft.name} onChange={e => setDraft(d => ({ ...d, name: e.target.value }))} /></div>
            <div className="field"><label>Registration No.</label>
              <input value={draft.registrationNumber ?? ''} onChange={e => setDraft(d => ({ ...d, registrationNumber: e.target.value }))} /></div>
            <div className="field"><label>Street</label>
              <input value={draft.street1 ?? ''} onChange={e => setDraft(d => ({ ...d, street1: e.target.value }))} /></div>
            <div className="field"><label>City</label>
              <input value={draft.city ?? ''} onChange={e => setDraft(d => ({ ...d, city: e.target.value }))} /></div>
            <div className="field"><label>State / Region</label>
              <input value={draft.state ?? ''} onChange={e => setDraft(d => ({ ...d, state: e.target.value }))} /></div>
            <div className="field"><label>Zip / Post Code</label>
              <input value={draft.zipCode ?? ''} onChange={e => setDraft(d => ({ ...d, zipCode: e.target.value }))} /></div>
            <div className="field" style={{ gridColumn: '1/-1' }}>
              <SelectField label="Country" value={draft.countryId ?? ''}
                onChange={v => setDraft(d => ({ ...d, countryId: Number(v) }))}>
                <option value="">Select country</option>
                {countries.map(c => <option key={c.countryId} value={c.countryId}>{c.countryName}</option>)}
              </SelectField>
            </div>
          </div>
          {createError && <div className="inline-error"><Ic.AlertTriangle />{createError}</div>}
          <div className="create-actions">
            <button className="submit-btn" style={{ flex: 1 }} onClick={handleCreate} disabled={creating || !draft.name?.trim()}>
              {creating ? <><div className="spinner" />Saving...</> : `Save ${label}`}
            </button>
            <button className="btn-cancel" onClick={() => { setShowCreate(false); setCreateError(null); }}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

// â"€â"€ SignatoryPanel â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€
function SignatoryPanel({ label, signatories, onChange, disabled }: {
  label: string; signatories: Signatory[]; onChange: (s: Signatory[]) => void; disabled?: boolean;
}) {
  const [emailErrors, setEmailErrors] = useState<Record<string, string>>({});

  function add() { onChange([...signatories, emptySig()]); }
  function remove(id: string) {
    onChange(signatories.filter(s => s.id !== id));
    setEmailErrors(prev => { const e = { ...prev }; delete e[id]; return e; });
  }
  function update(id: string, field: keyof Signatory, val: string) {
    onChange(signatories.map(s => s.id === id ? { ...s, [field]: val } : s));
    if (field === 'email') setEmailErrors(prev => ({ ...prev, [id]: '' }));
  }
  function validateEmail(id: string, val: string) {
    if (val && !isValidEmail(val)) setEmailErrors(prev => ({ ...prev, [id]: 'Please enter a valid email address' }));
    else setEmailErrors(prev => ({ ...prev, [id]: '' }));
  }

  return (
    <div>
      <div className="signatories-list">
        {signatories.map((s, idx) => (
          <div key={s.id} className="signatory-row">
            <div className="field">
              <label><span className="sig-number">{idx + 1}</span> Full Name <span className="req">*</span></label>
              <input value={s.name} onChange={e => update(s.id, 'name', e.target.value)} placeholder="Jane Smith" disabled={disabled} />
            </div>
            <div className="field">
              <label>Email Address <span className="req">*</span></label>
              <input type="email" value={s.email}
                className={emailErrors[s.id] ? 'input-error' : ''}
                onChange={e => update(s.id, 'email', e.target.value)}
                onBlur={e => validateEmail(s.id, e.target.value)}
                placeholder="jane@company.com" disabled={disabled} />
              {emailErrors[s.id] && <span className="field-error">{emailErrors[s.id]}</span>}
            </div>
            <button className="remove-btn" onClick={() => remove(s.id)} title="Remove" disabled={disabled}><Ic.Trash /></button>
          </div>
        ))}
      </div>
      {signatories.length === 0 && <div className="no-signatories">No {label.toLowerCase()} signatories added yet.</div>}
      <button className="add-btn" onClick={add} disabled={disabled}><Ic.Plus /> Add {label} Signatory</button>
    </div>
  );
}

// â"€â"€ FileDropzone â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€
function FileDropzone({ file, onFile }: { file: File | null; onFile: (f: File | null) => void }) {
  const [drag, setDrag] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  function handle(f: File | undefined) {
    if (!f) return;
    if (!['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/msword'].includes(f.type)) {
      setFileError('Only PDF or DOCX files are accepted.'); return;
    }
    if (f.size > 20 * 1024 * 1024) { setFileError('File must be under 20 MB.'); return; }
    setFileError(null); onFile(f);
  }

  if (file) return (
    <div className="file-selected">
      <div className="file-selected-icon"><Ic.FileText /></div>
      <div className="file-selected-name">{file.name}</div>
      <div className="file-selected-size">{(file.size / 1024).toFixed(0)} KB</div>
      <button className="party-card-clear" onClick={() => onFile(null)}><Ic.X /></button>
    </div>
  );

  return (
    <>
      <div className={`dropzone ${drag ? 'drag-over' : ''}`}
        onDragOver={e => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={e => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files[0]); }}
        onClick={() => input.current?.click()}>
        <div className="dropzone-icon"><Ic.Upload /></div>
        <div className="dropzone-text">
          <strong>Click to browse</strong> or drag &amp; drop<br />
          <span className="dropzone-sub">PDF or DOCX - Max 20 MB</span>
        </div>
        <input ref={input} type="file" accept=".pdf,.docx,.doc" style={{ display: 'none' }}
          onChange={e => handle(e.target.files?.[0])} />
      </div>
      {fileError && <div className="inline-error" style={{ marginTop: 10 }}><Ic.AlertTriangle />{fileError}</div>}
    </>
  );
}

// â"€â"€ IntakeFieldRenderer â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€
function RenderField({ f, val, onChange }: { f: any; val: string; onChange: (v: string) => void }) {
  const id    = f.fieldId ?? f.customFieldId ?? f.id;
  const label = f.fieldDisplayName ?? f.displayName ?? f.fieldLabel ?? f.fieldName ?? f.name ?? 'Field';
  const type  = (f.fieldType ?? f.type ?? 'Text') as string;
  const isReq = f.isRequired ?? f.required ?? false;
  const hint  = f.helpText ?? f.description ?? '';
  const rawOpts = f.fieldOptions ?? f.selectOptions ?? f.options ?? [];
  const opts: { value: string; label: string }[] = Array.isArray(rawOpts)
    ? rawOpts.map((o: any) => ({ value: String(o.optionId ?? o.id ?? o.key ?? o.value ?? ''), label: String(o.optionName ?? o.optionValue ?? o.name ?? o.label ?? o.value ?? '') }))
    : Object.entries(rawOpts).map(([k, v]) => ({ value: k, label: v as string }));
  const isTextArea = type === 'TextArea' || type === 'MultiLineText';
  const isDropdown = type === 'DropDown' || type === 'Dropdown' || type === 'Select' || opts.length > 0;
  const isDate     = type === 'Date' || type === 'DateTime';
  const isNumber   = type === 'Number' || type === 'Numeric';
  const isCheckbox = type === 'Checkbox' || type === 'Boolean';
  const colSpan    = isTextArea ? { gridColumn: '1/-1' } : {};

  if (isDate) return <div key={id} style={colSpan}><DateField label={label} value={val} onChange={onChange} required={isReq} />{hint && <span className="field-hint">{hint}</span>}</div>;
  if (isDropdown) return <div key={id} style={colSpan}><SelectField label={label} value={val} onChange={onChange} required={isReq}><option value="">Select</option>{opts.map(o => <option key={o.value} value={o.label}>{o.label}</option>)}</SelectField>{hint && <span className="field-hint">{hint}</span>}</div>;
  return (
    <div key={id} className="field" style={colSpan}>
      <label>{label}{isReq && <span className="req"> *</span>}</label>
      {isCheckbox ? (
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginTop: 4 }}>
          <input type="checkbox" checked={val === 'true'} onChange={e => onChange(e.target.checked ? 'true' : 'false')} />
          <span style={{ fontSize: '0.82rem', color: 'var(--t3)' }}>Yes</span>
        </label>
      ) : isTextArea ? (
        <textarea value={val} onChange={e => onChange(e.target.value)} rows={3} />
      ) : isNumber ? (
        <input type="number" value={val} onChange={e => onChange(e.target.value)} />
      ) : (
        <input type="text" value={val} onChange={e => onChange(e.target.value)} />
      )}
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}

function collectIntakeFields(g: any): any[] {
  const direct = g.fields ?? g.customFields ?? g.formFields ?? [];
  if (direct.length > 0) return direct;
  return (g.sections ?? g.fieldSections ?? []).flatMap((s: any) => s.fields ?? s.customFields ?? []);
}

function intakeFieldId(f: any, fallback?: number): number {
  return Number(f.fieldId ?? f.customFieldId ?? f.id ?? fallback ?? 0);
}

function intakeFieldLabel(f: any): string {
  return f.fieldDisplayName ?? f.displayName ?? f.fieldLabel ?? f.fieldName ?? f.name ?? '';
}

function IntakeFieldRenderer({ groups, values, onChange }: {
  groups: any[]; values: Record<number, string>; onChange: (id: number, val: string) => void;
}) {
  if (!groups?.length) return null;
  return (
    <>
      {groups.map((g: any, gi: number) => {
        const groupName: string = g.groupName ?? g.fieldGroupName ?? g.name ?? '';
        if (HIDDEN_GROUPS.some(h => groupName.toLowerCase().includes(h))) return null;
        const groupKey = g.groupId ?? g.fieldGroupId ?? g.id ?? gi;
        const allFields = collectIntakeFields(g);
        const visible = allFields.filter((f: any) => {
          const lbl = intakeFieldLabel(f).toLowerCase();
          return !HIDDEN_FIELD_LABELS.some(h => lbl.includes(h));
        });
        if (!visible.length) return null;
        return (
          <div key={groupKey} style={{ marginBottom: 20 }}>
            {groupName && <div className="field-group-title">{groupName}</div>}
            <div className="grid-2">
              {visible.map((f: any, fi: number) => {
                const id = intakeFieldId(f, fi);
                return <RenderField key={id} f={f} val={values[id] ?? ''} onChange={v => onChange(Number(id), v)} />;
              })}
            </div>
          </div>
        );
      })}
    </>
  );
}

// â"€â"€ UserSelect â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€
function formatPartyAddress(party: any): string {
  if (!party) return '';
  if (party.fullAddress) return String(party.fullAddress);
  if (party.address) return String(party.address);
  const parts = [
    party.street1 ?? party.street,
    party.city ?? party.cityName,
    party.state ?? party.stateName,
    party.zipCode ?? party.zip ?? party.pinCode,
    party.countryName ?? party.country,
  ].map(v => String(v ?? '').trim()).filter(Boolean);
  return parts.join(', ');
}

function getCustomFieldEntries(values: Record<number, string>, groups: any[]) {
  const fieldMeta = new Map<string, { label: string; order: number }>();
  let fieldOrder = 0;
  groups.forEach((g: any) => {
    collectIntakeFields(g).forEach((f: any) => {
      const id = intakeFieldId(f);
      if (!id) return;
      const label = intakeFieldLabel(f);
      if (!fieldMeta.has(String(id))) {
        fieldMeta.set(String(id), { label: label || `Field ${id}`, order: fieldOrder });
      }
      fieldOrder += 1;
    });
  });

  return Object.entries(values)
    .filter(([, v]) => v !== '' && v != null)
    .map(([id, val], idx) => {
      const meta = fieldMeta.get(String(id));
      return {
        id,
        val,
        label: meta?.label ?? `Field ${id}`,
        order: meta?.order ?? Number.MAX_SAFE_INTEGER + idx,
      };
    })
    .sort((a, b) => a.order - b.order || Number(a.id) - Number(b.id));
}

function UserSelect({ label, selected, onSelect }: {
  label: string; selected: LeahUser | null; onSelect: (u: LeahUser | null) => void;
}) {
  const [users, setUsers] = useState<LeahUser[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0, width: 0 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/master/users?perPage=200')
      .then(r => r.ok ? r.json() : { users: [] })
      .then(d => { setUsers(d.users ?? []); setLoaded(true); })
      .catch(() => setLoaded(true));
  }, []);

  function calcPos() {
    if (!btnRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - r.bottom;
    const top = spaceBelow < 300 ? Math.max(8, r.top - 380 - 4) : r.bottom + 4;
    setMenuPos({ top, left: r.left, width: r.width });
  }

  useEffect(() => {
    if (!open) return;
    function close(e: MouseEvent) {
      const t = e.target as Node;
      if (btnRef.current?.contains(t) || menuRef.current?.contains(t)) return;
      setOpen(false);
    }
    function repos() { calcPos(); }
    document.addEventListener('mousedown', close);
    window.addEventListener('scroll', repos, true);
    window.addEventListener('resize', repos);
    return () => {
      document.removeEventListener('mousedown', close);
      window.removeEventListener('scroll', repos, true);
      window.removeEventListener('resize', repos);
    };
  }, [open]);

  const q = query.trim().toLowerCase();
  const filtered = q
    ? users.filter(u => [u.fullName, u.email, u.departmentName].some(v => String(v ?? '').toLowerCase().includes(q)))
    : users;

  return (
    <div className="field user-select">
      <label>{label}<span className="req"> *</span></label>
      <button type="button" ref={btnRef} className="select-control user-select-control"
        onClick={() => { if (!open) calcPos(); setOpen(o => !o); setQuery(''); }}>
        <span>
          <strong>{selected ? selected.fullName : 'Default user'}</strong>
          {selected && <em>{selected.departmentName || 'No department'}</em>}
        </span>
        <span className="select-chevron"><Ic.Chevron /></span>
      </button>
      {selected && <span className="user-hint"><Ic.Mail />{selected.email} · {selected.departmentName || 'No department'}</span>}
      {open && createPortal(
        <div className="select-menu user-select-menu" ref={menuRef}
          style={{ position: 'fixed', top: menuPos.top, left: menuPos.left, width: menuPos.width, zIndex: 99999 }}>
          <div className="user-search">
            <Ic.Search />
            <input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by name, email, or department" />
          </div>
          <button type="button" className={`select-option user-option ${!selected ? 'selected' : ''}`}
            onClick={() => { onSelect(null); setOpen(false); }}>
            <span>Default user</span>
            <small>Uses the configured service account</small>
          </button>
          {!loaded && <div className="search-no-results">Loading users...</div>}
          {loaded && filtered.length === 0 && <div className="search-no-results">No matching users</div>}
          {filtered.map(u => (
            <button type="button" key={u.userId}
              className={`select-option user-option ${selected?.userId === u.userId ? 'selected' : ''}`}
              onClick={() => { onSelect(u); setOpen(false); }}>
              <span>{u.fullName}</span>
              <small>{u.email} · {u.departmentName || 'No department'}</small>
            </button>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
}

// -- SubSection wrapper â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€
function SubSection({ icon, title, desc, children, required }: {
  icon: React.ReactNode; title: string; desc?: string; children: React.ReactNode; required?: boolean;
}) {
  return (
    <div className="sub-section">
      <div className="sub-header">
        <div className="sub-icon-box">{icon}</div>
          <div>
          <div className="sub-title">{title}{required && <span className="required-chip">Required</span>}</div>
          {desc && <div className="sub-desc">{desc}</div>}
        </div>
      </div>
      <div className="sub-body">{children}</div>
    </div>
  );
}

// â"€â"€ Confirmation Modal â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€
function wrapCanvasText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  words.forEach(word => {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  });
  if (current) lines.push(current);
  return lines;
}

function TemplatePreviewModal({ preview, onClose }: {
  preview: { name: string; url?: string; type?: string; blob?: Blob; loading?: boolean; error?: string };
  onClose: () => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const isPdf = preview.type?.includes('pdf');
  const isDocx = preview.type?.includes('wordprocessingml') || preview.type?.includes('msword') || preview.name.toLowerCase().endsWith('.docx');

  useEffect(() => {
    if (!preview.blob || !isDocx || !hostRef.current) return;
    let cancelled = false;
    const host = hostRef.current;
    host.innerHTML = '';
    import('docx-preview')
      .then(({ renderAsync }) => {
        if (cancelled) return;
        return renderAsync(preview.blob as Blob, host, undefined, {
          className: 'docx-preview-doc',
          inWrapper: false,
          ignoreWidth: false,
          ignoreHeight: false,
          breakPages: true,
        });
      })
      .catch(() => {
        if (host) host.innerHTML = '<div class="preview-state">Unable to render this Word template preview.</div>';
      });
    return () => { cancelled = true; };
  }, [preview.blob, isDocx]);

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-box template-preview-modal">
        <div className="modal-header">
          <div className="modal-header-icon"><Ic.Eye /></div>
          <div>
            <div className="modal-header-title">{preview.name}</div>
            <div className="modal-header-sub">Template preview</div>
          </div>
        </div>
        <div className="modal-body">
          {preview.loading && <div className="preview-state"><div className="spinner-dark" />Loading preview...</div>}
          {preview.error && <div className="error-banner"><Ic.AlertTriangle />{preview.error}</div>}
          {preview.url && isPdf && <iframe className="template-preview-frame" src={preview.url} title="Template preview" />}
          {preview.blob && isDocx && <div className="docx-preview-host" ref={hostRef} />}
          {preview.url && !isPdf && !isDocx && (
            <div className="preview-state">
              <Ic.FileText />
              <span>This file type cannot be rendered in the browser preview.</span>
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn-cancel" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

  function ConfirmModal({ form, templates, intakeFieldGroups, onConfirm, onCancel, busy, errorMsg }: {
  form: NdaFormState;
  templates: any[];
  intakeFieldGroups: any[];
  onConfirm: () => void;
  onCancel: () => void;
  busy: boolean;
  errorMsg: string | null;
}) {
  const templateName = form.mode === 'author'
    ? (form.selectedTemplateId
      ? (templates.find(t => t.contractTemplateId === form.selectedTemplateId)?.contractTemplateName ?? 'Unknown Template')
      : 'Leah auto-select by rules')
    : (form.uploadedFile?.name ?? 'Uploaded File');

  const allSignatories = [
    ...form.internalSignatories.filter(s => s.name || s.email).map(s => ({ ...s, type: 'Legal Entity' })),
    ...form.externalSignatories.filter(s => s.name || s.email).map(s => ({ ...s, type: 'Counterparty' })),
  ];
  const counterpartyAddress = formatPartyAddress(form.counterparty);
  const legalEntityAddress = formatPartyAddress(form.legalEntity);

  const cfEntries = getCustomFieldEntries(form.customFieldValues, intakeFieldGroups);

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="modal-box">
        <div className="modal-header">
          <div className="modal-header-icon"><Ic.ClipboardCheck /></div>
          <div>
            <div className="modal-header-title">Review & Confirm Submission</div>
            <div className="modal-header-sub">Please review all details before submitting the NDA request.</div>
          </div>
        </div>

        <div className="modal-body">
          {/* Parties */}
          <div>
            <div className="modal-section-title">Party Details</div>
            <div className="modal-row">
              <div className="modal-row-label">Counterparty</div>
              <div className="modal-row-value">{form.counterparty?.name ?? '-'}</div>
            </div>
            <div className="modal-row">
              <div className="modal-row-label">Counterparty Address</div>
              <div className="modal-row-value">{counterpartyAddress || 'No address on file'}</div>
            </div>
            <div className="modal-row">
              <div className="modal-row-label">Legal Entity</div>
              <div className="modal-row-value">{form.legalEntity?.name ?? '-'}</div>
            </div>
            <div className="modal-row">
              <div className="modal-row-label">Legal Entity Address</div>
              <div className="modal-row-value">{legalEntityAddress || 'No address on file'}</div>
            </div>
            <div className="modal-row">
              <div className="modal-row-label">Requestor</div>
              <div className="modal-row-value">{form.requestorUser ? `${form.requestorUser.fullName} (${form.requestorUser.email})` : 'Default user'}</div>
            </div>
            <div className="modal-row">
              <div className="modal-row-label">Assignee</div>
              <div className="modal-row-value">{form.assigneeUser ? `${form.assigneeUser.fullName} (${form.assigneeUser.email})` : 'Default user'}</div>
            </div>
          </div>

          {/* Contract details */}
          <div>
            <div className="modal-section-title">Contract Details</div>
            <div className="modal-row">
              <div className="modal-row-label">Type</div>
              <div className="modal-row-value">{form.mode === 'author' ? 'Generate from existing templates' : 'Upload counterparty paper'}</div>
            </div>
            <div className="modal-row">
              <div className="modal-row-label">{form.mode === 'author' ? 'Template' : 'Document'}</div>
              <div className="modal-row-value">{templateName}</div>
            </div>
            {cfEntries.map(({ id, val, label }) => (
              <div key={id} className="modal-row">
                <div className="modal-row-label">{label}</div>
                <div className="modal-row-value">{String(val)}</div>
              </div>
            ))}
          </div>

          {/* Signature details */}
          <div>
            <div className="modal-section-title">Signature Details</div>
            {allSignatories.length > 0 && (
              <table className="modal-sig-table">
                <thead>
                  <tr><th>Name</th><th>Email</th><th>Type</th></tr>
                </thead>
                <tbody>
                  {allSignatories.map(s => (
                    <tr key={s.id}>
                      <td>{s.name || '-'}</td>
                      <td>{s.email || '-'}</td>
                      <td><span className={`modal-sig-badge ${s.type === 'Legal Entity' ? 'internal' : 'external'}`}>{s.type}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <div className="modal-row">
              <div className="modal-row-label">Auto E-Sign</div>
              <div className="modal-row-value" style={{ color: form.autoESign ? 'var(--green)' : 'var(--t3)', fontWeight: 600 }}>
                {form.autoESign ? 'Enabled' : 'Disabled'}
              </div>
            </div>
            {form.autoESign && (
              <div className="modal-row">
                <div className="modal-row-label">Email Subject</div>
                <div className="modal-row-value">{form.eSignSubject || '-'}</div>
              </div>
            )}
            {form.autoESign && (
              <div className="modal-row">
                <div className="modal-row-label">Message</div>
                <div className="modal-row-value">{form.eSignMessage || '-'}</div>
              </div>
            )}
          </div>

          {errorMsg && <div className="error-banner"><Ic.AlertTriangle />{errorMsg}</div>}
        </div>

        <div className="modal-footer">
          <button className="btn-cancel" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className="submit-btn" onClick={onConfirm} disabled={busy}>
            {busy ? <><div className="spinner" />Submitting...</> : <><Ic.Send />Confirm &amp; Submit</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// â"€â"€ Success Confirmation â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€
function Confirmation({ requestId, counterpartyName, eSignTriggered, form, templates, intakeFieldGroups, onReset }: {
  requestId: number; counterpartyName: string; eSignTriggered: boolean;
  form: NdaFormState; templates: any[]; intakeFieldGroups: any[]; onReset: () => void;
}) {
  function downloadReceipt() {
    const templateName = form.mode === 'author'
      ? (templates.find(t => t.contractTemplateId === form.selectedTemplateId)?.contractTemplateName ?? 'Leah auto-select by rules')
      : (form.uploadedFile?.name ?? 'Uploaded document');
    const signatories = [
      ...form.internalSignatories.filter(s => s.name || s.email).map(s => ({ ...s, type: 'Legal Entity' })),
      ...form.externalSignatories.filter(s => s.name || s.email).map(s => ({ ...s, type: 'Counterparty' })),
    ];
    const fieldLines = getCustomFieldEntries(form.customFieldValues, intakeFieldGroups)
      .map(({ label, val }) => `${label}: ${String(val)}`);
    const lines = [
      'Extreme Networks NDA Submission Receipt',
      `Reference ID: ${requestId}`,
      `Downloaded On: ${new Date().toLocaleString()}`,
      '',
      'Party Details',
      `Counterparty: ${form.counterparty?.name ?? 'N/A'}`,
      `Counterparty Address: ${formatPartyAddress(form.counterparty) || 'No address on file'}`,
      `Legal Entity: ${form.legalEntity?.name ?? 'N/A'}`,
      `Legal Entity Address: ${formatPartyAddress(form.legalEntity) || 'No address on file'}`,
      `Requestor: ${form.requestorUser ? `${form.requestorUser.fullName} (${form.requestorUser.email})` : 'Default user'}`,
      `Assignee: ${form.assigneeUser ? `${form.assigneeUser.fullName} (${form.assigneeUser.email})` : 'Default user'}`,
      '',
      'Contract Details',
      `Type: ${form.mode === 'author' ? 'Generate from existing templates' : 'Upload counterparty paper'}`,
      `Template/Document: ${templateName}`,
      ...fieldLines,
      '',
      'Signature Details',
      `Auto E-Sign: ${eSignTriggered ? 'Queued' : 'Off'}`,
      `Email Subject: ${form.eSignSubject || 'N/A'}`,
      `Message: ${form.eSignMessage || 'N/A'}`,
      ...signatories.map(s => `Signatory (${s.type}): ${s.name || 'N/A'} <${s.email || 'N/A'}>`),
    ];
    const canvas = document.createElement('canvas');
    const scale = 2;
    const width = 920;
    const pad = 44;
    const rowHeight = 28;
    const height = Math.max(720, pad * 2 + 92 + lines.length * rowHeight);
    canvas.width = width * scale;
    canvas.height = height * scale;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(scale, scale);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#eef3fd';
    ctx.fillRect(0, 0, width, 118);
    ctx.fillStyle = '#1a3d96';
    ctx.font = '700 28px Arial, sans-serif';
    ctx.fillText('Extreme Networks NDA Submission Receipt', pad, 54);
    ctx.font = '600 15px Arial, sans-serif';
    ctx.fillText(`Reference ID: ${requestId}`, pad, 84);
    ctx.strokeStyle = '#dde1eb';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, 132);
    ctx.lineTo(width - pad, 132);
    ctx.stroke();

    let y = 164;
    lines.slice(2).forEach(line => {
      if (!line) { y += 14; return; }
      const isSection = !line.includes(':');
      ctx.font = isSection ? '700 13px Arial, sans-serif' : '500 14px Arial, sans-serif';
      ctx.fillStyle = isSection ? '#2a5fdb' : '#15202e';
      if (isSection) {
        ctx.fillText(line.toUpperCase(), pad, y);
        y += 12;
        ctx.strokeStyle = '#eef0f5';
        ctx.beginPath();
        ctx.moveTo(pad, y);
        ctx.lineTo(width - pad, y);
        ctx.stroke();
        y += 18;
        return;
      }
      const wrapped = wrapCanvasText(ctx, line, width - pad * 2);
      wrapped.forEach(part => {
        ctx.fillText(part, pad, y);
        y += rowHeight;
      });
    });

    canvas.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nda-submission-${requestId}-receipt.png`;
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  }

  return (
    <div className="confirmation">
      <div className="confirmation-icon"><Ic.CheckCircle /></div>
      <h2>NDA Request Submitted</h2>
      <p>Your NDA has been created in Leah CLM and is now being processed.</p>
      <div className="confirmation-ref">REF # {requestId}</div>
      <div className="confirmation-pills">
        <div className="confirmation-pill"><Ic.FileText />Contract Created</div>
        <div className={`confirmation-pill ${eSignTriggered ? 'green' : ''}`}>
          <Ic.Send />{eSignTriggered ? 'E-Signature Queued' : 'E-Signature Off'}
        </div>
        {counterpartyName && <div className="confirmation-pill"><Ic.Handshake />{counterpartyName}</div>}
      </div>
      {eSignTriggered && (
        <p style={{ fontSize: '0.78rem', color: 'var(--t3)', marginBottom: 20 }}>
          Signatories will receive an email once the document is generated (typically within 1-2 minutes).
        </p>
      )}
      <div className="confirmation-actions">
        <button className="receipt-btn" onClick={downloadReceipt}><Ic.Download />Download Receipt</button>
        <button className="new-request-btn" onClick={onReset}>Submit Another Request</button>
      </div>
    </div>
  );
}

// â"€â"€ Pane / Step config â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€
const STEPS = [
  { id: 0, title: 'Parties & Ownership',  sub: 'Counterparty, Legal Entity, Requestor' },
  { id: 1, title: 'Contract Details',      sub: 'Type, Template, Terms'                },
  { id: 2, title: 'Signatories & E-Sign',  sub: 'Recipients, Auto-sign'               },
];

// â"€â"€ Main â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€
const DEFAULT_STATE: NdaFormState = {
  mode: 'author', autoESign: true,
  counterparty: null, legalEntity: null,
  internalSignatories: [emptySig()], externalSignatories: [emptySig()],
  selectedTemplateId: null, uploadedFile: null,
  customFieldValues: {}, eSignSubject: 'Leah CLM - Signature Request for Contract',
  eSignMessage: 'Please review and sign the NDA at your convenience.',
  requestorUser: null, assigneeUser: null,
};

export default function NdaForm({ intakeFieldGroups, templates, loading, onBack }: {
  intakeFieldGroups: any[]; templates: any[]; loading: boolean; onBack?: () => void;
}) {
  const [form, setForm] = useState<NdaFormState>(DEFAULT_STATE);
  const [pane, setPane] = useState(0);
  const [donePanes, setDonePanes] = useState<Set<number>>(new Set());
  const [showConfirm, setShowConfirm] = useState(false);
  const [templatePreview, setTemplatePreview] = useState<{ name: string; url?: string; type?: string; blob?: Blob; loading?: boolean; error?: string } | null>(null);
  const [navError, setNavError] = useState<string | null>(null);
  const { phase, result, errorMsg, submit, reset } = useNdaSubmit();

  const filledSignatories = [...form.internalSignatories, ...form.externalSignatories].filter(s => s.name.trim() || s.email.trim());
  const hasValidSignatory = filledSignatories.some(s => s.name.trim() && isValidEmail(s.email) && !!s.email.trim());
  const hasIncompleteSignatory = filledSignatories.some(s => !s.name.trim() || !s.email.trim() || !isValidEmail(s.email));

  // Pre-compute required intake fields for pane 1 so we can block "Next"
  // if required fields are missing.
  const requiredIntakeFields = (intakeFieldGroups ?? []).flatMap((g: any) => {
    const groupName: string = g.groupName ?? g.fieldGroupName ?? g.name ?? '';
    if (HIDDEN_GROUPS.some(h => groupName.toLowerCase().includes(h))) return [];
    const allFields = collectIntakeFields(g);
    return allFields.map((f: any, fi: number) => {
      const label = intakeFieldLabel(f);
      if (HIDDEN_FIELD_LABELS.some(h => label.toLowerCase().includes(h))) return null;
      const isReq = f.isRequired ?? f.required ?? false;
      if (!isReq) return null;
      const id = intakeFieldId(f, fi);
      if (!id) return null;
      return { id, label: label || `Field ${id}` };
    }).filter(Boolean) as { id: number; label: string }[];
  });

  const intakeRequiredOk =
    requiredIntakeFields.length === 0 ||
    requiredIntakeFields.every(({ id }) => {
      const v = form.customFieldValues[id];
      return v != null && String(v).trim() !== '';
    });

  const canSubmit = !!form.counterparty?.clientId && !!form.legalEntity?.legalPartyId &&
    (form.mode === 'author' ? true : !!form.uploadedFile) &&
    intakeRequiredOk &&
    (!form.autoESign || (!!form.eSignSubject.trim() && hasValidSignatory && !hasIncompleteSignatory));

  function getReviewError(): string | null {
    if (!form.counterparty?.clientId) return 'Counterparty is required to submit.';
    if (!form.legalEntity?.legalPartyId) return 'Legal Entity is required to submit.';
    if (form.mode === 'upload' && !form.uploadedFile) return 'Please upload the NDA draft to submit.';
    if (!intakeRequiredOk) {
      const missing = requiredIntakeFields.filter(({ id }) => {
        const v = form.customFieldValues[id];
        return v == null || String(v).trim() === '';
      });
      const first = missing[0]?.label ?? 'a required field';
      const more = missing.length > 1 ? ` (+${missing.length - 1} more)` : '';
      return `Missing required field: ${first}${more}`;
    }
    if (form.autoESign) {
      if (!form.eSignSubject?.trim()) return 'Email Subject is required to auto-send signatures.';
      if (!hasValidSignatory) return 'Add at least one complete signatory to submit.';
      if (hasIncompleteSignatory) return 'Full name and email are required for every signature recipient.';
    }
    return null;
  }

  function getPaneNextError(targetPane: number): string | null {
    if (targetPane === 0) {
      if (!form.counterparty?.clientId) return 'Counterparty is required to continue.';
      if (!form.legalEntity?.legalPartyId) return 'Legal Entity is required to continue.';
      return null;
    }
    if (targetPane === 1) {
      if (form.mode === 'author') {
        if (!templates?.length) return 'Please select an NDA template to continue.';
      } else {
        if (!form.uploadedFile) return 'Please upload the NDA draft to continue.';
      }

      // Agreement Terms required fields
      if ((intakeFieldGroups?.length ?? 0) > 0 && requiredIntakeFields.length > 0) {
        const missing = requiredIntakeFields.filter(({ id }) => {
          const v = form.customFieldValues[id];
          return v == null || String(v).trim() === '';
        });
        if (missing.length > 0) {
          const first = missing[0]?.label ?? 'a required field';
          const more = missing.length > 1 ? ` (+${missing.length - 1} more)` : '';
          return `Missing required field: ${first}${more}`;
        }
      }
      return null;
    }
    return null;
  }

  useEffect(() => {
    if (templates.length > 0 && !form.selectedTemplateId)
      setForm(f => ({ ...f, selectedTemplateId: templates[0].contractTemplateId }));
  }, [templates]);

  useEffect(() => {
    if (!intakeFieldGroups?.length) return;
    const autoVals: Record<number, string> = {};
    intakeFieldGroups.forEach((g: any) => {
      const all = [...(g.fields ?? g.customFields ?? g.formFields ?? []),
        ...((g.sections ?? g.fieldSections ?? []).flatMap((s: any) => s.fields ?? s.customFields ?? []))];
      all.forEach((f: any) => {
        const lbl = (f.fieldDisplayName ?? f.displayName ?? f.fieldLabel ?? f.fieldName ?? '').toLowerCase();
        const autoVal = Object.entries(AUTO_FILL_FIELDS).find(([k]) => lbl.includes(k))?.[1];
        if (autoVal) { const id = Number(f.fieldId ?? f.customFieldId ?? f.id); if (id) autoVals[id] = autoVal; }
      });
    });
    if (Object.keys(autoVals).length > 0)
      setForm(f => ({ ...f, customFieldValues: { ...autoVals, ...f.customFieldValues } }));
  }, [intakeFieldGroups]);

  function set<K extends keyof NdaFormState>(key: K, val: NdaFormState[K]) {
    setNavError(null);
    setForm(f => ({ ...f, [key]: val }));
  }

  async function createParty(draft: CreateLegalPartyPayload): Promise<LegalParty> {
    const res = await fetch('/api/master/legal-party', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draft),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  function goNext() {
    const err = getPaneNextError(pane);
    if (err) {
      setNavError(err);
      return;
    }
    setNavError(null);
    setDonePanes(prev => new Set(prev).add(pane));
    setPane(p => Math.min(p + 1, 2));
  }
  function goBack() { setNavError(null); setPane(p => Math.max(p - 1, 0)); }
  function goPane(n: number) {
    if (n < pane || donePanes.has(n) || n === pane) setPane(n);
    else if (n === pane + 1) goNext();
  }

  function handleConfirm() {
    // When "Let Leah auto-select" is chosen (selectedTemplateId=null), pass the first
    // loaded template as a server-side fallback so process.ts doesn't abort if Leah's
    // template-rule API returns no results for this requestId.
    const fallbackTemplateId = templates[0]?.contractTemplateId ?? undefined;
    submit(form, { fallbackTemplateId });
  }

  async function openTemplatePreview(t: any) {
    const name = t.contractTemplateName ?? 'Template Preview';
    setTemplatePreview({ name, loading: true });
    try {
      const res = await fetch(`/api/master/template-preview?applicationTypeId=1731&contractTemplateId=${encodeURIComponent(t.contractTemplateId)}`);
      if (!res.ok) throw new Error((await res.text()).slice(0, 240) || `Preview failed (${res.status})`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setTemplatePreview({ name, url, blob, type: blob.type || res.headers.get('Content-Type') || 'application/octet-stream' });
    } catch (e: any) {
      setTemplatePreview({ name, error: e?.message ?? 'Preview failed' });
    }
  }

  function closeTemplatePreview() {
    if (templatePreview?.url) URL.revokeObjectURL(templatePreview.url);
    setTemplatePreview(null);
  }

  // Close confirm modal on success
  useEffect(() => {
    if (phase === 'done') setShowConfirm(false);
  }, [phase]);

  const paneHeaders = [
    { title: 'Parties & Ownership', desc: 'Identify the counterparty, your legal entity, and request ownership.' },
    { title: 'Contract Details',     desc: 'Choose how to create the NDA, select a template, and fill in required fields.' },
    { title: 'Signatories & E-Sign', desc: 'Add signatories for both parties and configure auto e-signature.' },
  ];

  // â"€â"€ Success screen â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€
  if (result) {
    return (
      <div className="shell">
        <div className="sidebar">
          <div className="sb-brand">
            <div className="sb-brand-logo">
              <div className="sb-brand-icon"><Ic.EnLogo /></div>
              <div className="sb-brand-name">Extreme Networks</div>
            </div>
            <div className="sb-brand-sub">NDA Request Portal</div>
          </div>
          <div className="sb-steps">
            {STEPS.map(s => (
              <div key={s.id} className="sb-step sb-step-done">
                <div className="sb-step-indicator">
                  <div className="sb-dot"><Ic.Check /></div>
                </div>
                <div className="sb-step-text">
                  <div className="sb-step-title">{s.title}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="main">
          <Confirmation requestId={result.requestId} counterpartyName={form.counterparty?.name ?? ''}
            eSignTriggered={result.eSignTriggered} form={form} templates={templates} intakeFieldGroups={intakeFieldGroups}
            onReset={() => { setForm(DEFAULT_STATE); setPane(0); setDonePanes(new Set()); reset(); }} />
        </div>
      </div>
    );
  }

  // â"€â"€ Loading screen â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€
  if (loading) {
    return (
      <div className="shell">
        <div className="sidebar">
          <div className="sb-brand">
            <div className="sb-brand-logo">
              <div className="sb-brand-icon"><Ic.EnLogo /></div>
              <div className="sb-brand-name">Extreme Networks</div>
            </div>
            <div className="sb-brand-sub">NDA Request Portal</div>
          </div>
        </div>
        <div className="main">
          <div className="loading-overlay">
            <div className="loading-spinner" />
            <p>Loading form data from Leah CLM...</p>
          </div>
        </div>
      </div>
    );
  }

  // â"€â"€ Main form â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€â"€
  return (
    <>
      <div className="shell">
        {/* Sidebar */}
        <div className="sidebar">
          <div className="sb-brand">
            <div className="sb-brand-logo">
              <div className="sb-brand-icon"><Ic.EnLogo /></div>
              <div className="sb-brand-name">Extreme Networks</div>
            </div>
            <div className="sb-brand-sub">NDA Request Portal</div>
          </div>

          <div className="sb-steps">
            {STEPS.map((s, idx) => {
              const isDone   = donePanes.has(s.id);
              const isActive = pane === s.id;
              const cls = `sb-step ${isActive ? 'sb-step-active' : ''} ${isDone ? 'sb-step-done' : ''}`;
              return (
                <div key={s.id} className={cls} onClick={() => goPane(s.id)} style={{ cursor: isDone || isActive ? 'pointer' : 'default' }}>
                  <div className="sb-step-indicator">
                    <div className="sb-dot">
                      {isDone ? <Ic.Check /> : s.id + 1}
                    </div>
                    {idx < STEPS.length - 1 && <div className="sb-connector" />}
                  </div>
                  <div className="sb-step-text">
                    <div className="sb-step-title">{s.title}</div>
                    <div className="sb-step-sub">{s.sub}</div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="sb-footer">
            {onBack && (
              <button className="sb-back-btn" onClick={onBack}>
                <svg viewBox="0 0 14 10" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M13 5H1M6 1L1 5l5 4"/>
                </svg>
                Change contract type
              </button>
            )}
            <div className="sb-footer-text">Secure NDA workflow via Leah CLM</div>
          </div>
        </div>

        {/* Main */}
        <div className="main">
          {/* Header */}
          <div className="main-header">
            <div className="main-header-top">
              <div className="main-title">{paneHeaders[pane].title}</div>
              <div className="main-badge">Step {pane + 1} of 3</div>
            </div>
            <div className="main-desc">{paneHeaders[pane].desc}</div>
            <div className="progress-bar">
              {STEPS.map(s => (
                <div key={s.id} className={`progress-seg ${donePanes.has(s.id) ? 'done' : pane === s.id ? 'active' : ''}`} />
              ))}
            </div>
          </div>

          {/* Body */}
          <div className="main-body">

            {/* â"€â"€ Pane 0: Parties & Ownership â"€â"€ */}
            {pane === 0 && (
              <>
                <SubSection icon={<Ic.Handshake />} title="Counterparty" desc="The external company entering into this NDA" required>
                  <ClientSearch selected={form.counterparty} onSelect={c => set('counterparty', c as any)} />
                </SubSection>

                <SubSection icon={<Ic.Institution />} title="Legal Entity" desc="The Extreme Networks legal entity signing this agreement" required>
                  <PartySearch label="Legal Entity" selected={form.legalEntity}
                    onSelect={p => set('legalEntity', p)} onCreate={createParty} />
                </SubSection>

                <SubSection icon={<Ic.Users />} title="Request Ownership" desc="Default user is used unless a requestor or assignee is selected" required>
                  <div className="grid-2">
                    <UserSelect label="Requestor" selected={form.requestorUser} onSelect={u => set('requestorUser', u)} />
                    <UserSelect label="Assignee"  selected={form.assigneeUser}  onSelect={u => set('assigneeUser', u)} />
                  </div>
                </SubSection>
              </>
            )}

            {/* â"€â"€ Pane 1: Contract Details â"€â"€ */}
            {pane === 1 && (
              <>
                <SubSection icon={<Ic.FileText />} title="Request Type" desc="How would you like to create this NDA?">
                  <div className="rtype-opts">
                    <div className={`rtype-opt ${form.mode === 'author' ? 'chosen' : ''}`} onClick={() => set('mode', 'author')}>
                      <div className="rtype-radio"><div className="rtype-radio-dot" /></div>
                      <div className="rtype-icon"><Ic.Pen /></div>
                      <div className="rtype-label">Generate from existing templates</div>
                      <div className="rtype-desc">Create the NDA from approved Leah templates.</div>
                    </div>
                    <div className={`rtype-opt ${form.mode === 'upload' ? 'chosen' : ''}`} onClick={() => set('mode', 'upload')}>
                      <div className="rtype-radio"><div className="rtype-radio-dot" /></div>
                      <div className="rtype-icon"><Ic.Upload /></div>
                      <div className="rtype-label">Upload counterparty paper</div>
                      <div className="rtype-desc">Attach a draft shared by the counterparty.</div>
                    </div>
                  </div>
                </SubSection>

                {form.mode === 'author' ? (
                  <SubSection icon={<Ic.Clipboard />} title="NDA Template" desc="Select the template Leah will use to generate the document">
                    {templates.length > 0 ? (
                      <div className="tmpl-list">
                        <div
                          className={`tmpl-card auto ${form.selectedTemplateId == null ? 'chosen' : ''}`}
                          onClick={() => set('selectedTemplateId', null)}
                        >
                          <div className="tmpl-card-icon"><Ic.FormInput /></div>
                          <div className="tmpl-card-copy">
                            <div className="tmpl-card-name">Let Leah auto-select template</div>
                            <div className="tmpl-card-desc">Uses configured template rules for this request.</div>
                          </div>
                          <div className="tmpl-card-radio"><div className="tmpl-card-radio-dot" /></div>
                        </div>
                        {templates.map((t: any) => (
                          <div key={t.contractTemplateId}
                            className={`tmpl-card ${form.selectedTemplateId === t.contractTemplateId ? 'chosen' : ''}`}
                            onClick={() => set('selectedTemplateId', t.contractTemplateId)}>
                            <div className="tmpl-card-icon"><Ic.FileText /></div>
                            <div className="tmpl-card-copy">
                              <div className="tmpl-card-name">{t.contractTemplateName}</div>
                              <button
                                type="button"
                                className="preview-link"
                                onClick={e => { e.stopPropagation(); openTemplatePreview(t); }}
                              >
                                <Ic.Eye /> Preview template
                              </button>
                            </div>
                            <div className="tmpl-card-radio"><div className="tmpl-card-radio-dot" /></div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="no-signatories">No templates available.</div>
                    )}
                  </SubSection>
                ) : (
                  <SubSection icon={<Ic.Folder />} title="Contract Document" desc="Upload the counterparty's NDA draft">
                    <FileDropzone file={form.uploadedFile} onFile={f => set('uploadedFile', f)} />
                  </SubSection>
                )}

                {intakeFieldGroups.length > 0 && (
                  <SubSection icon={<Ic.FormInput />} title="Agreement Terms" desc="Provide the NDA-specific information required">
                    <IntakeFieldRenderer groups={intakeFieldGroups} values={form.customFieldValues}
                      onChange={(id, val) => {
                        setNavError(null);
                        setForm(f => ({ ...f, customFieldValues: { ...f.customFieldValues, [id]: val } }));
                      }} />
                  </SubSection>
                )}
              </>
            )}

            {/* â"€â"€ Pane 2: Signatories & E-Sign â"€â"€ */}
            {pane === 2 && (
              <>
                <SubSection icon={<Ic.Send />} title="Signature Settings" desc="Control whether Leah sends the signature request after generation">
                  <div className="signature-settings">
                    <div className="toggle-row compact">
                      <div className="toggle-copy">
                        <div className="toggle-label">Send for signature</div>
                        <div className="toggle-desc">Recipients receive an email once the document is generated.</div>
                      </div>
                      <label className="toggle-switch">
                        <input type="checkbox" checked={form.autoESign} onChange={e => set('autoESign', e.target.checked)} />
                        <div className="toggle-track" />
                        <div className="toggle-thumb" />
                      </label>
                    </div>
                    {form.autoESign && (
                      <div className="signature-message-grid">
                        <div className="field">
                          <label>Email Subject <span className="req">*</span></label>
                          <input value={form.eSignSubject} onChange={e => set('eSignSubject', e.target.value)} />
                        </div>
                        <div className="field">
                          <label>Message</label>
                          <textarea value={form.eSignMessage} onChange={e => set('eSignMessage', e.target.value)} rows={2} />
                        </div>
                      </div>
                    )}
                    {form.autoESign && hasIncompleteSignatory && (
                      <div className="inline-error" style={{ marginTop: 12 }}>
                        <Ic.AlertTriangle />Full name and email address are required for every signature recipient.
                      </div>
                    )}
                    {form.autoESign && !hasValidSignatory && (
                      <div className="inline-error" style={{ marginTop: 12 }}>
                        <Ic.AlertTriangle />Add at least one complete signatory to send for signature.
                      </div>
                    )}
                  </div>
                </SubSection>

                <SubSection icon={<Ic.User />} title="Legal Entity Signatories" desc="Extreme Networks representatives who will sign">
                  <SignatoryPanel label="Legal Entity" signatories={form.internalSignatories}
                    onChange={s => set('internalSignatories', s)} />
                </SubSection>

                <SubSection icon={<Ic.Building />} title="Counterparty Signatories" desc="External party representatives who will sign">
                  <SignatoryPanel label="Counterparty" signatories={form.externalSignatories}
                    onChange={s => set('externalSignatories', s)} />
                </SubSection>

              </>
            )}

          </div>

          {navError && (
            <div className="inline-error" style={{ marginTop: -8, marginBottom: 12 }}>
              <Ic.AlertTriangle /> {navError}
            </div>
          )}

          {/* Footer navigation */}
          <div className="main-footer">
            {pane > 0 && (
              <button className="btn-back" onClick={goBack}>
                <Ic.ChevronLeft /> Back
              </button>
            )}
            <div style={{ flex: 1 }} />
            {pane < 2 ? (
              <button className="btn-next" onClick={goNext}>
                Next <Ic.ChevronRight />
              </button>
            ) : (
              <button
                className="btn-submit"
                onClick={() => {
                  if (!canSubmit) {
                    setNavError(getReviewError());
                    return;
                  }
                  setShowConfirm(true);
                }}
                disabled={!canSubmit}
              >
                <Ic.ClipboardCheck /> Review &amp; Submit
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {templatePreview && <TemplatePreviewModal preview={templatePreview} onClose={closeTemplatePreview} />}
      {showConfirm && (
        <ConfirmModal
          form={form}
          templates={templates}
          intakeFieldGroups={intakeFieldGroups}
          onConfirm={handleConfirm}
          onCancel={() => setShowConfirm(false)}
          busy={phase === 'creating'}
          errorMsg={errorMsg}
        />
      )}
    </>
  );
}
