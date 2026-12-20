# Ask helper (Cloudflare Worker for Groq)

Typed questions in the **Ask** tab can be explained by Groq. The Groq key must never be in the website code
(anyone could copy it), so this small Worker keeps it secret and forwards questions. It is free on Cloudflare's
free plan (100,000 requests a day).

The AI only receives the facts the app has already calculated and is told not to add anything else. The
calculated answer is always shown with it, and the site falls back to it if the Worker is not set up or is down.

## Setup (about 5 minutes, no coding)

1. Sign in at <https://dash.cloudflare.com> (create a free account if needed).
2. Go to **Workers & Pages → Create → Create Worker**. Name it `jyotishi-ask` and click **Deploy**.
3. Click **Edit code**, delete everything in the editor, paste the whole of [`groq-proxy.js`](groq-proxy.js), and click **Deploy**.
4. Go to the Worker's **Settings → Variables and Secrets → Add**:
   - Type **Secret**, name `GROQ_API_KEY`, value: your Groq key (from <https://console.groq.com/keys>). Save.
5. Copy the Worker's URL (it looks like `https://jyotishi-ask.<your-name>.workers.dev`).
6. Put that URL in [`js/config.js`](../js/config.js) as `ASK_ENDPOINT`, or send it to whoever manages the repo.

Optional variables: `MODEL` (default `openai/gpt-oss-120b`) and `ALLOWED_ORIGIN` (default `https://abhi1628.github.io`).
