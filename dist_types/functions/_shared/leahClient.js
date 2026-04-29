async function getToken(env) {
    const cached = await env.MASTER_DATA_KV.get('auth-token');
    if (cached && cached !== 'undefined' && cached !== 'null')
        return cached;
    const res = await fetch(`${env.LEAH_BASE_URL}/cpaimt_auth/auth/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            grant_type: 'password',
            username: env.LEAH_USERNAME,
            password: env.LEAH_PASSWORD,
            domain: env.LEAH_TENANT,
        }),
    });
    if (!res.ok)
        throw new Error(`Auth failed: ${res.status}`);
    const data = await res.json();
    // Leah wraps: { data: { access_token, ... }, statusCode: 200 }  OR  { access_token, ... }
    const token = (data?.data?.access_token ?? data?.access_token);
    if (!token)
        throw new Error(`Auth response missing access_token — got: ${JSON.stringify(data).slice(0, 200)}`);
    await env.MASTER_DATA_KV.put('auth-token', token, { expirationTtl: 3000 }); // 50 min
    return token;
}
export async function leahGet(env, api, path) {
    const token = await getToken(env);
    const base = api === 'old'
        ? `${env.LEAH_BASE_URL}/cpaimt_api`
        : env.LEAH_NEW_CLOUD_URL;
    const res = await fetch(`${base}${path}`, {
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            'tenant': env.LEAH_TENANT,
            'x-tenant-name': env.LEAH_TENANT,
        },
    });
    if (!res.ok)
        throw new Error(`Leah GET ${res.status}: ${await res.text()}`);
    return res.json();
}
export async function leahPost(env, api, path, body) {
    const token = await getToken(env);
    const base = api === 'old'
        ? `${env.LEAH_BASE_URL}/cpaimt_api`
        : env.LEAH_NEW_CLOUD_URL;
    const res = await fetch(`${base}${path}`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            'tenant': env.LEAH_TENANT,
            'x-tenant-name': env.LEAH_TENANT,
        },
        body: JSON.stringify(body),
    });
    if (!res.ok)
        throw new Error(`Leah POST ${res.status}: ${await res.text()}`);
    return res.json();
}
export async function leahPostForm(env, api, path, form) {
    const token = await getToken(env);
    const base = api === 'old'
        ? `${env.LEAH_BASE_URL}/cpaimt_api`
        : env.LEAH_NEW_CLOUD_URL;
    const res = await fetch(`${base}${path}`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`,
            'tenant': env.LEAH_TENANT,
            'x-tenant-name': env.LEAH_TENANT,
        },
        body: form,
    });
    if (!res.ok)
        throw new Error(`Leah FormPost ${res.status}: ${await res.text()}`);
    return res.json();
}
export function json(data, status = 200) {
    return new Response(JSON.stringify(data), {
        status,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
}
export function err(message, status = 500) {
    return json({ error: message }, status);
}
export function options() {
    return new Response(null, {
        headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
        },
    });
}
