import { json, err, options } from '../../_shared/leahClient';
export const onRequestOptions = () => options();
/**
 * GET /api/nda/version-history?requestId=X
 * Polls GET /api/{tenant}/v1/snapshot/versions on OLD PROD
 * Returns list of versions so background task can extract versionId
 */
export const onRequestGet = async ({ request, env }) => {
    try {
        const url = new URL(request.url);
        const requestId = url.searchParams.get('requestId');
        if (!requestId)
            return err('requestId required', 400);
        const base = `${env.LEAH_BASE_URL}/cpaimt_api`;
        const tenant = env.LEAH_TENANT;
        const username = env.LEAH_REQUESTOR_USERNAME ?? env.LEAH_USERNAME;
        // Re-use cached token or fetch new
        let token = await env.MASTER_DATA_KV.get('auth-token');
        if (!token) {
            const r = await fetch(`${env.LEAH_BASE_URL}/cpaimt_auth/auth/token`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ grant_type: 'password', username: env.LEAH_USERNAME, password: env.LEAH_PASSWORD, domain: tenant }),
            });
            if (!r.ok)
                return json({ versions: [], error: `Auth ${r.status}` });
            const d = await r.json();
            token = (d?.data?.access_token ?? d?.access_token);
            if (!token)
                return json({ versions: [], error: 'Auth response missing access_token' });
            await env.MASTER_DATA_KV.put('auth-token', token, { expirationTtl: 3000 });
        }
        const res = await fetch(`${base}/api/${tenant}/v1/snapshot/versions?requestId=${requestId}&requestorUsername=${encodeURIComponent(username)}`, { headers: { Authorization: `Bearer ${token}`, tenant, 'x-tenant-name': tenant } });
        if (!res.ok)
            return json({ versions: [], error: `Snapshot ${res.status}` });
        const data = await res.json();
        const raw = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []);
        const versions = raw.map((v) => ({
            versionId: Number(v.versionId ?? v.id ?? 0),
            fileName: v.fileName ?? v.name ?? null,
            versionNumber: v.versionNumber ?? null,
        })).filter(v => v.versionId > 0);
        return json({ versions });
    }
    catch (e) {
        return json({ versions: [], error: e.message });
    }
};
