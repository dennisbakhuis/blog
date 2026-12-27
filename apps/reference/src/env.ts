import { defineEnvVars } from '@sveltejs/kit/env';

/* The variables the app reads, when the server starts. All are optional. */
export const variables = defineEnvVars({
  PUBLIC_SITE_URL: { public: true, schema: (value: string | undefined) => value },
});
