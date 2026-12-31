# FOREVER AI setup

The web interface and Edge Function are included in this repository. The assistant is not active until the Edge Function is deployed and an API key is configured.

## Configure the function

1. In the Supabase dashboard for the Project Forever project, open **Edge Functions** and deploy the `forever-ai` function from `supabase/functions/forever-ai/index.ts`.
2. In **Edge Function Secrets**, add `OPENAI_API_KEY` with an API key created and managed by a parent or account owner.
3. Keep the key in Supabase Edge Function Secrets. Never add it to the website, a `.env` file committed to GitHub, or a chat message.
4. Confirm the function is deployed, then open the authenticated Project Forever site and visit `/forever-ai`.

Supabase supplies `SUPABASE_URL` and `SUPABASE_ANON_KEY` to deployed Edge Functions. The function verifies the signed-in user and reads approved memories using that user's session, so existing row-level security remains in force.

## Privacy and current scope

- The assistant sends the user's question and up to 80 approved memory text records from that user's family to the AI provider.
- It does not send photo files or photo URLs. Photo understanding and automatic photo sorting are not enabled in this first version.
- It does not use service-role credentials or bypass database row-level security.
- API usage may incur charges. A parent/account owner should review the provider's current pricing and privacy terms before enabling it.
