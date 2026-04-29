import { leahGet, json, err, options } from '../../_shared/leahClient';
export const onRequestOptions = () => options();
/**
 * GET /api/master/client-address?clientId=X
 *
 * Replicates exactly what the Leah Bulk Test Creator does (line 1365-1395):
 *   → calls GET /api/{tenant}/client/{id}  (full client detail)
 *   → extracts addresses[0].addressDetailId
 *
 * The SEARCH endpoint returns addresses as plain strings.
 * The DETAIL endpoint returns addresses as objects: { addressDetailId, ... }
 */
export const onRequestGet = async ({ request, env }) => {
    try {
        const url = new URL(request.url);
        const clientId = url.searchParams.get('clientId');
        if (!clientId)
            return err('clientId required', 400);
        // Full client detail — same call the toolkit uses
        const data = await leahGet(env, 'new', `/api/${env.LEAH_TENANT}/client/${clientId}`);
        // Toolkit's pickId helper: arr[0][idProp] if > 0, else null
        function pickId(arr, idProp) {
            if (!Array.isArray(arr) || arr.length === 0)
                return null;
            const val = arr[0]?.[idProp];
            return val != null && Number(val) > 0 ? Number(val) : null;
        }
        const d = data?.data ?? data;
        return json({
            addressDetailId: pickId(d.addresses ?? [], 'addressDetailId'),
            contactNumberDetailId: pickId(d.contactNumbers ?? [], 'contactNumberDetailId'),
            emailDetailId: pickId(d.emails ?? [], 'emailDetailId'),
            contactNameDetailId: pickId(d.contactNames ?? [], 'contactNameDetailId'),
        });
    }
    catch (e) {
        return json({ addressDetailId: null, _error: e.message });
    }
};
