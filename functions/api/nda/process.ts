import { Env, json, err, options } from '../../_shared/leahClient';

export const onRequestOptions = () => options();

export const onRequestPost: PagesFunction<Env> = async ({ request, env, waitUntil }) => {
  let body: any;
  try { body = await request.json(); }
  catch { return err('Invalid JSON body', 400); }
  waitUntil(runBackgroundJob(env, body));
  return json({ ok: true, message: 'Background processing started' });
};

function delay(ms: number) { return new Promise(r => setTimeout(r, ms)); }

async function klog(env: Env, requestId: number, step: string, data: unknown) {
  try {
    await env.MASTER_DATA_KV.put(
      `dbg-${requestId}-${step}`,
      JSON.stringify({ ts: new Date().toISOString(), ...(typeof data === 'object' && data !== null ? data : { value: data }) }),
      { expirationTtl: 7200 }
    );
  } catch { /* never break the job */ }
}

async function getToken(env: Env): Promise<string> {
  const cached = await env.MASTER_DATA_KV.get('auth-token');
  if (cached && cached !== 'undefined' && cached !== 'null') return cached;
  const r = await fetch(`${env.LEAH_BASE_URL}/cpaimt_auth/auth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ grant_type: 'password', username: env.LEAH_USERNAME, password: env.LEAH_PASSWORD, domain: env.LEAH_TENANT }),
  });
  if (!r.ok) throw new Error(`Auth failed: ${r.status}`);
  const d: any = await r.json();
  const token = (d?.data?.access_token ?? d?.access_token) as string;
  if (!token) throw new Error(`Auth missing access_token`);
  await env.MASTER_DATA_KV.put('auth-token', token, { expirationTtl: 3000 });
  return token;
}

interface Signatory { name: string; email: string; order: number; }

async function runBackgroundJob(env: Env, body: {
  requestId: number;
  mode: 'author' | 'upload';
  templateId?: number | null;
  // Fallback template ID passed from the frontend (first loaded template).
  // Used when user picks "Let Leah auto-select" and all API-based detection fails.
  fallbackTemplateId?: number | null;
  applicationTypeId?: number;
  username: string;
  autoESign?: boolean;
  signatories?: Signatory[];
  eSignSubject?: string;
  eSignMessage?: string;
  uploadedFileId?: number;
}) {
  const tenant = env.LEAH_TENANT;
  const base   = `${env.LEAH_BASE_URL}/cpaimt_api`;
  const {
    requestId, mode, templateId, applicationTypeId = 1731, username,
    autoESign = false, signatories = [], uploadedFileId = 0,
    fallbackTemplateId = null,
  } = body;
  const eSignSubjectText = body.eSignSubject || 'NDA - Signature Request';
  const eSignMsg = body.eSignMessage || eSignSubjectText;

  // ALWAYS use the service account for Leah API calls — the end-user account
  // does not have access to Questionnaire/versions endpoints.
  const svcUser = env.LEAH_REQUESTOR_USERNAME || env.LEAH_USERNAME;

  await env.MASTER_DATA_KV.put(`vs-${requestId}`, JSON.stringify({ status: 'pending' }), { expirationTtl: 3600 });
  await klog(env, requestId, '0-start', { mode, templateId, fallbackTemplateId, applicationTypeId, username, svcUser, autoESign, sigCount: signatories.length });

  try {
    const token = await getToken(env);
    const hdr: Record<string, string> = { Authorization: `Bearer ${token}`, tenant, 'x-tenant-name': tenant };
    await klog(env, requestId, '1-auth-ok', { tokenLen: token.length });

    // ── Step 1: Generate version (author mode only) ───────────────────────────
    if (mode === 'author') {
      let effectiveTemplateId = Number(templateId ?? 0);

      // Method A: if user explicitly selected a template, it's already set above.

      // Method B: try the NEW CLOUD contract-request detail endpoint — some Leah
      // setups store the resolved templateId on the newly created request.
      if (!effectiveTemplateId) {
        try {
          const detailRes = await fetch(`${env.LEAH_NEW_CLOUD_URL}/api/${tenant}/contract-request/${requestId}`, { headers: hdr });
          const detailText = await detailRes.text();
          let detail: any = null;
          try { detail = JSON.parse(detailText); } catch { /* ignore */ }
          // Handle single and double nesting: { data: { ... } } or { data: { data: { ... } } }
          const inner = detail?.data?.data ?? detail?.data ?? detail;
          effectiveTemplateId = Number(
            inner?.contractTemplateId ?? inner?.templateId ??
            inner?.contractTemplate?.contractTemplateId ??
            inner?.template?.contractTemplateId ?? 0
          );
          await klog(env, requestId, '1-template-from-detail', {
            status: detailRes.status,
            templateId: effectiveTemplateId || null,
            preview: detailText.slice(0, 350),
          });
        } catch (e: any) {
          await klog(env, requestId, '1-template-detail-error', { message: e?.message ?? String(e) });
        }
      }

      // Method C: query the OLD PROD contractTemplate endpoint which returns
      // applicable templates for the given requestId/applicationTypeId.
      if (!effectiveTemplateId) {
        try {
          const tUrl = `${base}/api/${tenant}/v1/contractTemplate?` + new URLSearchParams({
            'filter.applicationTypeId': String(applicationTypeId),
            'filter.requestId': String(requestId),
            'filter.RequestType': '1',
          });
          const tRes = await fetch(tUrl, { headers: hdr });
          const tText = await tRes.text();
          let applicable: any[] = [];
          try {
            const d: any = JSON.parse(tText);
            // Handle { data: [] }, { results: [] }, { data: { data: [] } }, or plain []
            applicable = Array.isArray(d?.data?.data) ? d.data.data
              : Array.isArray(d?.data) ? d.data
              : Array.isArray(d?.results) ? d.results
              : Array.isArray(d) ? d : [];
          } catch { /* leave empty */ }
          const detected = applicable.find(t => Number(t.contractTemplateId ?? t.id ?? 0) > 0);
          effectiveTemplateId = Number(detected?.contractTemplateId ?? detected?.id ?? 0);
          await klog(env, requestId, '1-template-auto', {
            status: tRes.status,
            count: applicable.length,
            templateId: effectiveTemplateId || null,
            templateName: detected?.contractTemplateName ?? detected?.name ?? null,
          });
        } catch (e: any) {
          await klog(env, requestId, '1-template-auto-error', { message: e?.message ?? String(e) });
        }
      }

      // Method D (last resort): use the fallback template sent by the frontend.
      // This is the first template loaded in the UI — it guarantees a valid templateId
      // even when "Let Leah auto-select" is chosen and all API lookups return nothing.
      if (!effectiveTemplateId && Number(fallbackTemplateId ?? 0) > 0) {
        effectiveTemplateId = Number(fallbackTemplateId);
        await klog(env, requestId, '1-template-fallback', { effectiveTemplateId });
      }

      if (!effectiveTemplateId) {
        // No template found via any method — cannot generate a document.
        await env.MASTER_DATA_KV.put(`vs-${requestId}`, JSON.stringify({ status: 'error', reason: 'No applicable template found' }), { expirationTtl: 3600 });
        await klog(env, requestId, '1-template-missing', {});
        return;
      }

      // Call Questionnaire API to trigger document generation.
      const qUrl = `${base}/api/${tenant}/v1/Questionnaire?` + new URLSearchParams({
        ContractTemplateId: String(effectiveTemplateId),
        ApplicationTypeId:  String(applicationTypeId),
        RequestorUsername:  svcUser,
        RequestId:          String(requestId),
      });
      const qRes  = await fetch(qUrl, { headers: hdr });
      const qText = await qRes.text();
      await klog(env, requestId, '2-q-get', { status: qRes.status, preview: qText.slice(0, 300) });

      let qData: any = null;
      try { qData = JSON.parse(qText); } catch { /* leave null */ }

      const fd = new FormData();
      fd.append('ApplicationTypeId',  String(applicationTypeId));
      fd.append('ContractTemplateId', String(effectiveTemplateId));
      fd.append('RequestId',          String(requestId));
      fd.append('IsAI',               'false');
      fd.append('TemplateJson',       JSON.stringify(qData));
      fd.append('RequestorUsername',  svcUser);

      const postRes = await fetch(`${base}/api/${tenant}/v1/Questionnaire`, { method: 'POST', headers: hdr, body: fd });
      const postText = await postRes.text();
      await klog(env, requestId, '3-q-post', { status: postRes.status, preview: postText.slice(0, 300) });
      await delay(5000);
    }

    // ── Step 2: Resolve versionId ─────────────────────────────────────────────
    // For author mode: snapshot versions are created by the Questionnaire POST.
    // For upload mode: the upload creates a contractFile (not a snapshot version).
    //   We track whether we found a true snapshot version or just a contractFileId
    //   because Leah's eSign API treats ContractVersionId differently for each.
    let versionId: number | undefined;
    let versionIsSnapshot = false; // true = snapshot version; false = contractFileId

    if (mode === 'upload') {
      // Primary: check if Leah created a snapshot version for the uploaded file
      // (some configurations do this automatically). Poll for up to 24s.
      for (let i = 0; i < 8; i++) {
        try {
          const vRes  = await fetch(`${base}/api/${tenant}/v1/snapshot/versions?requestId=${requestId}&requestorUsername=${encodeURIComponent(svcUser)}`, { headers: hdr });
          const vText = await vRes.text();
          let raw: any[] = [];
          try { const d: any = JSON.parse(vText); raw = Array.isArray(d) ? d : Array.isArray(d?.data) ? d.data : []; } catch { /* */ }
          const first = raw.find(v => Number(v.versionId ?? v.id ?? 0) > 0);
          if (first) {
            versionId = Number(first.versionId ?? first.id);
            versionIsSnapshot = true;
            await klog(env, requestId, '4-version-upload-snapshot', { versionId });
            break;
          }
          await klog(env, requestId, `4-upload-snapshot-poll-${i}`, { status: vRes.status, count: raw.length });
        } catch (e: any) {
          await klog(env, requestId, `4-upload-snapshot-err-${i}`, { message: e?.message });
        }
        await delay(3000);
      }

      // Fallback 1: use the contractFileId from the upload response (passed by frontend).
      if (!versionId && uploadedFileId > 0) {
        versionId = uploadedFileId;
        versionIsSnapshot = false;
        await klog(env, requestId, '4-version-from-upload-response', { versionId });
      }

      // Fallback 2: poll /v1/contractfile to find the uploaded file.
      if (!versionId) {
        for (let i = 0; i < 8; i++) {
          try {
            const cfRes  = await fetch(
              `${base}/api/${tenant}/v1/contractfile?requestId=${requestId}&requestorUsername=${encodeURIComponent(svcUser)}`,
              { headers: hdr }
            );
            const cfText = await cfRes.text();
            let raw: any[] = [];
            try {
              const d: any = JSON.parse(cfText);
              raw = Array.isArray(d) ? d : Array.isArray(d?.data) ? d.data : Array.isArray(d?.results) ? d.results : [];
            } catch { /* */ }
            const first = raw.find((f: any) => Number(f.contractFileId ?? f.versionId ?? f.id ?? 0) > 0);
            if (first) {
              versionId = Number(first.contractFileId ?? first.versionId ?? first.id);
              versionIsSnapshot = false;
              await klog(env, requestId, '4-version-from-contractfile', { versionId, keys: Object.keys(first), sample: JSON.stringify(first).slice(0, 400) });
              break;
            }
            await klog(env, requestId, `4-cf-poll-${i}`, { status: cfRes.status, count: raw.length, preview: cfText.slice(0, 200) });
          } catch (e: any) {
            await klog(env, requestId, `4-cf-poll-err-${i}`, { message: e?.message });
          }
          await delay(3000);
        }
      }

      // Final fallback: use requestId as a proxy so eSign can still be attempted.
      if (!versionId) {
        await klog(env, requestId, '4-version-upload-fallback-requestId', { requestId });
        versionId = requestId;
        versionIsSnapshot = false;
      }
    } else {
      // author mode: poll snapshot/versions (16 × 3 s = 48 s max)
      for (let i = 0; i < 16; i++) {
        try {
          const vRes  = await fetch(`${base}/api/${tenant}/v1/snapshot/versions?requestId=${requestId}&requestorUsername=${encodeURIComponent(svcUser)}`, { headers: hdr });
          const vText = await vRes.text();
          let raw: any[] = [];
          try { const d: any = JSON.parse(vText); raw = Array.isArray(d) ? d : Array.isArray(d?.data) ? d.data : []; } catch { /* */ }
          const first = raw.find(v => Number(v.versionId ?? v.id ?? 0) > 0);
          if (first) {
            versionId = Number(first.versionId ?? first.id);
            versionIsSnapshot = true;
            await klog(env, requestId, '4-version-obj', { keys: Object.keys(first), sample: JSON.stringify(first).slice(0, 600) });
            break;
          }
          await klog(env, requestId, `4-poll-${i}`, { status: vRes.status, count: raw.length, preview: vText.slice(0, 200) });
        } catch { /* */ }
        await delay(3000);
      }

      if (!versionId) {
        await env.MASTER_DATA_KV.put(`vs-${requestId}`, JSON.stringify({ status: 'error', reason: 'versionId not found' }), { expirationTtl: 3600 });
        await klog(env, requestId, '5-no-version', {});
        return;
      }
    }

    // ── Step 3: Resolve contractId — Leah eSign expects recordId (not requestId)
    // Handle both single-nested { data: { id, recordId } } and
    // double-nested { data: { data: { id, recordId } } } Leah responses.
    // NEVER return early here; always fall through to write 'ready' and attempt eSign.
    let contractId: number = requestId; // safe fallback
    let contractIdSource = 'requestId-fallback';
    try {
      const dRes  = await fetch(`${env.LEAH_NEW_CLOUD_URL}/api/${tenant}/contract-request/${requestId}`, { headers: hdr });
      const dText = await dRes.text();
      await klog(env, requestId, '5-detail-raw', { status: dRes.status, preview: dText.slice(0, 500) });

      if (dRes.ok) {
        let detail: any = null;
        try { detail = JSON.parse(dText); } catch { /* ignore */ }
        if (detail) {
          // Unwrap single or double nesting from Leah's envelope
          const inner = detail?.data?.data ?? detail?.data ?? detail;
          const recId = inner?.recordId != null ? Number(inner.recordId) : 0;
          await klog(env, requestId, '5-detail-fields', { id: inner?.id, recordId: inner?.recordId, recId });
          if (recId > 0) {
            contractId = recId;
            contractIdSource = 'recordId';
          }
        }
      }
    } catch (e: any) {
      await klog(env, requestId, '5-detail-exception', { message: e?.message ?? String(e) });
    }

    await klog(env, requestId, '6-ready', { versionId, versionIsSnapshot, contractId, contractIdSource });
    await env.MASTER_DATA_KV.put(
      `vs-${requestId}`,
      JSON.stringify({ status: 'ready', versionId, contractId }),
      { expirationTtl: 3600 }
    );

    // ── Step 4: Send e-signature if requested ─────────────────────────────────
    const validSigs = signatories.filter(s => s.name && s.email);
    if (!autoESign || validSigs.length === 0) {
      await klog(env, requestId, '7-esign-skip', { autoESign, sigCount: validSigs.length });
      return;
    }

    // For upload mode the document is a contractFile, not a snapshot version.
    // Leah's eSign API distinguishes these:
    //   - ContractVersionId: snapshot version ID (use 0 if none exists)
    //   - documentOrder[0].Id: the actual file ID to send for signing
    //   - SupportingDocumentIds: same file ID
    const esignVersionId = versionIsSnapshot ? versionId! : 0;
    const esignDocId     = versionId!; // always the actual file/version ID

    // Build multipart/form-data server-side (Leah's ASP.NET binder expects
    // indexed dot notation, e.g. Recipients[0].Name).
    const efd = new FormData();
    efd.append('RequestId',               String(requestId));
    efd.append('ContractId',              String(contractId));
    efd.append('ContractVersionId',       String(esignVersionId));
    efd.append('IsDraft',                 'false');
    efd.append('RequestorUsername',       username || svcUser);
    efd.append('ShouldBeSanitized',       'false');
    efd.append('isContractFileHasComment','false');

    validSigs.forEach((s, i) => {
      efd.append(`Recipients[${i}].Name`,    s.name);
      efd.append(`Recipients[${i}].EmailId`, s.email);
      efd.append(`Recipients[${i}].Order`,   String(s.order ?? i + 1));
      efd.append(`Recipients[${i}].TemplateForm`, 'false');
      efd.append(`Recipients[${i}].IncludeApprovalHistory`, 'false');
    });

    efd.append('Subject',                  eSignSubjectText);
    efd.append('Message',                  eSignMsg);
    efd.append('EmailTemplateId',          env.LEAH_EMAIL_TEMPLATE_ID || 'undefined');
    efd.append('SupportingDocumentIds',    String(esignDocId));
    efd.append('SigningSystemAccountId',   '1');
    efd.append('GenerateRecipientViewer',  'false');
    efd.append('AddApprovalAuditHistory',  'false');
    efd.append('OnlyIncludeLatestVersionApprovals', 'false');
    efd.append('documentOrder[0].Id',      String(esignDocId));
    efd.append('documentOrder[0].Type',    'Contract');

    await klog(env, requestId, '7-esign-payload', {
      requestId, contractId, esignVersionId, esignDocId,
      versionIsSnapshot, sigCount: validSigs.length, subject: eSignSubjectText,
      requestorUsername: username || svcUser,
      fieldNames: Array.from(efd.keys()),
    });

    const eRes  = await fetch(`${base}/api/${tenant}/v1/contracteSign`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, tenant, 'x-tenant-name': tenant },
      body: efd,
    });
    const eText = await eRes.text();
    await klog(env, requestId, '8-esign-response', { status: eRes.status, body: eText.slice(0, 500) });

    if (eRes.ok) {
      await env.MASTER_DATA_KV.put(
        `vs-${requestId}`,
        JSON.stringify({ status: 'complete', versionId, contractId, eSignSent: true }),
        { expirationTtl: 3600 }
      );
    } else {
      await env.MASTER_DATA_KV.put(
        `vs-${requestId}`,
        JSON.stringify({ status: 'esign-failed', versionId, contractId, eSignError: eText.slice(0, 300) }),
        { expirationTtl: 3600 }
      );
    }

  } catch (e: any) {
    await env.MASTER_DATA_KV.put(`vs-${requestId}`, JSON.stringify({ status: 'error', reason: e?.message }), { expirationTtl: 3600 });
    await klog(env, requestId, 'ERROR', { message: e?.message ?? String(e) });
  }
}
