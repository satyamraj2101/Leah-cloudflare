import { json, err, options } from '../../_shared/leahClient';
export const onRequestOptions = () => options();
/**
 * GET /api/master/users?search=&page=1&perPage=100
 * Fetches active Leah users via GET /api/{tenant}/v1/user (OLD PROD)
 * Returns: [{ userId, fullName, email, departmentId, departmentName }]
 */
export const onRequestGet = async ({ request, env }) => {
    try {
        const url = new URL(request.url);
        const search = url.searchParams.get('search') ?? '';
        const page = url.searchParams.get('page') ?? '1';
        const perPage = url.searchParams.get('perPage') ?? '200';
        // Get token
        let token = await env.MASTER_DATA_KV.get('auth-token');
        if (!token || token === 'undefined' || token === 'null') {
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
            // Leah wraps: { data: { access_token } } OR { access_token }
            token = (d?.data?.access_token ?? d?.access_token);
            if (!token)
                throw new Error(`Auth response missing access_token — got: ${JSON.stringify(d).slice(0, 200)}`);
            await env.MASTER_DATA_KV.put('auth-token', token, { expirationTtl: 3000 });
        }
        const tenant = env.LEAH_TENANT;
        const username = env.LEAH_REQUESTOR_USERNAME ?? env.LEAH_USERNAME;
        const params = new URLSearchParams({
            'filter.requestorUsername': username,
            'filter.pageNo': page,
            'filter.perPage': perPage,
        });
        if (search)
            params.set('filter.search', search);
        const res = await fetch(`${env.LEAH_BASE_URL}/cpaimt_api/api/${tenant}/v1/user?${params}`, { headers: { Authorization: `Bearer ${token}`, tenant, 'x-tenant-name': tenant } });
        if (!res.ok)
            return err(`Users fetch ${res.status}: ${await res.text()}`);
        const raw = await res.json();
        // Handle: array | { data: [] } | { data: { data: [], totalRecords } }
        let items;
        if (Array.isArray(raw)) {
            items = raw;
        }
        else {
            const inner = raw?.data ?? raw;
            items = Array.isArray(inner) ? inner : (Array.isArray(inner?.data) ? inner.data : []);
        }
        const users = items
            .filter(u => u.isActive !== false)
            .map(u => ({
            userId: Number(u.userId ?? u.id ?? 0),
            fullName: u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.userName,
            email: String(u.userName ?? u.email ?? ''),
            departmentId: Number(u.departmentId ?? 0),
            departmentName: String(u.departmentName ?? ''),
        }))
            .filter(u => u.userId > 0);
        return json({ users, total: items.length });
    }
    catch (e) {
        return err(e.message);
    }
};
