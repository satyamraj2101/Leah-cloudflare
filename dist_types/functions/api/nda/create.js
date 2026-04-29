import { leahPost, json, err, options } from '../../_shared/leahClient';
export const onRequestOptions = () => options();
export const onRequestPost = async ({ request, env, waitUntil }) => {
    try {
        const body = await request.json();
        const data = await leahPost(env, 'new', `/api/${env.LEAH_TENANT}/contract-request`, body);
        // Refresh cached templates in background after submission
        waitUntil(env.MASTER_DATA_KV.delete('templates-1731'));
        return json(data);
    }
    catch (e) {
        return err(e.message);
    }
};
