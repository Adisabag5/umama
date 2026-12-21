// What the browser needs to reach Supabase as the signed-in admin (dish
// photo uploads). Both values are public by design: the publishable key is
// limited by the access rules in supabase/migrations.
export type PublicSupabaseConfig = {
  url: string;
  publishableKey: string;
};
