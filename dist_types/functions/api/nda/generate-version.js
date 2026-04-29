import { json, err, options } from '../../_shared/leahClient';
export const onRequestOptions = () => options();
/**
 * Replicates exactly what the Leah Bulk Test Creator does (lines 1910-1932):
 *
 *  Step 1 — GET  /api/{tenant}/v1/Questionnaire  (OLD PROD)
 *             → fetch questionnaire template JSON
 *
 *  Step 2 — POST /api/{tenant}/v1/Questionnaire  (OLD PROD)  ← multipart/form-data
 *             → submit to generate the contract version
 *
 * Both use the OLD PROD base URL: LEAH_BASE_URL/cpaimt_api
 */
export const onRequestPost = async ({ request, env }) => {
    try {
        const body = await request.json();
        const base = `${env.LEAH_BASE_URL}/cpaimt_api`;
        const tenant = env.LEAH_TENANT;
        // -- Auth token (re-use helper via shared client) --
        const tokenRes = await fetch(`${env.LEAH_BASE_URL}/cpaimt_auth/auth/token`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                grant_type: 'password',
                username: env.LEAH_USERNAME,
                password: env.LEAH_PASSWORD,
                domain: tenant,
            }),
        });
        if (!tokenRes.ok)
            throw new Error(`Auth failed: ${tokenRes.status}`);
        const tokenData = await tokenRes.json();
        // Leah wraps: { data: { access_token } } OR { access_token }
        const access_token = (tokenData?.data?.access_token ?? tokenData?.access_token);
        if (!access_token)
            throw new Error(`Auth response missing access_token — got: ${JSON.stringify(tokenData).slice(0, 200)}`);
        const authHeaders = {
            Authorization: `Bearer ${access_token}`,
            tenant,
            'x-tenant-name': tenant,
        };
        // Step 1: Fetch questionnaire template data
        const qUrl = `${base}/api/${tenant}/v1/Questionnaire?` + new URLSearchParams({
            ContractTemplateId: String(body.ContractTemplateId),
            ApplicationTypeId: String(body.ApplicationTypeId),
            RequestorUsername: body.RequestorUsername,
            RequestId: String(body.RequestId),
        });
        const qRes = await fetch(qUrl, { headers: authHeaders });
        const qData = qRes.ok ? await qRes.json() : null;
        // Step 2: Submit questionnaire via multipart form-data (exactly as toolkit does)
        const fd = new FormData();
        fd.append('ApplicationTypeId', String(body.ApplicationTypeId));
        fd.append('ContractTemplateId', String(body.ContractTemplateId));
        fd.append('RequestId', String(body.RequestId));
        fd.append('IsAI', 'false');
        fd.append('TemplateJson', JSON.stringify(qData));
        fd.append('RequestorUsername', body.RequestorUsername);
        const submitRes = await fetch(`${base}/api/${tenant}/v1/Questionnaire`, {
            method: 'POST',
            headers: authHeaders, // NO Content-Type — fetch sets it automatically for FormData
            body: fd,
        });
        if (!submitRes.ok) {
            const errText = await submitRes.text();
            throw new Error(`Questionnaire submit ${submitRes.status}: ${errText}`);
        }
        const result = await submitRes.json().catch(() => ({ ok: true }));
        return json({ ok: true, data: result });
    }
    catch (e) {
        return err(e.message);
    }
};
