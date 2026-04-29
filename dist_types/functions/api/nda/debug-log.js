import { json, err, options } from '../../_shared/leahClient';
export const onRequestOptions = () => options();
/**
 * GET /api/nda/debug-log?requestId=X
 * Returns all dbg-{requestId}-* KV keys so we can see the background job trace.
 */
export const onRequestGet = async ({ request, env }) => {
    try {
        const requestId = new URL(request.url).searchParams.get('requestId');
        if (!requestId)
            return err('requestId required', 400);
        const prefix = `dbg-${requestId}-`;
        const list = await env.MASTER_DATA_KV.list({ prefix });
        const entries = {};
        await Promise.all(list.keys.map(async ({ name }) => {
            const val = await env.MASTER_DATA_KV.get(name, 'json');
            entries[name.replace(prefix, '')] = val;
        }));
        // Also grab process-error key if it exists
        const errKey = await env.MASTER_DATA_KV.get(`process-error-${requestId}`, 'json');
        if (errKey)
            entries['process-error'] = errKey;
        return json({ requestId, steps: entries });
    }
    catch (e) {
        return err(e.message);
    }
};
