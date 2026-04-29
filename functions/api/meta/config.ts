import { Env, json, options } from '../../_shared/leahClient';

export const onRequestOptions = () => options();

// GET /api/meta/config — returns non-secret config values the frontend needs
export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  return json({
    userId:   Number(env.LEAH_USER_ID   ?? 9099),
    deptId:   Number(env.LEAH_DEPT_ID   ?? 7),
    username: env.LEAH_REQUESTOR_USERNAME ?? env.LEAH_USERNAME ?? '',
    appTypeId: Number(env.LEAH_APP_TYPE_ID ?? 1731),
    tenant:   env.LEAH_TENANT ?? '',
  });
};
