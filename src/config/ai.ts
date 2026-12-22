// Public settings only. Keep the enforced limit in supabase/quota.sql in sync.
export const dailyLimit = 3;
export const quotaTimeZone = "Europe/Stockholm";
export const primaryModel = "gemini-2.5-flash";
export const fallbackModels = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
];
