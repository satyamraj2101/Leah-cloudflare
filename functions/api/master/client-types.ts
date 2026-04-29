import { Env, json, err, options } from '../../_shared/leahClient';

export const onRequestOptions = () => options();

/**
 * GET /api/master/client-types
 * Returns the list of client types from Leah (e.g. "Prospect", "Customer", etc.)
 */
export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  try {
    const cached = await env.MASTER_DATA_KV.get('auth-token');
    let token = (cached && cached !== 'undefined' && cached !== 'null') ? cached : null;
    if (!token) {
      const r = await fetch(`${env.LEAH_BASE_URL}/cpaimt_auth/auth/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ grant_type: 'password', username: env.LEAH_USERNAME, password: env.LEAH_PASSWORD, domain: env.LEAH_TENANT }),
      });
      const d: any = await r.json();
      token = (d?.data?.access_token ?? d?.access_token) as string;
      if (!token) throw new Error('Auth missing access_token');
      await env.MASTER_DATA_KV.put('auth-token', token, { expirationTtl: 3000 });
    }

    const res = await fetch(
      `${env.LEAH_NEW_CLOUD_URL}/api/${env.LEAH_TENANT}/client-type?IsActive=true&PageSize=200`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          tenant: env.LEAH_TENANT,
          'x-tenant-name': env.LEAH_TENANT,
        },
      }
    );

    const text = await res.text();
    if (!res.ok) return err(`client-type fetch failed: ${res.status}`, res.status);

    let data: any;
    try { data = JSON.parse(text); } catch { return json({ data: [] }); }

    const raw = data?.data ?? data;
    const items: any[] = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];

    return json({
      data: items.map((t: any) => ({
        clientTypeId:   t.clientTypeId ?? t.id,
        clientTypeName: t.clientTypeName ?? t.name ?? '',
      })),
    });
  } catch (e: any) {
    return err(e.message);
  }
};
