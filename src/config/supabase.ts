// Public browser configuration. Keep overrides paired to avoid mixing projects.
const customUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const customKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
export const [url, key] =
  customUrl || customKey
    ? [customUrl, customKey]
    : [
        "https://iarnhdgavupisuvoezsx.supabase.co",
        "sb_publishable_KZSSy9lTc3-DSYBjTGynMg_AjO0JVTi",
      ];
