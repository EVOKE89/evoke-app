/* Public configuration only. NEVER paste a secret or service_role key here. */
window.EVOKE_CLOUD_CONFIG = Object.freeze({
  enabled: false,
  allowSignup: false, // Keep false for an invitation-only pilot; enforce in Supabase too.
  url: '', // https://YOUR_PROJECT_REF.supabase.co
  publishableKey: '' // sb_publishable_... (or legacy anon key, never service_role)
});
