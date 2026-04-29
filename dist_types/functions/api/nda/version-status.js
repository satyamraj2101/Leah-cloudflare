import { json, err, options } from '../../_shared/leahClient';
export const onRequestOptions = () => options();
export const onRequestGet = async ({ request, env }) => {
    try {
        const requestId = new URL(request.url).searchParams.get('requestId');
        if (!requestId)
            return err('requestId required', 400);
        const raw = await env.MASTER_DATA_KV.get(`vs-${requestId}`, 'json');
        return json(raw ?? { status: 'pending' });
    }
    catch (e) {
        return err(e.message);
    }
};
