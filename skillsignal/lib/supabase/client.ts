import { createBrowserClient } from "@supabase/ssr";

// Used by pages in the browser. The publishable key is safe here: database rules do the protecting.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
