import { Env, leahGet, json, err, options } from '../../_shared/leahClient';

export const onRequestOptions = () => options();

function normalizeCountries(raw: any): { countryId: number; countryName: string }[] {
  const inner = raw?.data ?? raw;
  const list: any[] = Array.isArray(inner) ? inner
    : Array.isArray(inner?.data) ? inner.data
    : [];
  return list
    .map((c: any) => ({
      countryId:   Number(c.countryId ?? c.id ?? 0),
      countryName: String(c.countryName ?? c.name ?? ''),
    }))
    .filter(c => c.countryId > 0 && c.countryName);
}

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  try {
    const CACHE_KEY = 'countries-v2';
    const cached = await env.MASTER_DATA_KV.get(CACHE_KEY, 'json') as any;
    if (cached && Array.isArray(cached.data) && cached.data.length > 0) return json(cached);

    const raw = await leahGet(env, 'new', `/api/${env.LEAH_TENANT}/Master/country?PageSize=300`);
    const normalized = { data: normalizeCountries(raw) };
    if (normalized.data.length > 0)
      await env.MASTER_DATA_KV.put(CACHE_KEY, JSON.stringify(normalized), { expirationTtl: 86400 });
    return json(normalized);
  } catch (e: any) {
    return err(e.message);
  }
};
