import { leahGet, json, err, options } from '../../_shared/leahClient';
export const onRequestOptions = () => options();
export const onRequestGet = async ({ env }) => {
    try {
        const key = 'intake-fields-1731';
        const cached = await env.MASTER_DATA_KV.get(key, 'json');
        if (cached)
            return json(cached);
        const data = await leahGet(env, 'new', `/api/${env.LEAH_TENANT}/application-type/intake-form-field-groups` +
            `?ApplicationTypeId=1731&SkipFieldOptions=false`);
        await env.MASTER_DATA_KV.put(key, JSON.stringify(data), { expirationTtl: 3600 });
        return json(data);
    }
    catch (e) {
        return err(e.message);
    }
};
