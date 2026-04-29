import { json, err, options } from '../../_shared/leahClient';
export const onRequestOptions = () => options();
export const onRequestPost = async ({ request, env, waitUntil }) => {
    let body;
    try {
        body = await request.json();
    }
    catch {
        return err('Invalid JSON body', 400);
    }
    waitUntil(runBackgroundJob(env, body));
    return json({ ok: true, message: 'Background processing started' });
};
function delay(ms) { return new Promise(r => setTimeout(r, ms)); }
async function klog(env, requestId, step, data) {
    try {
        await env.MASTER_DATA_KV.put(`dbg-${requestId}-${step}`, JSON.stringify({ ts: new Date().toISOString(), ...(typeof data === 'object' && data !== null ? data : { value: data }) }), { expirationTtl: 7200 });
    }
    catch { /* never break the job */ }
}
async function getToken(env) {
    const cached = await env.MASTER_DATA_KV.get('auth-token');
    if (cached && cached !== 'undefined' && cached !== 'null')
        return cached;
    const r = await fetch(`${env.LEAH_BASE_URL}/cpaimt_auth/auth/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ grant_type: 'password', username: env.LEAH_USERNAME, password: env.LEAH_PASSWORD, domain: env.LEAH_TENANT }),
    });
    if (!r.ok)
        throw new Error(`Auth failed: ${r.status}`);
    const d = await r.json();
    const token = (d?.data?.access_token ?? d?.access_token);
    if (!token)
        throw new Error(`Auth missing access_token`);
    await env.MASTER_DATA_KV.put('auth-token', token, { expirationTtl: 3000 });
    return token;
}
async function runBackgroundJob(env, body) {
    const tenant = env.LEAH_TENANT;
    const base = `${env.LEAH_BASE_URL}/cpaimt_api`;
    const { requestId, mode, templateId, applicationTypeId = 1731, username, autoESign = false, signatories = [], eSignSubject = 'NDA — Signature Request', } = body;
    // ALWAYS use the service account for Leah API calls — the end-user account
    // (e.g. Satyam.Raj@integreon.com) does not have access to Questionnaire/versions endpoints.
    const svcUser = env.LEAH_REQUESTOR_USERNAME || env.LEAH_USERNAME;
    await env.MASTER_DATA_KV.put(`vs-${requestId}`, JSON.stringify({ status: 'pending' }), { expirationTtl: 3600 });
    await klog(env, requestId, '0-start', { mode, templateId, applicationTypeId, username, svcUser, autoESign, sigCount: signatories.length });
    try {
        const token = await getToken(env);
        const hdr = { Authorization: `Bearer ${token}`, tenant, 'x-tenant-name': tenant };
        await klog(env, requestId, '1-auth-ok', { tokenLen: token.length });
        // ── Step 1: Generate version ──────────────────────────────────────────────
        if (mode === 'author' && templateId) {
            const qUrl = `${base}/api/${tenant}/v1/Questionnaire?` + new URLSearchParams({
                ContractTemplateId: String(templateId),
                ApplicationTypeId: String(applicationTypeId),
                RequestorUsername: svcUser,
                RequestId: String(requestId),
            });
            const qRes = await fetch(qUrl, { headers: hdr });
            const qText = await qRes.text();
            await klog(env, requestId, '2-q-get', { status: qRes.status, preview: qText.slice(0, 300) });
            let qData = null;
            try {
                qData = JSON.parse(qText);
            }
            catch { /* leave null */ }
            const fd = new FormData();
            fd.append('ApplicationTypeId', String(applicationTypeId));
            fd.append('ContractTemplateId', String(templateId));
            fd.append('RequestId', String(requestId));
            fd.append('IsAI', 'false');
            fd.append('TemplateJson', JSON.stringify(qData));
            fd.append('RequestorUsername', svcUser);
            const postRes = await fetch(`${base}/api/${tenant}/v1/Questionnaire`, { method: 'POST', headers: hdr, body: fd });
            const postText = await postRes.text();
            await klog(env, requestId, '3-q-post', { status: postRes.status, preview: postText.slice(0, 300) });
            await delay(5000);
        }
        // ── Step 2: Poll for versionId (16 × 3 s = 48 s max) ────────────────────
        let versionId;
        for (let i = 0; i < 16; i++) {
            try {
                const vRes = await fetch(`${base}/api/${tenant}/v1/snapshot/versions?requestId=${requestId}&requestorUsername=${encodeURIComponent(svcUser)}`, { headers: hdr });
                const vText = await vRes.text();
                let raw = [];
                try {
                    const d = JSON.parse(vText);
                    raw = Array.isArray(d) ? d : Array.isArray(d?.data) ? d.data : [];
                }
                catch { /* */ }
                const first = raw.find(v => Number(v.versionId ?? v.id ?? 0) > 0);
                if (first) {
                    versionId = Number(first.versionId ?? first.id);
                    await klog(env, requestId, '4-version-obj', { keys: Object.keys(first), sample: JSON.stringify(first).slice(0, 600) });
                    break;
                }
                await klog(env, requestId, `4-poll-${i}`, { status: vRes.status, count: raw.length, preview: vText.slice(0, 200) });
            }
            catch { /* */ }
            await delay(3000);
        }
        if (!versionId) {
            await env.MASTER_DATA_KV.put(`vs-${requestId}`, JSON.stringify({ status: 'error', reason: 'versionId not found' }), { expirationTtl: 3600 });
            await klog(env, requestId, '5-no-version', {});
            return;
        }
        // ── Step 3: Resolve contractId — use recordId (≠ requestId) ──────────────
        // NEVER return early; always fall through to write 'ready' and attempt eSign
        let contractId = requestId; // safe fallback
        let contractIdSource = 'fallback';
        try {
            const dRes = await fetch(`${env.LEAH_NEW_CLOUD_URL}/api/${tenant}/contract-request/${requestId}`, { headers: hdr });
            const dText = await dRes.text();
            await klog(env, requestId, '5-detail-raw', { status: dRes.status, preview: dText.slice(0, 500) });
            if (dRes.ok) {
                let detail = null;
                try {
                    detail = JSON.parse(dText);
                }
                catch { /* ignore */ }
                if (detail) {
                    const inner = detail?.data ?? detail;
                    // recordId is the collaboration document ID — different from requestId (id)
                    const recId = inner?.recordId != null ? Number(inner.recordId) : 0;
                    await klog(env, requestId, '5-detail-fields', { id: inner?.id, recordId: inner?.recordId, recId });
                    if (recId > 0) {
                        contractId = recId;
                        contractIdSource = 'recordId';
                    }
                }
            }
        }
        catch (e) {
            await klog(env, requestId, '5-detail-exception', { message: e?.message ?? String(e) });
        }
        await klog(env, requestId, '6-ready', { versionId, contractId, contractIdSource });
        await env.MASTER_DATA_KV.put(`vs-${requestId}`, JSON.stringify({ status: 'ready', versionId, contractId }), { expirationTtl: 3600 });
        // ── Step 4: Send e-signature if requested ─────────────────────────────────
        const validSigs = signatories.filter(s => s.name && s.email);
        if (!autoESign || validSigs.length === 0) {
            await klog(env, requestId, '7-esign-skip', { autoESign, sigCount: validSigs.length });
            return;
        }
        // Build multipart/form-data ENTIRELY server-side (avoids browser boundary issues)
        // Leah's ASP.NET binder expects indexed dot notation, e.g. Recipients[0].Name.
        const efd = new FormData();
        efd.append('RequestId', String(requestId));
        efd.append('ContractId', String(contractId));
        efd.append('ContractVersionId', String(versionId));
        efd.append('RequestorUsername', svcUser);
        efd.append('Subject', eSignSubject);
        efd.append('IsDraft', 'false');
        efd.append('ShouldBeSanitized', 'false');
        efd.append('isContractFileHasComment', 'false');
        efd.append('GenerateRecipientViewer', 'false');
        efd.append('AddApprovalAuditHistory', 'false');
        efd.append('OnlyIncludeLatestVersionApprovals', 'false');
        efd.append('SigningSystemAccountId', '1');
        if (env.LEAH_EMAIL_TEMPLATE_ID)
            efd.append('EmailTemplateId', env.LEAH_EMAIL_TEMPLATE_ID);
        efd.append('SupportingDocumentIds', String(versionId));
        efd.append('documentOrder[0].Id', String(versionId));
        efd.append('documentOrder[0].Type', 'Contract');
        validSigs.forEach((s, i) => {
            efd.append(`Recipients[${i}].Name`, s.name);
            efd.append(`Recipients[${i}].EmailId`, s.email);
            efd.append(`Recipients[${i}].Order`, String(s.order ?? i + 1));
            efd.append(`Recipients[${i}].TemplateForm`, 'false');
            efd.append(`Recipients[${i}].IncludeApprovalHistory`, 'false');
        });
        await klog(env, requestId, '7-esign-payload', {
            requestId, contractId, versionId, sigCount: validSigs.length, subject: eSignSubject,
            fieldNames: Array.from(efd.keys()),
        });
        const eRes = await fetch(`${base}/api/${tenant}/v1/contracteSign`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}`, tenant, 'x-tenant-name': tenant },
            body: efd,
        });
        const eText = await eRes.text();
        await klog(env, requestId, '8-esign-response', { status: eRes.status, body: eText.slice(0, 500) });
        if (eRes.ok) {
            await env.MASTER_DATA_KV.put(`vs-${requestId}`, JSON.stringify({ status: 'complete', versionId, contractId, eSignSent: true }), { expirationTtl: 3600 });
        }
        else {
            await env.MASTER_DATA_KV.put(`vs-${requestId}`, JSON.stringify({ status: 'esign-failed', versionId, contractId, eSignError: eText.slice(0, 300) }), { expirationTtl: 3600 });
        }
    }
    catch (e) {
        await env.MASTER_DATA_KV.put(`vs-${requestId}`, JSON.stringify({ status: 'error', reason: e?.message }), { expirationTtl: 3600 });
        await klog(env, requestId, 'ERROR', { message: e?.message ?? String(e) });
    }
}
