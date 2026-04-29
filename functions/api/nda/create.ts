import { Env, leahPost, json, err, options } from '../../_shared/leahClient';

export const onRequestOptions = () => options();

export const onRequestPost: PagesFunction<Env> = async ({ request, env, waitUntil }) => {
  try {
    const body = await request.json() as any;
    const data = await leahPost(env, 'new',
      `/api/${env.LEAH_TENANT}/contract-request`, body
    );
    // Refresh cached templates in background after submission
    waitUntil(env.MASTER_DATA_KV.delete('templates-1731'));
    return json(data);
  } catch (e: any) {
    return err(e.message);
  }
};
