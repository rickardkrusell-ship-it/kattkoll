const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const site = new URL(
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (production ? "https://" + production : "https://kattkoll.app"),
);
