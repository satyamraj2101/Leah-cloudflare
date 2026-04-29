import { Env, json, err, options } from '../../_shared/leahClient';

export const onRequestOptions = () => options();

/**
 * POST /api/nda/upload-document
 * Accepts: { RequestId, RequestorUsername } + file (multipart)
 * Forwards to: POST /api/{tenant}/v1/contractfile/upload (old prod — cpaimt_api)
 *
 * Required fields per leah-toolkit contractRequest.ts uploadContractFile():
 *   RequestId, file, RequestorUsername, IsContractVersion=true, DocumentType=1,
 *   Title (filename), IsChildRequest=false, IsDescriptor=false,
 *   isApprovalOverride=false, IsAttachmentUploadComplete=true,
 *   IsFinalSignedCopy=false, Comment=""
 */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    // Auth
    const cached = await env.MASTER_DATA_KV.get('auth-token');
    let token = (cached && cached !== 'undefined' && cached !== 'null') ? cached : null;
    if (!token) {
      const r = await fetch(`${env.LEAH_BASE_URL}/cpaimt_auth/auth/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ grant_type: 'password', username: env.LEAH_USERNAME, password: env.LEAH_PASSWORD, domain: env.LEAH_TENANT }),
      });
      if (!r.ok) throw new Error(`Auth failed: ${r.status}`);
      const d: any = await r.json();
      token = (d?.data?.access_token ?? d?.access_token) as string;
      if (!token) throw new Error('Auth response missing access_token');
      await env.MASTER_DATA_KV.put('auth-token', token, { expirationTtl: 3000 });
    }

    // Parse incoming form — browser sends RequestId + file
    const incoming = await request.formData();
    const requestId      = incoming.get('RequestId') as string;
    const requestorUser  = (incoming.get('RequestorUsername') as string) || env.LEAH_REQUESTOR_USERNAME || env.LEAH_USERNAME;
    const file           = incoming.get('file') as File | null;

    if (!requestId) return err('RequestId is required', 400);
    if (!file)      return err('file is required', 400);

    // Build the complete payload matching leah-toolkit's uploadContractFile()
    const fd = new FormData();
    fd.append('RequestId',                String(requestId));
    fd.append('file',                     file, file.name);
    fd.append('RequestorUsername',        requestorUser);
    fd.append('IsContractVersion',        'true');
    fd.append('DocumentType',             '1');
    fd.append('Title',                    file.name);
    fd.append('IsChildRequest',           'false');
    fd.append('IsDescriptor',             'false');
    fd.append('isApprovalOverride',       'false');
    fd.append('IsAttachmentUploadComplete','true');
    fd.append('IsFinalSignedCopy',        'false');
    fd.append('Comment',                  '');

    // ⚠️  Must use cpaimt_api (old prod), NOT cpaiml_api
    const res = await fetch(
      `${env.LEAH_BASE_URL}/cpaimt_api/api/${env.LEAH_TENANT}/v1/contractfile/upload`,
      {
        method: 'POST',
        headers: {
          Authorization:  `Bearer ${token}`,
          tenant:         env.LEAH_TENANT,
          'x-tenant-name': env.LEAH_TENANT,
        },
        body: fd,
      }
    );

    const text = await res.text();
    if (!res.ok) return err(`Upload failed: ${res.status} — ${text}`, res.status);

    let parsed: any;
    try { parsed = JSON.parse(text); } catch { parsed = { raw: text }; }
    const inner = Array.isArray(parsed?.data) ? parsed.data[0] : parsed?.data ?? parsed;
    const uploadedFileId = Number(
      inner?.contractFileId ??
      inner?.contractVersionId ??
      inner?.versionId ??
      inner?.fileId ??
      inner?.id ??
      0
    );
    return json({ ...parsed, uploadedFileId: uploadedFileId || undefined });

  } catch (e: any) {
    return err(e.message);
  }
};
