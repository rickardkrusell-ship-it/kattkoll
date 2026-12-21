const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const site = new URL(
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (production ? "https://" + production : "https://kattkoll.vercel.app"),
);

export const operator = process.env.KATTKOLL_OPERATOR?.trim();
export const contact = process.env.KATTKOLL_CONTACT_EMAIL?.trim();
export const information = {
  kontakt: "Kontakt och annonsering",
  integritet: "Integritetspolicy",
  villkor: "Användarvillkor",
};
export const infoSlugs = Object.keys(information) as Array<
  keyof typeof information
>;
