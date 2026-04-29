import { Env, err, getToken, options } from '../../_shared/leahClient';

export const onRequestOptions = () => options();

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const templateId = Number(url.searchParams.get('contractTemplateId') ?? url.searchParams.get('templateId'));
  const applicationTypeId = Number(url.searchParams.get('applicationTypeId') ?? env.LEAH_APP_TYPE_ID ?? 1731);

  if (!Number.isFinite(templateId) || templateId <= 0) return err('contractTemplateId is required', 400);
  if (!Number.isFinite(applicationTypeId) || applicationTypeId <= 0) return err('applicationTypeId is required', 400);

  try {
    const token = await getToken(env);
    const previewUrl = `${env.LEAH_NEW_CLOUD_URL}/api/${env.LEAH_TENANT}/application-type/${applicationTypeId}/download-contract-template?contractTemplateId=${templateId}`;
    const upstream = await fetch(previewUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json, text/plain, */*',
        tenant: env.LEAH_TENANT,
        'x-tenant-name': env.LEAH_TENANT,
      },
    });

    if (!upstream.ok) {
      return err(`Template preview failed: ${upstream.status} - ${(await upstream.text()).slice(0, 300)}`, upstream.status);
    }

    const headers = new Headers();
    headers.set('Access-Control-Allow-Origin', '*');
    headers.set('Content-Type', upstream.headers.get('Content-Type') ?? 'application/octet-stream');
    const disposition = upstream.headers.get('Content-Disposition');
    if (disposition) headers.set('Content-Disposition', disposition);
    headers.set('Cache-Control', 'private, max-age=300');

    return new Response(upstream.body, { status: 200, headers });
  } catch (e: any) {
    return err(e?.message ?? 'Template preview failed', 500);
  }
};
