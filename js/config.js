// Site settings.
// ASK_ENDPOINT: the URL of your Cloudflare Worker that forwards typed questions to Groq
// (see worker/README.md). Leave empty to answer typed questions with the built-in rules only.
// The Groq API key is NEVER put here: it lives only inside the Worker as a secret.
export const ASK_ENDPOINT = 'https://jyotishi-ask.abhishek-ec.workers.dev/';
