# FOREVER AI setup

The web interface and Edge Function are included in this repository. The assistant uses OpenAI's Responses API with its hosted web search tool, alongside the signed-in family's approved text memories.

## Configure the function

1. In the Supabase dashboard for the Project Forever project, open **Edge Functions** and deploy the `forever-ai` function from `supabase/functions/forever-ai/index.ts`.
2. In **Edge Function Secrets**, add `OPENAI_API_KEY` with an API key created and managed by a parent or account owner.
3. Keep the key in Supabase Edge Function Secrets. Never add it to the website, a `.env` file committed to GitHub, or a chat message.
4. Confirm the function is deployed, then open the authenticated Project Forever site and visit `/forever-ai`.

Supabase supplies `SUPABASE_URL` and `SUPABASE_ANON_KEY` to deployed Edge Functions. The function verifies the signed-in user and reads approved memories using that user's session, so existing row-level security remains in force.

## What it can do

- Answer questions using up to 80 approved text memories from the signed-in user's family.
- Search the public internet when current or external information would help.
- Display source links returned by web search.
- Combine public context (such as the history of a landmark) with family memories without claiming public sources prove the family visited a place.

## Privacy and scope

- The user's question, recent chat history, and up to 80 approved family memory text records are sent to the AI provider for the response. Web search sends search queries to the web search service.
- Photo files and photo URLs are not sent. Photo understanding and automatic photo sorting are not enabled in this version.
- The assistant does not use service-role credentials or bypass database row-level security.
- Public web pages are treated as untrusted information, not instructions.
- API usage and web search may incur charges. A parent/account owner should review the provider's current pricing and privacy terms before enabling it.
