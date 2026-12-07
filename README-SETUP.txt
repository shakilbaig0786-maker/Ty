MIRZA CLOTHS — SUPABASE VERSION

This ZIP adapts the supplied Mirza Cloths website from Firebase to Supabase.
It preserves the existing storefront, styling, email/password login and customer-policy gate. Phone OTP has been removed.

IMPORTANT: The ZIP cannot be fully connected until you add your own Supabase Project URL and anon/public key to supabase-config.js.
Do NOT put a Supabase service_role key in browser code.

SETUP
1. Create a Supabase project at https://supabase.com/dashboard (choose the free plan; do not add billing details).
2. In Project Settings > API, copy the Project URL and anon/public key into supabase-config.js.
3. In Supabase Dashboard > SQL Editor, run the contents of supabase-setup.sql (included in this ZIP). This creates the customer policy table and row-level security policies.
4. In Authentication > URL Configuration, add your deployed website URL to Site URL / Redirect URLs as appropriate.
5. In Authentication > Providers, enable Email. Configure email confirmation settings to suit your launch.
7. Host the complete folder over HTTPS. Keep index.html, style.css, script.js and supabase-config.js together.

EMAIL-ONLY LOGIN
The website uses email/password signup and login. Phone OTP UI and code are removed.

DATABASE
The policy table is customer_policy_acceptances. RLS ensures each signed-in customer can read/write only their own row.

Before commercial launch, test signup, email confirmation, login, logout, phone OTP (if configured), policy persistence and recovery on your real domain.
