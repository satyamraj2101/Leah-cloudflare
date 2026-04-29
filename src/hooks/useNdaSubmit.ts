import { useState } from 'react';
import { NdaFormState, SubmitPhase, SubmitResult } from '../types';

export function useNdaSubmit() {
  const [phase, setPhase] = useState<SubmitPhase>('idle');
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // context.fallbackTemplateId: the first loaded template — used by process.ts when
  // the user picks "Let Leah auto-select" and Leah's template-rule API returns nothing.
  async function submit(form: NdaFormState, context: { fallbackTemplateId?: number } = {}) {
    setPhase('creating');
    setErrorMsg(null);
    try {
      // ── Config ──────────────────────────────────────────────────────────────
      const cfgRes = await fetch('/api/meta/config');
      const cfg = cfgRes.ok ? await cfgRes.json() : {};
      const userId   = Number(cfg.userId   ?? 9099);
      const deptId   = Number(cfg.deptId   ?? 7);
      const username = cfg.username ?? 'abhineet.pani@integreon.com';

      // ── Address for counterparty ─────────────────────────────────────────────
      let addressDetailId: number | null = null;
      if (form.counterparty?.clientId) {
        try {
          const ar = await fetch(`/api/master/client-address?clientId=${form.counterparty.clientId}`);
          if (ar.ok) addressDetailId = (await ar.json()).addressDetailId ?? null;
        } catch { /* non-fatal */ }
      }

      // ── Build custom fields ──────────────────────────────────────────────────
      const customFields = Object.entries(form.customFieldValues)
        .filter(([, v]) => v !== '' && v !== null && v !== undefined)
        .map(([id, value]) => ({ customFieldId: Number(id), customFieldValue: String(value) }));

      const reqUserId   = form.requestorUser?.userId       ?? userId;
      const reqDeptId   = form.requestorUser?.departmentId ?? deptId;
      const reqUsername = form.requestorUser?.email        ?? username;
      const asnUserId   = form.assigneeUser?.userId        ?? userId;
      const asnDeptId   = form.assigneeUser?.departmentId  ?? deptId;

      // ── Step 1: Create contract ──────────────────────────────────────────────
      const createRes = await fetch('/api/nda/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: 0, applicationTypeId: 1731,
          contractTemplateId: form.mode === 'author' ? (form.selectedTemplateId ?? null) : null,
          requestTypeId: 1, recordId: 0,
          isUploadedContract: form.mode === 'upload',
          description: `NDA - ${form.counterparty?.name ?? 'External Party'} - ${new Date().toLocaleDateString()}`,
          isConfidential: false,
          requestorUsername: reqUsername, requestorId: reqUserId, requestorDpId: reqDeptId,
          requesterUser: { UserId: reqUserId, DepartmentId: reqDeptId },
          assignees: [{ userId: asnUserId, departmentId: asnDeptId, isPrimary: true }],
          clients: form.counterparty ? [{ clientId: form.counterparty.clientId, isPrimary: true, addressDetailId }] : [],
          legalParties: form.legalEntity ? [{ legalPartyId: form.legalEntity.legalPartyId, isPrimary: true }] : [],
          customFields, skipCustomFields: customFields.length === 0, skipClientCustomFields: true,
          confidentialRecords: [], integrationId: ['nda-intake-portal'],
        }),
      });
      if (!createRes.ok) throw new Error(`Create failed: ${createRes.status} - ${await createRes.text()}`);
      const createData = await createRes.json();
      const rawId = typeof createData === 'number' ? createData
        : typeof createData?.data === 'number' ? createData.data
        : (createData?.data?.id ?? createData?.data?.requestId ?? createData?.requestId ?? createData?.id ?? createData?.data);
      const requestId: number = Number(rawId);
      if (!Number.isFinite(requestId) || requestId <= 0) {
        throw new Error('Contract request was created but requestId could not be resolved.');
      }

      // ── Step 2: Upload document (upload mode only) ──────────────────────────
      let uploadedFileId = 0;
      if (form.mode === 'upload' && form.uploadedFile) {
        const uploadFd = new FormData();
        uploadFd.append('RequestId',        String(requestId));
        uploadFd.append('RequestorUsername', reqUsername);
        uploadFd.append('file',             form.uploadedFile, form.uploadedFile.name);
        const uploadRes = await fetch('/api/nda/upload-document', { method: 'POST', body: uploadFd });
        if (!uploadRes.ok) {
          const uploadErr = await uploadRes.text();
          throw new Error(`Document upload failed: ${uploadErr.slice(0, 200)}`);
        }
        // Extract the contractFileId from the upload response.
        // Leah can return: number | { contractFileId } | { data: number } | { data: { contractFileId } }
        try {
          const uploadData = await uploadRes.json();
          // If the top-level is a plain number, use it directly
          if (typeof uploadData === 'number' && uploadData > 0) {
            uploadedFileId = uploadData;
          } else {
            const inner = uploadData?.data ?? uploadData;
            if (typeof inner === 'number' && inner > 0) {
              uploadedFileId = inner;
            } else {
              uploadedFileId = Number(
                inner?.contractFileId ?? inner?.contractVersionId ??
                inner?.versionId ?? inner?.fileId ?? inner?.id ?? 0
              );
            }
          }
        } catch { /* non-fatal — process.ts will fall back to contractfile polling */ }
      }

      // ── Step 3: Kick background version generation + eSign ──────────────────
      const allSignatories = [
        ...form.internalSignatories.map((s, i) => ({ ...s, order: i + 1 })),
        ...form.externalSignatories.map((s, i) => ({ ...s, order: form.internalSignatories.length + i + 1 })),
      ].filter(s => s.name && s.email);

      const willESign = form.autoESign && allSignatories.length > 0;
      const eSignMessage = form.eSignMessage || form.eSignSubject || `NDA Signature Request - ${form.counterparty?.name ?? ''}`;
      const eSignSubjectClean = form.eSignSubject || `NDA Signature Request - ${form.counterparty?.name ?? ''}`;

      fetch('/api/nda/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId,
          mode: form.mode,
          templateId: form.selectedTemplateId ?? null,
          // Fallback template used when user picks "Let Leah auto-select" and the
          // Leah template-rule API returns no matches for this requestId.
          fallbackTemplateId: (!form.selectedTemplateId && context.fallbackTemplateId)
            ? context.fallbackTemplateId
            : undefined,
          applicationTypeId: 1731,
          username: reqUsername,
          autoESign: willESign,
          signatories: allSignatories,
          eSignSubject: eSignSubjectClean,
          eSignMessage,
          uploadedFileId: uploadedFileId || undefined,
        }),
      }).catch(() => {});

      // ── Show success immediately ─────────────────────────────────────────────
      setResult({ requestId, eSignTriggered: willESign });
      setPhase('done');

    } catch (e: any) {
      setErrorMsg((e.message ?? 'Submission failed').replace(/^Create failed: \d+ - /, ''));
      setPhase('error');
    }
  }

  function reset() { setPhase('idle'); setResult(null); setErrorMsg(null); }
  return { phase, result, errorMsg, submit, reset };
}
