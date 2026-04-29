import { leahGet, json, err, options } from '../../../_shared/leahClient';
export const onRequestOptions = () => options();
// GET /api/master/legal-party/:id  → full legal party detail for auto-populate
export const onRequestGet = async ({ params, env }) => {
    try {
        const id = params.id;
        const data = await leahGet(env, 'new', `/api/${env.LEAH_TENANT}/legal-party/${id}`);
        const detail = data?.data ?? data;
        return json({
            data: {
                ...detail,
                legalPartyId: detail.legalPartyId ?? detail.id,
                countryName: detail.countryName ?? detail.country ?? '',
            }
        });
    }
    catch (e) {
        return err(e.message);
    }
};
