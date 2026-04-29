import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect, useRef } from 'react';
import { HIDDEN_GROUPS, HIDDEN_FIELD_LABELS, AUTO_FILL_FIELDS } from '../types';
import { useNdaSubmit } from '../hooks/useNdaSubmit';
function uid() { return Math.random().toString(36).slice(2); }
function emptyDraft() { return { name: '' }; }
function emptySig() { return { id: uid(), name: '', email: '' }; }
function isValidEmail(v) { return !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
// ── Icons ───────────────────────────────────────────────────────
const Ic = {
    Search: () => _jsxs("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("circle", { cx: "7", cy: "7", r: "4.5" }), _jsx("path", { d: "M11 11l2.5 2.5" })] }),
    Building: () => _jsxs("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("rect", { x: "2", y: "3", width: "12", height: "11", rx: "1" }), _jsx("path", { d: "M5 14V9h6v5M5.5 6.5h1m4 0h1M5.5 9h1" })] }),
    Institution: () => _jsxs("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("path", { d: "M8 2l6 3H2l6-3z" }), _jsx("rect", { x: "3", y: "5", width: "2", height: "6", rx: "0.5" }), _jsx("rect", { x: "7", y: "5", width: "2", height: "6", rx: "0.5" }), _jsx("rect", { x: "11", y: "5", width: "2", height: "6", rx: "0.5" }), _jsx("path", { d: "M1 14h14" })] }),
    X: () => _jsx("svg", { viewBox: "0 0 12 12", fill: "none", stroke: "currentColor", strokeWidth: "1.9", strokeLinecap: "round", children: _jsx("path", { d: "M2 2l8 8M10 2l-8 8" }) }),
    Trash: () => _jsx("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", children: _jsx("path", { d: "M2 4h12M5 4V3a1 1 0 011-1h4a1 1 0 011 1v1m1 0l-.9 9.2a1 1 0 01-1 .8H5.9a1 1 0 01-1-.8L4 4" }) }),
    Pen: () => _jsx("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", children: _jsx("path", { d: "M11 2l3 3-8 8H3V10l8-8z" }) }),
    FileText: () => _jsxs("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("path", { d: "M9 2H4a1 1 0 00-1 1v10a1 1 0 001 1h8a1 1 0 001-1V6L9 2z" }), _jsx("path", { d: "M9 2v4h4M5.5 9.5h5M5.5 12h3" })] }),
    Upload: () => _jsxs("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("path", { d: "M8 10V3M5 6l3-3 3 3" }), _jsx("path", { d: "M3 13h10" })] }),
    Folder: () => _jsx("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", children: _jsx("path", { d: "M2 5a1 1 0 011-1h3.5l1.5 2H13a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1V5z" }) }),
    CheckCircle: () => _jsxs("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("circle", { cx: "8", cy: "8", r: "6.5" }), _jsx("path", { d: "M5 8l2.5 2.5 4-4" })] }),
    Check: () => _jsx("svg", { viewBox: "0 0 10 8", fill: "none", stroke: "currentColor", strokeWidth: "1.9", strokeLinecap: "round", strokeLinejoin: "round", children: _jsx("path", { d: "M1 4l3 3 5-5" }) }),
    AlertTriangle: () => _jsxs("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("path", { d: "M7.13 2.67l-5.5 9.33A1 1 0 002.5 13.5h11a1 1 0 00.87-1.5l-5.5-9.33a1 1 0 00-1.74 0z" }), _jsx("path", { d: "M8 6.5v3M8 11h.01" })] }),
    Send: () => _jsx("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", children: _jsx("path", { d: "M13.5 2.5l-11 4.5 4.5 1.5m6.5-6l-6.5 6M7 8.5l1.5 5 5-11" }) }),
    User: () => _jsxs("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("circle", { cx: "8", cy: "5.5", r: "3" }), _jsx("path", { d: "M2 14a6 6 0 0112 0" })] }),
    Users: () => _jsxs("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("circle", { cx: "5.5", cy: "5", r: "2.5" }), _jsx("path", { d: "M1 13.5a4.5 4.5 0 019 0" }), _jsx("circle", { cx: "12", cy: "5.5", r: "2" }), _jsx("path", { d: "M14.5 13.5a3 3 0 00-4-2.8" })] }),
    Handshake: () => _jsxs("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("path", { d: "M1 8.5l3-3.5h3l1.5-1.5h2L14 7l-5 5-2-2-2 2-2-1.5" }), _jsx("path", { d: "M9.5 3.5L11 5" })] }),
    Clipboard: () => _jsxs("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("rect", { x: "3", y: "3", width: "10", height: "11", rx: "1" }), _jsx("path", { d: "M6 3V2h4v1M5.5 8h5M5.5 11h3" })] }),
    FormInput: () => _jsxs("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("rect", { x: "1.5", y: "3", width: "13", height: "10", rx: "1.5" }), _jsx("path", { d: "M4.5 7h7M4.5 10h4" })] }),
    Plus: () => _jsx("svg", { viewBox: "0 0 12 12", fill: "none", stroke: "currentColor", strokeWidth: "1.9", strokeLinecap: "round", children: _jsx("path", { d: "M6 2v8M2 6h8" }) }),
    Calendar: () => _jsxs("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("rect", { x: "2", y: "3", width: "12", height: "11", rx: "1.5" }), _jsx("path", { d: "M5 2v2M11 2v2M2 7h12" })] }),
    Chevron: () => _jsx("svg", { viewBox: "0 0 12 8", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", children: _jsx("path", { d: "M1 1.5l5 5 5-5" }) }),
    ChevronRight: () => _jsx("svg", { viewBox: "0 0 8 12", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", children: _jsx("path", { d: "M1.5 1l5 5-5 5" }) }),
    ChevronLeft: () => _jsx("svg", { viewBox: "0 0 8 12", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", children: _jsx("path", { d: "M6.5 1l-5 5 5 5" }) }),
    Mail: () => _jsxs("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("rect", { x: "1.5", y: "3.5", width: "13", height: "9", rx: "1" }), _jsx("path", { d: "M1.5 5l6.5 4 6.5-4" })] }),
    ClipboardCheck: () => _jsxs("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("rect", { x: "3", y: "3", width: "10", height: "11", rx: "1" }), _jsx("path", { d: "M6 3V2h4v1M5.5 9l2 2 3-3" })] }),
    Shield: () => _jsx("svg", { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", children: _jsx("path", { d: "M8 2l5 2v4c0 3-2 5.5-5 6.5C5 13.5 3 11 3 8V4l5-2z" }) }),
};
// ── SelectField ─────────────────────────────────────────────────
function SelectField({ label, value, onChange, children, required, disabled }) {
    return (_jsxs("div", { className: "field", children: [label && _jsxs("label", { children: [label, required && _jsx("span", { className: "req", children: " *" })] }), _jsxs("div", { className: "select-wrapper", children: [_jsx("select", { value: value, onChange: e => onChange(e.target.value), disabled: disabled, children: children }), _jsx("span", { className: "select-chevron", children: _jsx(Ic.Chevron, {}) })] })] }));
}
// ── DateField ───────────────────────────────────────────────────
function DateField({ label, value, onChange, required }) {
    return (_jsxs("div", { className: "field", children: [_jsxs("label", { children: [label, required && _jsx("span", { className: "req", children: " *" })] }), _jsxs("div", { className: "date-wrapper", children: [_jsx("input", { type: "date", value: value, onChange: e => onChange(e.target.value) }), _jsx("span", { className: "date-icon", children: _jsx(Ic.Calendar, {}) })] })] }));
}
// ── ClientSearch ────────────────────────────────────────────────
function emptyClientDraft() { return { clientName: '' }; }
function ClientSearch({ selected, onSelect }) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showResults, setShowResults] = useState(false);
    const [showCreate, setShowCreate] = useState(false);
    const [draft, setDraft] = useState(emptyClientDraft());
    const [creating, setCreating] = useState(false);
    const [createError, setCreateError] = useState(null);
    const [clientTypes, setClientTypes] = useState([]);
    const [countries, setCountries] = useState([]);
    const [emailErr, setEmailErr] = useState('');
    const timer = useRef(null);
    useEffect(() => {
        fetch('/api/master/countries').then(r => r.json())
            .then(d => {
            const inner = d?.data ?? d;
            const list = Array.isArray(inner) ? inner : Array.isArray(inner?.data) ? inner.data : [];
            setCountries(list.map((c) => ({ countryId: c.countryId ?? c.id, countryName: c.countryName ?? c.name ?? '' })));
        }).catch(() => { });
        fetch('/api/master/client-types').then(r => r.json())
            .then(d => {
            const inner = d?.data ?? d;
            const list = Array.isArray(inner) ? inner : Array.isArray(inner?.data) ? inner.data : [];
            setClientTypes(list.map((t) => ({ clientTypeId: t.clientTypeId ?? t.id, clientTypeName: t.clientTypeName ?? t.name ?? '' })));
        }).catch(() => { });
    }, []);
    function search(val) {
        setQuery(val);
        clearTimeout(timer.current);
        if (!val.trim()) {
            setResults([]);
            setShowResults(false);
            return;
        }
        setLoading(true);
        setShowResults(true);
        timer.current = setTimeout(async () => {
            try {
                const d = await (await fetch(`/api/master/client?search=${encodeURIComponent(val)}`)).json();
                setResults(Array.isArray(d?.data) ? d.data : []);
            }
            catch {
                setResults([]);
            }
            setLoading(false);
        }, 350);
    }
    function pick(c) {
        onSelect(c);
        setQuery('');
        setShowResults(false);
        setShowCreate(false);
        setCreateError(null);
        setEmailErr('');
    }
    async function handleCreate() {
        if (!draft.clientName?.trim())
            return;
        if (draft.email && !isValidEmail(draft.email)) {
            setEmailErr('Please enter a valid email address');
            return;
        }
        setCreating(true);
        setCreateError(null);
        try {
            const res = await fetch('/api/master/client-create', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draft),
            });
            if (!res.ok) {
                const txt = await res.text();
                let msg = txt;
                try {
                    msg = JSON.parse(txt)?.error ?? txt;
                }
                catch { /* */ }
                throw new Error(msg.replace(/^Create client failed: \d+ — /, '').slice(0, 200));
            }
            const data = await res.json();
            if (!data?.clientId && !data?.id)
                throw new Error('Client created but no ID returned — please search for it.');
            pick({ clientId: data.clientId ?? data.id, name: data.clientName ?? data.name ?? draft.clientName, city: draft.city ?? '', country: draft.country ?? '', ...data });
            setDraft(emptyClientDraft());
        }
        catch (e) {
            setCreateError(e.message ?? 'Failed to create — please try again.');
        }
        setCreating(false);
    }
    if (selected)
        return (_jsxs("div", { className: "party-card", children: [_jsx("div", { className: "party-card-icon", children: _jsx(Ic.Building, {}) }), _jsxs("div", { className: "party-card-info", children: [_jsx("div", { className: "party-card-name", children: selected.name }), _jsx("div", { className: "party-card-meta", children: selected.fullAddress || [selected.city, selected.country].filter(Boolean).join(', ') || 'No address on file' })] }), _jsx("button", { className: "party-card-clear", onClick: () => onSelect(null), children: _jsx(Ic.X, {}) })] }));
    return (_jsxs("div", { children: [_jsxs("div", { className: "search-wrapper", children: [_jsx("span", { className: "search-icon", children: _jsx(Ic.Search, {}) }), _jsx("input", { type: "text", className: "search-input", placeholder: "Type company name to search\u2026", value: query, onChange: e => search(e.target.value), onFocus: () => query && setShowResults(true), onBlur: () => setTimeout(() => setShowResults(false), 220), autoComplete: "new-password", autoCorrect: "off", spellCheck: false }), showResults && (_jsxs("div", { className: "search-results", children: [loading && _jsx("div", { className: "search-no-results", children: "Searching\u2026" }), !loading && results.length === 0 && (_jsxs("div", { className: "search-no-results", children: ["No results for \"", query, "\".", _jsx("br", {}), _jsxs("button", { className: "add-btn", style: { marginTop: 8 }, onMouseDown: () => { setShowCreate(true); setDraft({ ...emptyClientDraft(), clientName: query }); setShowResults(false); }, children: [_jsx(Ic.Plus, {}), " Add new counterparty"] })] })), results.map(c => (_jsxs("div", { className: "search-result-item", onMouseDown: () => pick(c), children: [_jsx("div", { className: "search-result-name", children: c.name }), _jsx("div", { className: "search-result-meta", children: c.fullAddress || [c.city, c.country].filter(Boolean).join(', ') || 'No address' })] }, c.clientId)))] }))] }), !showResults && !showCreate && results.length === 0 && query.length > 1 && (_jsxs("button", { className: "add-btn", onClick: () => { setShowCreate(true); setDraft({ ...emptyClientDraft(), clientName: query }); }, children: [_jsx(Ic.Plus, {}), " Add \"", query, "\" as new counterparty"] })), showCreate && (_jsxs("div", { className: "create-panel", children: [_jsxs("div", { className: "create-panel-title", children: [_jsx(Ic.Building, {}), " Add New Counterparty"] }), _jsxs("div", { className: "grid-2", style: { marginBottom: 12 }, children: [_jsxs("div", { className: "field", style: { gridColumn: '1/-1' }, children: [_jsxs("label", { children: ["Company Name ", _jsx("span", { className: "req", children: "*" })] }), _jsx("input", { value: draft.clientName, onChange: e => setDraft(d => ({ ...d, clientName: e.target.value })), placeholder: "Acme Corporation" })] }), _jsx("div", { style: { gridColumn: '1/-1' }, children: _jsxs(SelectField, { label: "Client Type", value: draft.clientTypeId ?? '', onChange: v => setDraft(d => ({ ...d, clientTypeId: v ? Number(v) : undefined })), children: [_jsx("option", { value: "", children: "\u2014 Select Type (optional) \u2014" }), clientTypes.map(t => _jsx("option", { value: t.clientTypeId, children: t.clientTypeName }, t.clientTypeId))] }) }), _jsxs("div", { className: "field", children: [_jsx("label", { children: "Contact Name" }), _jsx("input", { value: draft.contactName ?? '', onChange: e => setDraft(d => ({ ...d, contactName: e.target.value })), placeholder: "Jane Smith" })] }), _jsxs("div", { className: "field", children: [_jsx("label", { children: "Contact Email" }), _jsx("input", { type: "email", value: draft.email ?? '', className: emailErr ? 'input-error' : '', onChange: e => { setDraft(d => ({ ...d, email: e.target.value })); setEmailErr(''); }, onBlur: e => { if (e.target.value && !isValidEmail(e.target.value))
                                            setEmailErr('Please enter a valid email address'); }, placeholder: "jane@company.com" }), emailErr && _jsx("span", { className: "field-error", children: emailErr })] }), _jsxs("div", { className: "field", children: [_jsx("label", { children: "Phone Number" }), _jsx("input", { type: "tel", value: draft.contactNumber ?? '', onChange: e => setDraft(d => ({ ...d, contactNumber: e.target.value })), placeholder: "+1 555 000 0000" })] }), _jsx("div", { className: "field", style: { gridColumn: '1/-1' }, children: _jsxs(SelectField, { label: "Country", value: draft.countryId ?? '', onChange: v => setDraft(d => ({ ...d, countryId: v ? Number(v) : undefined, country: countries.find(c => c.countryId === Number(v))?.countryName ?? d.country })), children: [_jsx("option", { value: "", children: countries.length === 0 ? 'Loading countries…' : '— Select Country (required for address) —' }), countries.map(c => _jsx("option", { value: c.countryId, children: c.countryName }, c.countryId))] }) }), _jsxs("div", { className: "field", children: [_jsx("label", { children: "Street Address" }), _jsx("input", { value: draft.street1 ?? '', onChange: e => setDraft(d => ({ ...d, street1: e.target.value })) })] }), _jsxs("div", { className: "field", children: [_jsx("label", { children: "City" }), _jsx("input", { value: draft.city ?? '', onChange: e => setDraft(d => ({ ...d, city: e.target.value })) })] }), _jsxs("div", { className: "field", children: [_jsx("label", { children: "State / Region" }), _jsx("input", { value: draft.state ?? '', onChange: e => setDraft(d => ({ ...d, state: e.target.value })) })] }), _jsxs("div", { className: "field", children: [_jsx("label", { children: "Zip / Post Code" }), _jsx("input", { value: draft.zipCode ?? '', onChange: e => setDraft(d => ({ ...d, zipCode: e.target.value })) })] })] }), createError && _jsxs("div", { className: "inline-error", children: [_jsx(Ic.AlertTriangle, {}), createError] }), _jsxs("div", { className: "create-actions", children: [_jsx("button", { className: "submit-btn", style: { flex: 1 }, onClick: handleCreate, disabled: creating || !draft.clientName?.trim(), children: creating ? _jsxs(_Fragment, { children: [_jsx("div", { className: "spinner" }), "Saving\u2026"] }) : _jsxs(_Fragment, { children: [_jsx(Ic.Plus, {}), " Save Counterparty"] }) }), _jsx("button", { className: "btn-cancel", onClick: () => { setShowCreate(false); setCreateError(null); setEmailErr(''); }, children: "Cancel" })] })] }))] }));
}
// ── PartySearch (Legal Entity) ──────────────────────────────────
function PartySearch({ label, selected, onSelect, onCreate }) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showResults, setShowResults] = useState(false);
    const [showCreate, setShowCreate] = useState(false);
    const [draft, setDraft] = useState(emptyDraft());
    const [creating, setCreating] = useState(false);
    const [createError, setCreateError] = useState(null);
    const [countries, setCountries] = useState([]);
    const timer = useRef(null);
    useEffect(() => {
        fetch('/api/master/countries').then(r => r.json())
            .then(d => setCountries(Array.isArray(d?.data) ? d.data : Array.isArray(d) ? d : []))
            .catch(() => { });
    }, []);
    function search(val) {
        setQuery(val);
        clearTimeout(timer.current);
        if (!val.trim()) {
            setResults([]);
            setShowResults(false);
            return;
        }
        setLoading(true);
        setShowResults(true);
        timer.current = setTimeout(async () => {
            try {
                const d = await (await fetch(`/api/master/legal-party?search=${encodeURIComponent(val)}`)).json();
                setResults(Array.isArray(d?.data) ? d.data : Array.isArray(d) ? d : []);
            }
            catch {
                setResults([]);
            }
            setLoading(false);
        }, 350);
    }
    function pick(p) { onSelect(p); setQuery(''); setShowResults(false); setShowCreate(false); setCreateError(null); }
    async function handleCreate() {
        if (!draft.name?.trim())
            return;
        setCreating(true);
        setCreateError(null);
        try {
            const p = await onCreate(draft);
            pick(p);
            setDraft(emptyDraft());
        }
        catch (e) {
            setCreateError(e.message ?? 'Failed to create — please try again.');
        }
        setCreating(false);
    }
    if (selected)
        return (_jsxs("div", { className: "party-card", children: [_jsx("div", { className: "party-card-icon", children: _jsx(Ic.Institution, {}) }), _jsxs("div", { className: "party-card-info", children: [_jsx("div", { className: "party-card-name", children: selected.name }), _jsx("div", { className: "party-card-meta", children: [selected.city, selected.countryName].filter(Boolean).join(', ') || 'No address on file' })] }), _jsx("button", { className: "party-card-clear", onClick: () => onSelect(null), children: _jsx(Ic.X, {}) })] }));
    return (_jsxs("div", { children: [_jsxs("div", { className: "search-wrapper", children: [_jsx("span", { className: "search-icon", children: _jsx(Ic.Search, {}) }), _jsx("input", { type: "text", className: "search-input", placeholder: `Search ${label}…`, value: query, onChange: e => search(e.target.value), onFocus: () => query && setShowResults(true), onBlur: () => setTimeout(() => setShowResults(false), 200), autoComplete: "off", autoCorrect: "off", spellCheck: false }), showResults && (_jsxs("div", { className: "search-results", children: [loading && _jsx("div", { className: "search-no-results", children: "Searching\u2026" }), !loading && results.length === 0 && (_jsxs("div", { className: "search-no-results", children: ["No results for \"", query, "\".", _jsx("br", {}), _jsxs("button", { className: "add-btn", style: { marginTop: 8 }, onClick: () => { setShowCreate(true); setDraft({ ...emptyDraft(), name: query }); setShowResults(false); }, children: [_jsx(Ic.Plus, {}), " Create new ", label] })] })), results.map(p => (_jsxs("div", { className: "search-result-item", onMouseDown: () => pick(p), children: [_jsx("div", { className: "search-result-name", children: p.name }), _jsx("div", { className: "search-result-meta", children: [p.city, p.countryName].filter(Boolean).join(', ') })] }, p.legalPartyId)))] }))] }), !showResults && results.length === 0 && query.length > 1 && !showCreate && (_jsxs("button", { className: "add-btn", onClick: () => { setShowCreate(true); setDraft({ ...emptyDraft(), name: query }); }, children: [_jsx(Ic.Plus, {}), " Create new ", label] })), showCreate && (_jsxs("div", { className: "create-panel", children: [_jsxs("div", { className: "create-panel-title", children: [_jsx(Ic.Pen, {}), " Create New ", label] }), _jsxs("div", { className: "grid-2", style: { marginBottom: 12 }, children: [_jsxs("div", { className: "field", children: [_jsxs("label", { children: ["Name ", _jsx("span", { className: "req", children: "*" })] }), _jsx("input", { value: draft.name, onChange: e => setDraft(d => ({ ...d, name: e.target.value })) })] }), _jsxs("div", { className: "field", children: [_jsx("label", { children: "Registration No." }), _jsx("input", { value: draft.registrationNumber ?? '', onChange: e => setDraft(d => ({ ...d, registrationNumber: e.target.value })) })] }), _jsxs("div", { className: "field", children: [_jsx("label", { children: "Street" }), _jsx("input", { value: draft.street1 ?? '', onChange: e => setDraft(d => ({ ...d, street1: e.target.value })) })] }), _jsxs("div", { className: "field", children: [_jsx("label", { children: "City" }), _jsx("input", { value: draft.city ?? '', onChange: e => setDraft(d => ({ ...d, city: e.target.value })) })] }), _jsxs("div", { className: "field", children: [_jsx("label", { children: "State / Region" }), _jsx("input", { value: draft.state ?? '', onChange: e => setDraft(d => ({ ...d, state: e.target.value })) })] }), _jsxs("div", { className: "field", children: [_jsx("label", { children: "Zip / Post Code" }), _jsx("input", { value: draft.zipCode ?? '', onChange: e => setDraft(d => ({ ...d, zipCode: e.target.value })) })] }), _jsx("div", { className: "field", style: { gridColumn: '1/-1' }, children: _jsxs(SelectField, { label: "Country", value: draft.countryId ?? '', onChange: v => setDraft(d => ({ ...d, countryId: Number(v) })), children: [_jsx("option", { value: "", children: "\u2014 Select Country \u2014" }), countries.map(c => _jsx("option", { value: c.countryId, children: c.countryName }, c.countryId))] }) })] }), createError && _jsxs("div", { className: "inline-error", children: [_jsx(Ic.AlertTriangle, {}), createError] }), _jsxs("div", { className: "create-actions", children: [_jsx("button", { className: "submit-btn", style: { flex: 1 }, onClick: handleCreate, disabled: creating || !draft.name?.trim(), children: creating ? _jsxs(_Fragment, { children: [_jsx("div", { className: "spinner" }), "Saving\u2026"] }) : `Save ${label}` }), _jsx("button", { className: "btn-cancel", onClick: () => { setShowCreate(false); setCreateError(null); }, children: "Cancel" })] })] }))] }));
}
// ── SignatoryPanel ──────────────────────────────────────────────
function SignatoryPanel({ label, signatories, onChange, disabled }) {
    const [emailErrors, setEmailErrors] = useState({});
    function add() { onChange([...signatories, emptySig()]); }
    function remove(id) {
        onChange(signatories.filter(s => s.id !== id));
        setEmailErrors(prev => { const e = { ...prev }; delete e[id]; return e; });
    }
    function update(id, field, val) {
        onChange(signatories.map(s => s.id === id ? { ...s, [field]: val } : s));
        if (field === 'email')
            setEmailErrors(prev => ({ ...prev, [id]: '' }));
    }
    function validateEmail(id, val) {
        if (val && !isValidEmail(val))
            setEmailErrors(prev => ({ ...prev, [id]: 'Please enter a valid email address' }));
        else
            setEmailErrors(prev => ({ ...prev, [id]: '' }));
    }
    return (_jsxs("div", { children: [_jsx("div", { className: "signatories-list", children: signatories.map((s, idx) => (_jsxs("div", { className: "signatory-row", children: [_jsxs("div", { className: "field", children: [_jsxs("label", { children: [_jsx("span", { className: "sig-number", children: idx + 1 }), " Full Name"] }), _jsx("input", { value: s.name, onChange: e => update(s.id, 'name', e.target.value), placeholder: "Jane Smith", disabled: disabled })] }), _jsxs("div", { className: "field", children: [_jsx("label", { children: "Email Address" }), _jsx("input", { type: "email", value: s.email, className: emailErrors[s.id] ? 'input-error' : '', onChange: e => update(s.id, 'email', e.target.value), onBlur: e => validateEmail(s.id, e.target.value), placeholder: "jane@company.com", disabled: disabled }), emailErrors[s.id] && _jsx("span", { className: "field-error", children: emailErrors[s.id] })] }), _jsx("button", { className: "remove-btn", onClick: () => remove(s.id), title: "Remove", disabled: disabled, children: _jsx(Ic.Trash, {}) })] }, s.id))) }), signatories.length === 0 && _jsxs("div", { className: "no-signatories", children: ["No ", label.toLowerCase(), " signatories added yet."] }), _jsxs("button", { className: "add-btn", onClick: add, disabled: disabled, children: [_jsx(Ic.Plus, {}), " Add ", label, " Signatory"] })] }));
}
// ── FileDropzone ────────────────────────────────────────────────
function FileDropzone({ file, onFile }) {
    const [drag, setDrag] = useState(false);
    const [fileError, setFileError] = useState(null);
    const input = useRef(null);
    function handle(f) {
        if (!f)
            return;
        if (!['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/msword'].includes(f.type)) {
            setFileError('Only PDF or DOCX files are accepted.');
            return;
        }
        if (f.size > 20 * 1024 * 1024) {
            setFileError('File must be under 20 MB.');
            return;
        }
        setFileError(null);
        onFile(f);
    }
    if (file)
        return (_jsxs("div", { className: "file-selected", children: [_jsx("div", { className: "file-selected-icon", children: _jsx(Ic.FileText, {}) }), _jsx("div", { className: "file-selected-name", children: file.name }), _jsxs("div", { className: "file-selected-size", children: [(file.size / 1024).toFixed(0), " KB"] }), _jsx("button", { className: "party-card-clear", onClick: () => onFile(null), children: _jsx(Ic.X, {}) })] }));
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: `dropzone ${drag ? 'drag-over' : ''}`, onDragOver: e => { e.preventDefault(); setDrag(true); }, onDragLeave: () => setDrag(false), onDrop: e => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files[0]); }, onClick: () => input.current?.click(), children: [_jsx("div", { className: "dropzone-icon", children: _jsx(Ic.Upload, {}) }), _jsxs("div", { className: "dropzone-text", children: [_jsx("strong", { children: "Click to browse" }), " or drag & drop", _jsx("br", {}), _jsx("span", { className: "dropzone-sub", children: "PDF or DOCX \u00B7 Max 20 MB" })] }), _jsx("input", { ref: input, type: "file", accept: ".pdf,.docx,.doc", style: { display: 'none' }, onChange: e => handle(e.target.files?.[0]) })] }), fileError && _jsxs("div", { className: "inline-error", style: { marginTop: 10 }, children: [_jsx(Ic.AlertTriangle, {}), fileError] })] }));
}
// ── IntakeFieldRenderer ─────────────────────────────────────────
function RenderField({ f, val, onChange }) {
    const id = f.fieldId ?? f.customFieldId ?? f.id;
    const label = f.fieldDisplayName ?? f.displayName ?? f.fieldLabel ?? f.fieldName ?? f.name ?? 'Field';
    const type = (f.fieldType ?? f.type ?? 'Text');
    const isReq = f.isRequired ?? f.required ?? false;
    const hint = f.helpText ?? f.description ?? '';
    const rawOpts = f.fieldOptions ?? f.selectOptions ?? f.options ?? [];
    const opts = Array.isArray(rawOpts)
        ? rawOpts.map((o) => ({ value: String(o.optionId ?? o.id ?? o.key ?? o.value ?? ''), label: String(o.optionName ?? o.optionValue ?? o.name ?? o.label ?? o.value ?? '') }))
        : Object.entries(rawOpts).map(([k, v]) => ({ value: k, label: v }));
    const isTextArea = type === 'TextArea' || type === 'MultiLineText';
    const isDropdown = type === 'DropDown' || type === 'Dropdown' || type === 'Select' || opts.length > 0;
    const isDate = type === 'Date' || type === 'DateTime';
    const isNumber = type === 'Number' || type === 'Numeric';
    const isCheckbox = type === 'Checkbox' || type === 'Boolean';
    const colSpan = isTextArea ? { gridColumn: '1/-1' } : {};
    if (isDate)
        return _jsxs("div", { style: colSpan, children: [_jsx(DateField, { label: label, value: val, onChange: onChange, required: isReq }), hint && _jsx("span", { className: "field-hint", children: hint })] }, id);
    if (isDropdown)
        return _jsxs("div", { style: colSpan, children: [_jsxs(SelectField, { label: label, value: val, onChange: onChange, required: isReq, children: [_jsx("option", { value: "", children: "\u2014 Select \u2014" }), opts.map(o => _jsx("option", { value: o.label, children: o.label }, o.value))] }), hint && _jsx("span", { className: "field-hint", children: hint })] }, id);
    return (_jsxs("div", { className: "field", style: colSpan, children: [_jsxs("label", { children: [label, isReq && _jsx("span", { className: "req", children: " *" })] }), isCheckbox ? (_jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginTop: 4 }, children: [_jsx("input", { type: "checkbox", checked: val === 'true', onChange: e => onChange(e.target.checked ? 'true' : 'false') }), _jsx("span", { style: { fontSize: '0.82rem', color: 'var(--t3)' }, children: "Yes" })] })) : isTextArea ? (_jsx("textarea", { value: val, onChange: e => onChange(e.target.value), rows: 3 })) : isNumber ? (_jsx("input", { type: "number", value: val, onChange: e => onChange(e.target.value) })) : (_jsx("input", { type: "text", value: val, onChange: e => onChange(e.target.value) })), hint && _jsx("span", { className: "field-hint", children: hint })] }, id));
}
function IntakeFieldRenderer({ groups, values, onChange }) {
    if (!groups?.length)
        return null;
    function collectFields(g) {
        const direct = g.fields ?? g.customFields ?? g.formFields ?? [];
        if (direct.length > 0)
            return direct;
        return (g.sections ?? g.fieldSections ?? []).flatMap((s) => s.fields ?? s.customFields ?? []);
    }
    return (_jsx(_Fragment, { children: groups.map((g, gi) => {
            const groupName = g.groupName ?? g.fieldGroupName ?? g.name ?? '';
            if (HIDDEN_GROUPS.some(h => groupName.toLowerCase().includes(h)))
                return null;
            const groupKey = g.groupId ?? g.fieldGroupId ?? g.id ?? gi;
            const allFields = collectFields(g);
            const visible = allFields.filter((f) => {
                const lbl = (f.fieldDisplayName ?? f.displayName ?? f.fieldLabel ?? f.fieldName ?? '').toLowerCase();
                return !HIDDEN_FIELD_LABELS.some(h => lbl.includes(h));
            });
            if (!visible.length)
                return null;
            return (_jsxs("div", { style: { marginBottom: 20 }, children: [groupName && _jsx("div", { className: "field-group-title", children: groupName }), _jsx("div", { className: "grid-2", children: visible.map((f, fi) => {
                            const id = f.fieldId ?? f.customFieldId ?? f.id ?? fi;
                            return _jsx(RenderField, { f: f, val: values[id] ?? '', onChange: v => onChange(Number(id), v) }, id);
                        }) })] }, groupKey));
        }) }));
}
// ── UserSelect ──────────────────────────────────────────────────
function UserSelect({ label, selected, onSelect }) {
    const [users, setUsers] = useState([]);
    const [loaded, setLoaded] = useState(false);
    useEffect(() => {
        fetch('/api/master/users?perPage=200')
            .then(r => r.ok ? r.json() : { users: [] })
            .then(d => { setUsers(d.users ?? []); setLoaded(true); })
            .catch(() => setLoaded(true));
    }, []);
    return (_jsxs("div", { children: [_jsxs(SelectField, { label: label, value: selected?.userId ?? '', onChange: v => onSelect(users.find(u => u.userId === Number(v)) ?? null), children: [_jsx("option", { value: "", children: loaded ? '— Use default service account —' : 'Loading…' }), users.map(u => _jsxs("option", { value: u.userId, children: [u.fullName, " (", u.departmentName || 'No Dept', ")"] }, u.userId))] }), selected && _jsxs("span", { className: "user-hint", children: [_jsx(Ic.Mail, {}), selected.email, " \u00B7 Dept ", selected.departmentId] })] }));
}
// ── SubSection wrapper ──────────────────────────────────────────
function SubSection({ icon, title, desc, children }) {
    return (_jsxs("div", { className: "sub-section", children: [_jsxs("div", { className: "sub-header", children: [_jsx("div", { className: "sub-icon-box", children: icon }), _jsxs("div", { children: [_jsx("div", { className: "sub-title", children: title }), desc && _jsx("div", { className: "sub-desc", children: desc })] })] }), _jsx("div", { className: "sub-body", children: children })] }));
}
// ── Confirmation Modal ──────────────────────────────────────────
function ConfirmModal({ form, templates, onConfirm, onCancel, busy, errorMsg }) {
    const templateName = form.mode === 'author'
        ? (templates.find(t => t.contractTemplateId === form.selectedTemplateId)?.contractTemplateName ?? 'Unknown Template')
        : (form.uploadedFile?.name ?? 'Uploaded File');
    const allSignatories = [
        ...form.internalSignatories.filter(s => s.name || s.email).map(s => ({ ...s, type: 'Legal Entity' })),
        ...form.externalSignatories.filter(s => s.name || s.email).map(s => ({ ...s, type: 'Counterparty' })),
    ];
    const cfEntries = Object.entries(form.customFieldValues).filter(([, v]) => v !== '' && v != null);
    return (_jsx("div", { className: "modal-overlay", onClick: e => { if (e.target === e.currentTarget)
            onCancel(); }, children: _jsxs("div", { className: "modal-box", children: [_jsxs("div", { className: "modal-header", children: [_jsx("div", { className: "modal-header-icon", children: _jsx(Ic.ClipboardCheck, {}) }), _jsxs("div", { children: [_jsx("div", { className: "modal-header-title", children: "Review & Confirm Submission" }), _jsx("div", { className: "modal-header-sub", children: "Please review all details before submitting the NDA request." })] })] }), _jsxs("div", { className: "modal-body", children: [_jsxs("div", { children: [_jsx("div", { className: "modal-section-title", children: "Parties" }), _jsxs("div", { className: "modal-row", children: [_jsx("div", { className: "modal-row-label", children: "Counterparty" }), _jsx("div", { className: "modal-row-value", children: form.counterparty?.name ?? '—' })] }), _jsxs("div", { className: "modal-row", children: [_jsx("div", { className: "modal-row-label", children: "Legal Entity" }), _jsx("div", { className: "modal-row-value", children: form.legalEntity?.name ?? '—' })] }), _jsxs("div", { className: "modal-row", children: [_jsx("div", { className: "modal-row-label", children: "Requestor" }), _jsx("div", { className: "modal-row-value", children: form.requestorUser ? `${form.requestorUser.fullName} (${form.requestorUser.email})` : 'Default service account' })] }), _jsxs("div", { className: "modal-row", children: [_jsx("div", { className: "modal-row-label", children: "Assignee" }), _jsx("div", { className: "modal-row-value", children: form.assigneeUser ? `${form.assigneeUser.fullName} (${form.assigneeUser.email})` : 'Default service account' })] })] }), _jsxs("div", { children: [_jsx("div", { className: "modal-section-title", children: "Contract" }), _jsxs("div", { className: "modal-row", children: [_jsx("div", { className: "modal-row-label", children: "Type" }), _jsx("div", { className: "modal-row-value", children: form.mode === 'author' ? 'Author NDA from Template' : 'Upload Paper NDA' })] }), _jsxs("div", { className: "modal-row", children: [_jsx("div", { className: "modal-row-label", children: form.mode === 'author' ? 'Template' : 'Document' }), _jsx("div", { className: "modal-row-value", children: templateName })] })] }), allSignatories.length > 0 && (_jsxs("div", { children: [_jsx("div", { className: "modal-section-title", children: "Signatories" }), _jsxs("table", { className: "modal-sig-table", children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Name" }), _jsx("th", { children: "Email" }), _jsx("th", { children: "Type" })] }) }), _jsx("tbody", { children: allSignatories.map(s => (_jsxs("tr", { children: [_jsx("td", { children: s.name || '—' }), _jsx("td", { children: s.email || '—' }), _jsx("td", { children: _jsx("span", { className: `modal-sig-badge ${s.type === 'Legal Entity' ? 'internal' : 'external'}`, children: s.type }) })] }, s.id))) })] })] })), _jsxs("div", { children: [_jsx("div", { className: "modal-section-title", children: "E-Signature" }), _jsxs("div", { className: "modal-row", children: [_jsx("div", { className: "modal-row-label", children: "Auto E-Sign" }), _jsx("div", { className: "modal-row-value", style: { color: form.autoESign ? 'var(--green)' : 'var(--t3)', fontWeight: 600 }, children: form.autoESign ? 'Enabled' : 'Disabled' })] }), form.autoESign && (_jsxs("div", { className: "modal-row", children: [_jsx("div", { className: "modal-row-label", children: "Email Subject" }), _jsx("div", { className: "modal-row-value", children: form.eSignSubject || '—' })] }))] }), cfEntries.length > 0 && (_jsxs("div", { children: [_jsx("div", { className: "modal-section-title", children: "Contract Details" }), cfEntries.map(([id, val]) => (_jsxs("div", { className: "modal-row", children: [_jsxs("div", { className: "modal-row-label", children: ["Field ", id] }), _jsx("div", { className: "modal-row-value", children: String(val) })] }, id)))] })), errorMsg && _jsxs("div", { className: "error-banner", children: [_jsx(Ic.AlertTriangle, {}), errorMsg] })] }), _jsxs("div", { className: "modal-footer", children: [_jsx("button", { className: "btn-cancel", onClick: onCancel, disabled: busy, children: "Cancel" }), _jsx("button", { className: "submit-btn", onClick: onConfirm, disabled: busy, children: busy ? _jsxs(_Fragment, { children: [_jsx("div", { className: "spinner" }), "Submitting\u2026"] }) : _jsxs(_Fragment, { children: [_jsx(Ic.Send, {}), "Confirm & Submit"] }) })] })] }) }));
}
// ── Success Confirmation ────────────────────────────────────────
function Confirmation({ requestId, counterpartyName, eSignTriggered, onReset }) {
    return (_jsxs("div", { className: "confirmation", children: [_jsx("div", { className: "confirmation-icon", children: _jsx(Ic.CheckCircle, {}) }), _jsx("h2", { children: "NDA Request Submitted" }), _jsx("p", { children: "Your NDA has been created in Leah CLM and is now being processed." }), _jsxs("div", { className: "confirmation-ref", children: ["REF # ", requestId] }), _jsxs("div", { className: "confirmation-pills", children: [_jsxs("div", { className: "confirmation-pill", children: [_jsx(Ic.FileText, {}), "Contract Created"] }), _jsxs("div", { className: `confirmation-pill ${eSignTriggered ? 'green' : ''}`, children: [_jsx(Ic.Send, {}), eSignTriggered ? 'E-Signature Queued' : 'E-Signature Off'] }), counterpartyName && _jsxs("div", { className: "confirmation-pill", children: [_jsx(Ic.Handshake, {}), counterpartyName] })] }), eSignTriggered && (_jsx("p", { style: { fontSize: '0.78rem', color: 'var(--t3)', marginBottom: 20 }, children: "Signatories will receive an email once the document is generated (typically within 1\u20132 minutes)." })), _jsx("button", { className: "new-request-btn", onClick: onReset, children: "Submit Another Request" })] }));
}
// ── Pane / Step config ──────────────────────────────────────────
const STEPS = [
    { id: 0, title: 'Parties & Ownership', sub: 'Counterparty, Legal Entity, Requestor' },
    { id: 1, title: 'Contract Details', sub: 'Type, Template, Terms' },
    { id: 2, title: 'Signatories & E-Sign', sub: 'Recipients, Auto-sign' },
];
// ── Main ────────────────────────────────────────────────────────
const DEFAULT_STATE = {
    mode: 'author', autoESign: true,
    counterparty: null, legalEntity: null,
    internalSignatories: [emptySig()], externalSignatories: [emptySig()],
    selectedTemplateId: null, uploadedFile: null,
    customFieldValues: {}, eSignSubject: 'Leah CLM — Signature Request for Contract',
    requestorUser: null, assigneeUser: null,
};
export default function NdaForm({ intakeFieldGroups, templates, loading }) {
    const [form, setForm] = useState(DEFAULT_STATE);
    const [pane, setPane] = useState(0);
    const [donePanes, setDonePanes] = useState(new Set());
    const [showConfirm, setShowConfirm] = useState(false);
    const { phase, result, errorMsg, submit, reset } = useNdaSubmit();
    const hasSignatory = form.internalSignatories.some(s => s.email) || form.externalSignatories.some(s => s.email);
    const canSubmit = !!form.counterparty?.clientId && !!form.legalEntity?.legalPartyId &&
        (form.mode === 'author' ? !!form.selectedTemplateId : !!form.uploadedFile) &&
        (!form.autoESign || hasSignatory);
    useEffect(() => {
        if (templates.length > 0 && !form.selectedTemplateId)
            setForm(f => ({ ...f, selectedTemplateId: templates[0].contractTemplateId }));
    }, [templates]);
    useEffect(() => {
        if (!intakeFieldGroups?.length)
            return;
        const autoVals = {};
        intakeFieldGroups.forEach((g) => {
            const all = [...(g.fields ?? g.customFields ?? g.formFields ?? []),
                ...((g.sections ?? g.fieldSections ?? []).flatMap((s) => s.fields ?? s.customFields ?? []))];
            all.forEach((f) => {
                const lbl = (f.fieldDisplayName ?? f.displayName ?? f.fieldLabel ?? f.fieldName ?? '').toLowerCase();
                const autoVal = Object.entries(AUTO_FILL_FIELDS).find(([k]) => lbl.includes(k))?.[1];
                if (autoVal) {
                    const id = Number(f.fieldId ?? f.customFieldId ?? f.id);
                    if (id)
                        autoVals[id] = autoVal;
                }
            });
        });
        if (Object.keys(autoVals).length > 0)
            setForm(f => ({ ...f, customFieldValues: { ...autoVals, ...f.customFieldValues } }));
    }, [intakeFieldGroups]);
    function set(key, val) {
        setForm(f => ({ ...f, [key]: val }));
    }
    async function createParty(draft) {
        const res = await fetch('/api/master/legal-party', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draft),
        });
        if (!res.ok)
            throw new Error(`HTTP ${res.status}`);
        return res.json();
    }
    function goNext() {
        setDonePanes(prev => new Set(prev).add(pane));
        setPane(p => Math.min(p + 1, 2));
    }
    function goBack() { setPane(p => Math.max(p - 1, 0)); }
    function goPane(n) {
        if (n < pane || donePanes.has(n) || n === pane)
            setPane(n);
        else if (n === pane + 1)
            goNext();
    }
    function handleConfirm() { submit(form); }
    // Close confirm modal on success
    useEffect(() => {
        if (phase === 'done')
            setShowConfirm(false);
    }, [phase]);
    const paneHeaders = [
        { title: 'Parties & Ownership', desc: 'Identify the counterparty, your legal entity, and request ownership.' },
        { title: 'Contract Details', desc: 'Choose how to create the NDA, select a template, and fill in required fields.' },
        { title: 'Signatories & E-Sign', desc: 'Add signatories for both parties and configure auto e-signature.' },
    ];
    // ── Success screen ──────────────────────────────────────────
    if (result) {
        return (_jsxs("div", { className: "shell", children: [_jsxs("div", { className: "sidebar", children: [_jsxs("div", { className: "sb-brand", children: [_jsxs("div", { className: "sb-brand-logo", children: [_jsx("div", { className: "sb-brand-icon", children: _jsx(Ic.Shield, {}) }), _jsx("div", { className: "sb-brand-name", children: "Extreme Networks" })] }), _jsx("div", { className: "sb-brand-sub", children: "NDA Request Portal" })] }), _jsx("div", { className: "sb-steps", children: STEPS.map(s => (_jsxs("div", { className: "sb-step sb-step-done", children: [_jsx("div", { className: "sb-step-indicator", children: _jsx("div", { className: "sb-dot", children: _jsx(Ic.Check, {}) }) }), _jsx("div", { className: "sb-step-text", children: _jsx("div", { className: "sb-step-title", children: s.title }) })] }, s.id))) })] }), _jsx("div", { className: "main", children: _jsx(Confirmation, { requestId: result.requestId, counterpartyName: form.counterparty?.name ?? '', eSignTriggered: result.eSignTriggered, onReset: () => { setForm(DEFAULT_STATE); setPane(0); setDonePanes(new Set()); reset(); } }) })] }));
    }
    // ── Loading screen ──────────────────────────────────────────
    if (loading) {
        return (_jsxs("div", { className: "shell", children: [_jsx("div", { className: "sidebar", children: _jsxs("div", { className: "sb-brand", children: [_jsxs("div", { className: "sb-brand-logo", children: [_jsx("div", { className: "sb-brand-icon", children: _jsx(Ic.Shield, {}) }), _jsx("div", { className: "sb-brand-name", children: "Extreme Networks" })] }), _jsx("div", { className: "sb-brand-sub", children: "NDA Request Portal" })] }) }), _jsx("div", { className: "main", children: _jsxs("div", { className: "loading-overlay", children: [_jsx("div", { className: "loading-spinner" }), _jsx("p", { children: "Loading form data from Leah CLM\u2026" })] }) })] }));
    }
    // ── Main form ───────────────────────────────────────────────
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "shell", children: [_jsxs("div", { className: "sidebar", children: [_jsxs("div", { className: "sb-brand", children: [_jsxs("div", { className: "sb-brand-logo", children: [_jsx("div", { className: "sb-brand-icon", children: _jsx(Ic.Shield, {}) }), _jsx("div", { className: "sb-brand-name", children: "Extreme Networks" })] }), _jsx("div", { className: "sb-brand-sub", children: "NDA Request Portal" })] }), _jsx("div", { className: "sb-steps", children: STEPS.map((s, idx) => {
                                    const isDone = donePanes.has(s.id);
                                    const isActive = pane === s.id;
                                    const cls = `sb-step ${isActive ? 'sb-step-active' : ''} ${isDone ? 'sb-step-done' : ''}`;
                                    return (_jsxs("div", { className: cls, onClick: () => goPane(s.id), style: { cursor: isDone || isActive ? 'pointer' : 'default' }, children: [_jsxs("div", { className: "sb-step-indicator", children: [_jsx("div", { className: "sb-dot", children: isDone ? _jsx(Ic.Check, {}) : s.id + 1 }), idx < STEPS.length - 1 && _jsx("div", { className: "sb-connector" })] }), _jsxs("div", { className: "sb-step-text", children: [_jsx("div", { className: "sb-step-title", children: s.title }), _jsx("div", { className: "sb-step-sub", children: s.sub })] })] }, s.id));
                                }) }), _jsx("div", { className: "sb-footer", children: _jsx("div", { className: "sb-footer-text", children: "Secure NDA workflow via Leah CLM" }) })] }), _jsxs("div", { className: "main", children: [_jsxs("div", { className: "main-header", children: [_jsxs("div", { className: "main-header-top", children: [_jsx("div", { className: "main-title", children: paneHeaders[pane].title }), _jsxs("div", { className: "main-badge", children: ["Step ", pane + 1, " of 3"] })] }), _jsx("div", { className: "main-desc", children: paneHeaders[pane].desc }), _jsx("div", { className: "progress-bar", children: STEPS.map(s => (_jsx("div", { className: `progress-seg ${donePanes.has(s.id) ? 'done' : pane === s.id ? 'active' : ''}` }, s.id))) })] }), _jsxs("div", { className: "main-body", children: [pane === 0 && (_jsxs(_Fragment, { children: [_jsx(SubSection, { icon: _jsx(Ic.Handshake, {}), title: "Counterparty", desc: "The external company entering into this NDA", children: _jsx(ClientSearch, { selected: form.counterparty, onSelect: c => set('counterparty', c) }) }), _jsx(SubSection, { icon: _jsx(Ic.Institution, {}), title: "Legal Entity", desc: "The Extreme Networks legal entity signing this agreement", children: _jsx(PartySearch, { label: "Legal Entity", selected: form.legalEntity, onSelect: p => set('legalEntity', p), onCreate: createParty }) }), _jsx(SubSection, { icon: _jsx(Ic.Users, {}), title: "Request Ownership", desc: "Override the default service account if needed", children: _jsxs("div", { className: "grid-2", children: [_jsx(UserSelect, { label: "Requestor", selected: form.requestorUser, onSelect: u => set('requestorUser', u) }), _jsx(UserSelect, { label: "Assignee", selected: form.assigneeUser, onSelect: u => set('assigneeUser', u) })] }) })] })), pane === 1 && (_jsxs(_Fragment, { children: [_jsx(SubSection, { icon: _jsx(Ic.FileText, {}), title: "Request Type", desc: "How would you like to create this NDA?", children: _jsxs("div", { className: "rtype-opts", children: [_jsxs("div", { className: `rtype-opt ${form.mode === 'author' ? 'chosen' : ''}`, onClick: () => set('mode', 'author'), children: [_jsx("div", { className: "rtype-radio", children: _jsx("div", { className: "rtype-radio-dot" }) }), _jsx("div", { className: "rtype-icon", children: _jsx(Ic.Pen, {}) }), _jsx("div", { className: "rtype-label", children: "Author NDA" }), _jsx("div", { className: "rtype-desc", children: "Leah auto-generates the NDA from a pre-approved template." })] }), _jsxs("div", { className: `rtype-opt ${form.mode === 'upload' ? 'chosen' : ''}`, onClick: () => set('mode', 'upload'), children: [_jsx("div", { className: "rtype-radio", children: _jsx("div", { className: "rtype-radio-dot" }) }), _jsx("div", { className: "rtype-icon", children: _jsx(Ic.Upload, {}) }), _jsx("div", { className: "rtype-label", children: "Upload Paper NDA" }), _jsx("div", { className: "rtype-desc", children: "Attach a counterparty-provided draft document." })] })] }) }), form.mode === 'author' ? (_jsx(SubSection, { icon: _jsx(Ic.Clipboard, {}), title: "NDA Template", desc: "Select the template Leah will use to generate the document", children: templates.length > 0 ? (_jsx("div", { className: "tmpl-list", children: templates.map((t) => (_jsxs("div", { className: `tmpl-card ${form.selectedTemplateId === t.contractTemplateId ? 'chosen' : ''}`, onClick: () => set('selectedTemplateId', t.contractTemplateId), children: [_jsx("div", { className: "tmpl-card-icon", children: _jsx(Ic.FileText, {}) }), _jsx("div", { className: "tmpl-card-name", children: t.contractTemplateName }), _jsx("div", { className: "tmpl-card-radio", children: _jsx("div", { className: "tmpl-card-radio-dot" }) })] }, t.contractTemplateId))) })) : (_jsx("div", { className: "no-signatories", children: "No templates available." })) })) : (_jsx(SubSection, { icon: _jsx(Ic.Folder, {}), title: "Contract Document", desc: "Upload the counterparty's NDA draft", children: _jsx(FileDropzone, { file: form.uploadedFile, onFile: f => set('uploadedFile', f) }) })), intakeFieldGroups.length > 0 && (_jsx(SubSection, { icon: _jsx(Ic.FormInput, {}), title: "Agreement Terms", desc: "Provide the NDA-specific information required", children: _jsx(IntakeFieldRenderer, { groups: intakeFieldGroups, values: form.customFieldValues, onChange: (id, val) => setForm(f => ({ ...f, customFieldValues: { ...f.customFieldValues, [id]: val } })) }) }))] })), pane === 2 && (_jsxs(_Fragment, { children: [_jsx(SubSection, { icon: _jsx(Ic.User, {}), title: "Legal Entity Signatories", desc: "Extreme Networks representatives who will sign", children: _jsx(SignatoryPanel, { label: "Legal Entity", signatories: form.internalSignatories, onChange: s => set('internalSignatories', s) }) }), _jsx(SubSection, { icon: _jsx(Ic.Building, {}), title: "Counterparty Signatories", desc: "External party representatives who will sign", children: _jsx(SignatoryPanel, { label: "Counterparty", signatories: form.externalSignatories, onChange: s => set('externalSignatories', s) }) }), _jsxs(SubSection, { icon: _jsx(Ic.Send, {}), title: "Auto E-Signature", desc: "Automatically trigger e-signature workflow after document generation", children: [_jsxs("div", { className: "toggle-row", children: [_jsxs("div", { className: "toggle-copy", children: [_jsx("div", { className: "toggle-label", children: "Enable Auto E-Signature" }), _jsx("div", { className: "toggle-desc", children: "Signatories will receive an email to sign once the document is generated." })] }), _jsxs("label", { className: "toggle-switch", children: [_jsx("input", { type: "checkbox", checked: form.autoESign, onChange: e => set('autoESign', e.target.checked) }), _jsx("div", { className: "toggle-track" }), _jsx("div", { className: "toggle-thumb" })] })] }), form.autoESign && (_jsxs(_Fragment, { children: [_jsxs("div", { className: "field", style: { marginTop: 4 }, children: [_jsx("label", { children: "E-Sign Email Subject" }), _jsx("input", { value: form.eSignSubject, onChange: e => set('eSignSubject', e.target.value) })] }), !hasSignatory && (_jsxs("div", { className: "inline-error", style: { marginTop: 12 }, children: [_jsx(Ic.AlertTriangle, {}), "Please add at least one signatory to enable auto e-signature."] }))] }))] })] }))] }), _jsxs("div", { className: "main-footer", children: [pane > 0 && (_jsxs("button", { className: "btn-back", onClick: goBack, children: [_jsx(Ic.ChevronLeft, {}), " Back"] })), _jsx("div", { style: { flex: 1 } }), pane < 2 ? (_jsxs("button", { className: "btn-next", onClick: goNext, children: ["Next ", _jsx(Ic.ChevronRight, {})] })) : (_jsxs("button", { className: "btn-submit", onClick: () => setShowConfirm(true), disabled: !canSubmit, children: [_jsx(Ic.ClipboardCheck, {}), " Review & Submit"] }))] })] })] }), showConfirm && (_jsx(ConfirmModal, { form: form, templates: templates, onConfirm: handleConfirm, onCancel: () => setShowConfirm(false), busy: phase === 'creating', errorMsg: errorMsg }))] }));
}
