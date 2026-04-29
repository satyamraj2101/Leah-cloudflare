import { json, err, options } from '../../_shared/leahClient';
export const onRequestOptions = () => options();
/**
 * POST /api/nda/esign
 *
 * Receives multipart/form-data from the BROWSER (native FormData — no bracket encoding issues)
 * and forwards the raw bytes directly to Leah.
 * Buffering as ArrayBuffer lets us (a) log for debug, and (b) preserve exact byte sequence.
 */
export const onRequestPost = async ({ request, env }) => {
    try {
        // Auth
        const cached = await env.MASTER_DATA_KV.get('auth-token');
        let token = (cached && cached !== 'undefined' && cached !== 'null') ? cached : null;
        if (!token) {
            const r = await fetch(`${env.LEAH_BASE_URL}/cpaimt_auth/auth/token`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    grant_type: 'password',
                    username: env.LEAH_USERNAME,
                    password: env.LEAH_PASSWORD,
                    domain: env.LEAH_TENANT,
                }),
            });
            const d = await r.json();
            token = (d?.data?.access_token ?? d?.access_token);
            if (!token)
                throw new Error('Auth missing access_token');
            await env.MASTER_DATA_KV.put('auth-token', token, { expirationTtl: 3000 });
        }
        const contentType = request.headers.get('Content-Type') ?? '';
        // Buffer the body — lets us log it AND send it without stream-consumption issues
        const bodyBytes = await request.arrayBuffer();
        // Extract RequestId for debug logging (scan raw bytes as text)
        let logKey = null;
        try {
            const rawText = new TextDecoder().decode(bodyBytes.slice(0, 2000));
            const m = rawText.match(/name="RequestId"\r?\n\r?\n(\d+)/);
            if (m)
                logKey = `dbg-${m[1]}-esign-req`;
        }
        catch { /* */ }
        // Log what we're about to send (first 2,000 chars of raw body)
        if (logKey) {
            try {
                const preview = new TextDecoder().decode(bodyBytes.slice(0, 2000));
                const containsEmailTemplate = /EmailTemplateId/.test(preview);
                await env.MASTER_DATA_KV.put(logKey, JSON.stringify({ ts: new Date().toISOString(), contentType, preview, length: bodyBytes.byteLength, containsEmailTemplate }), { expirationTtl: 7200 });
            }
            catch { /* */ }
        }
        // Forward raw bytes to Leah
        const res = await fetch(`${env.LEAH_BASE_URL}/cpaimt_api/api/${env.LEAH_TENANT}/v1/contracteSign`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${token}`,
                tenant: env.LEAH_TENANT,
                'x-tenant-name': env.LEAH_TENANT,
                'Content-Type': contentType,
            },
            body: bodyBytes,
        });
        const text = await res.text();
        // Log Leah's response
        if (logKey) {
            try {
                const resKey = logKey.replace('-req', '-res');
                await env.MASTER_DATA_KV.put(resKey, JSON.stringify({ ts: new Date().toISOString(), status: res.status, body: text.slice(0, 1000) }), { expirationTtl: 7200 });
            }
            catch { /* */ }
        }
        if (!res.ok)
            return err(`eSign failed: ${res.status} — ${text}`, res.status);
        let parsed;
        try {
            parsed = JSON.parse(text);
        }
        catch {
            parsed = { raw: text };
        }
        return json(parsed);
    }
    catch (e) {
        return err(e.message);
    }
};
