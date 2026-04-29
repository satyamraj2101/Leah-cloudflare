import { leahGet, leahPost, json, err, options } from '../../_shared/leahClient';
export const onRequestOptions = () => options();
function normalizeLegalParty(p) {
    return {
        ...p,
        legalPartyId: p.legalPartyId ?? p.id,
        countryName: p.countryName ?? p.country ?? '',
    };
}
// GET /api/master/legal-party?search=X
export const onRequestGet = async ({ request, env }) => {
    try {
        const url = new URL(request.url);
        const search = url.searchParams.get('search') ?? '';
        const data = await leahGet(env, 'new', `/api/${env.LEAH_TENANT}/legal-party?PageNo=1&PerPage=30&Search=${encodeURIComponent(search)}&IsActive=true`);
        const parties = Array.isArray(data?.data) ? data.data.map(normalizeLegalParty) : [];
        return json({ ...data, data: parties });
    }
    catch (e) {
        return err(e.message);
    }
};
// POST /api/master/legal-party — create new counterparty or legal entity
export const onRequestPost = async ({ request, env }) => {
    try {
        const body = await request.json();
        if (!body.name?.trim())
            return err('name is required', 400);
        const data = await leahPost(env, 'new', `/api/${env.LEAH_TENANT}/legal-party`, {
            ...body,
            isActive: true,
        });
        // Leah returns the new ID as data (number)
        return json({ legalPartyId: data, id: data, ...body });
    }
    catch (e) {
        return err(e.message);
    }
};
