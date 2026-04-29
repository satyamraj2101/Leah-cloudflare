import { json, err, options } from '../../_shared/leahClient';
export const onRequestOptions = () => options();
/**
 * POST /api/master/client-create
 * Creates a new counterparty (Client) in Leah via POST /api/{tenant}/Client
 */
export const onRequestPost = async ({ request, env }) => {
    try {
        const body = await request.json();
        // Auth
        const cached = await env.MASTER_DATA_KV.get('auth-token');
        let token = (cached && cached !== 'undefined' && cached !== 'null') ? cached : null;
        if (!token) {
            const r = await fetch(`${env.LEAH_BASE_URL}/cpaimt_auth/auth/token`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ grant_type: 'password', username: env.LEAH_USERNAME, password: env.LEAH_PASSWORD, domain: env.LEAH_TENANT }),
            });
            const d = await r.json();
            token = (d?.data?.access_token ?? d?.access_token);
            if (!token)
                throw new Error('Auth missing access_token');
            await env.MASTER_DATA_KV.put('auth-token', token, { expirationTtl: 3000 });
        }
        const hdr = {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            tenant: env.LEAH_TENANT,
            'x-tenant-name': env.LEAH_TENANT,
        };
        // Build address string for contactNames (Leah requires it even if empty)
        const addrStr = [body.street1, body.city, body.state, body.zipCode, body.country]
            .filter(Boolean).join(', ');
        // Only include addresses array when countryId is provided (Leah validation requires it)
        const hasAddress = !!(body.street1 || body.city) && !!body.countryId;
        // Build the Leah AddUpdateClientRequest
        const payload = {
            clientName: body.clientName,
            isActive: true,
            addresses: hasAddress
                ? [{
                        street1: body.street1 || '',
                        street2: '',
                        cityName: body.city || '',
                        stateName: body.state || '',
                        pinCode: body.zipCode || '',
                        countryId: Number(body.countryId),
                        isArchived: false,
                    }]
                : [],
            emails: body.email ? [{ emailId: body.email }] : [],
            contactNumbers: body.contactNumber ? [{ contactNumber: body.contactNumber }] : [],
            // Leah requires address, contact, email fields on contactNames even if empty
            contactNames: body.contactName
                ? [{ contactName: body.contactName, isPrimary: true,
                        address: addrStr || '', contact: body.contactNumber || '', email: body.email || '' }]
                : [],
            customFields: [],
            parentPartyIds: [], subsidiaryPartyIds: [],
        };
        if (body.clientTypeId)
            payload.clientTypeId = Number(body.clientTypeId);
        const res = await fetch(`${env.LEAH_NEW_CLOUD_URL}/api/${env.LEAH_TENANT}/Client`, {
            method: 'POST',
            headers: hdr,
            body: JSON.stringify(payload),
        });
        const text = await res.text();
        if (!res.ok)
            return err(`Create client failed: ${res.status} — ${text}`, res.status);
        let data;
        try {
            data = JSON.parse(text);
        }
        catch {
            data = null;
        }
        // Leah may return: plain number, {data: number}, {data: {clientId}}, {clientId}, {id}
        const rawClientId = typeof data === 'number' ? data
            : typeof data?.data === 'number' ? data.data
                : (data?.data?.clientId ?? data?.data?.id ?? data?.clientId ?? data?.id ?? null);
        // If we got an ID, return the normalised client object immediately
        if (rawClientId) {
            const raw = (typeof data?.data === 'object' && data.data !== null) ? data.data : (data ?? {});
            return json({
                clientId: Number(rawClientId),
                name: raw?.clientName ?? body.clientName,
                fullAddress: [body.street1, body.city, body.state, body.country].filter(Boolean).join(', '),
                city: body.city || '',
                country: body.country || '',
                ...raw,
            });
        }
        // Fallback: search by name to retrieve the newly created client's ID
        try {
            const cached2 = await env.MASTER_DATA_KV.get('auth-token');
            const tok2 = (cached2 && cached2 !== 'undefined' && cached2 !== 'null') ? cached2 : token;
            const srRes = await fetch(`${env.LEAH_NEW_CLOUD_URL}/api/${env.LEAH_TENANT}/client?ClientName=${encodeURIComponent(body.clientName)}&PageSize=5`, { headers: { Authorization: `Bearer ${tok2}`, tenant: env.LEAH_TENANT, 'x-tenant-name': env.LEAH_TENANT } });
            if (srRes.ok) {
                const sr = await srRes.json();
                const srInner = sr?.data ?? sr;
                const srList = Array.isArray(srInner) ? srInner : Array.isArray(srInner?.data) ? srInner.data : [];
                const match = srList.find((c) => (c.clientName ?? c.name ?? '').toLowerCase() === body.clientName.toLowerCase()) ?? srList[0];
                if (match) {
                    return json({
                        clientId: Number(match.clientId ?? match.id),
                        name: match.clientName ?? match.name ?? body.clientName,
                        fullAddress: [body.street1, body.city, body.state, body.country].filter(Boolean).join(', '),
                        city: body.city || '',
                        country: body.country || '',
                        ...match,
                    });
                }
            }
        }
        catch { /* ignore fallback errors */ }
        // Last resort — return the raw response so the frontend can display it
        return err(`Client created but no ID returned — raw: ${text.slice(0, 300)}`, 200);
    }
    catch (e) {
        return err(e.message);
    }
};
