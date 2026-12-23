/**
 * Public address of this site, for links in emails. Render fills in
 * RENDER_EXTERNAL_URL by itself. SITE_URL is for a domain of one's own. Without
 * either, Supabase uses its own Site URL setting.
 */
const siteUrl = process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL;

/** Never built from the request, because a visitor can make that up. */
export const absoluteUrl = (path: string) =>
  siteUrl ? new URL(path, siteUrl).href : undefined;
