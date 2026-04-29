import { leahGet, json, err, options } from '../../_shared/leahClient';
export const onRequestOptions = () => options();
/**
 * Leah returns addresses as an array of comma-delimited strings.
 * Format (from right): country, zip, state, city, ...street parts
 * e.g. "450 Market Street,San Francisco,California,94105,United States"
 *      "Bhubaneswar,,,,,India"
 */
function parseAddress(addrStr) {
    const parts = addrStr.split(',').map(p => p.trim());
    if (parts.length >= 2) {
        const country = parts[parts.length - 1] || '';
        const zip = parts.length >= 2 ? (parts[parts.length - 2] || '') : '';
        const state = parts.length >= 3 ? (parts[parts.length - 3] || '') : '';
        const city = parts.length >= 4 ? (parts[parts.length - 4] || '') : '';
        const street = parts.slice(0, Math.max(0, parts.length - 4)).filter(Boolean).join(', ');
        // If city is blank use the first non-empty segment as the display city
        const displayCity = city || parts.find(p => p.length > 0 && p !== country) || '';
        return { street, city: displayCity, state, zip, country };
    }
    return { street: addrStr, city: '', state: '', zip: '', country: '' };
}
function normalizeClient(c) {
    const rawAddr = (c.addresses ?? [])[0] ?? '';
    const addr = rawAddr ? parseAddress(rawAddr) : { street: '', city: '', state: '', zip: '', country: '' };
    return {
        ...c,
        clientId: c.clientId ?? c.id,
        name: c.clientName ?? c.name ?? c.legalName ?? '',
        // parsed address fields
        street: addr.street,
        city: addr.city,
        state: addr.state,
        zip: addr.zip,
        country: addr.country,
        // full address string for display
        fullAddress: rawAddr.replace(/,{2,}/g, ',').replace(/^,|,$/g, '') || '',
    };
}
// GET /api/master/client?search=X
// GET /api/master/client?id=X  → fetch single client detail
export const onRequestGet = async ({ request, env }) => {
    try {
        const url = new URL(request.url);
        const id = url.searchParams.get('id');
        const search = url.searchParams.get('search') ?? '';
        if (id) {
            // Fetch single client detail
            const data = await leahGet(env, 'new', `/api/${env.LEAH_TENANT}/client/${id}`);
            const detail = data?.data ?? data;
            return json({ data: normalizeClient(detail) });
        }
        // Search clients
        const data = await leahGet(env, 'new', `/api/${env.LEAH_TENANT}/client?PageNo=1&PerPage=30&Search=${encodeURIComponent(search)}&IsActive=true`);
        const clients = Array.isArray(data?.data)
            ? data.data.map(normalizeClient)
            : Array.isArray(data) ? data.map(normalizeClient) : [];
        return json({ ...data, data: clients });
    }
    catch (e) {
        return err(e.message);
    }
};
