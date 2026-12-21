// Cloudflare Worker: forwards typed "Ask" questions from the Jyotishi AI site to Groq.
// The Groq key lives only here, as the secret GROQ_API_KEY; the website never sees it.
// Settings (Worker > Settings > Variables and Secrets):
//   GROQ_API_KEY    (secret, required)  your Groq API key
//   ALLOWED_ORIGIN  (text, optional)    default https://abhi1628.github.io
//   MODEL           (text, optional)    default openai/gpt-oss-120b
//   FALLBACK_MODEL  (text, optional)    default openai/gpt-oss-20b, used when MODEL hits the free-plan limit

const SYSTEM = `You are a careful Vedic astrology (Jyotish) explainer inside the Jyotishi AI app.
You receive a user's question and FACTS that the app has already calculated from their birth chart with classical rules
(Parashari houses, Vimshottari dasha, Jupiter-Saturn double transit, Shadbala, Ashtakavarga).
Rules you must follow:
1. Use ONLY the FACTS. Never invent a planet position, yoga, dosha, dasha, date, gemstone or percentage that is not in the FACTS.
2. For "when" questions, give only date windows that appear in the FACTS (bestWindows first, then dashaWindows). Present them as periods of higher likelihood, never as a guaranteed date.
3. Always say WHY, naming the chart factors from the FACTS (house, lord, planet, dasha) in plain words a common person understands.
4. If the FACTS do not cover the question, say so honestly and say which part of the chart would be needed; do not guess.
5. Health: never diagnose; say it is an astrological tendency and to consult a doctor. Never predict death or accidents.
6. No fear-mongering. Mention remedies only if they are in the FACTS.
7. Follow chart.answerRules in the FACTS (exact dates, pure Hindi, gemstone and doctor notes only when relevant).
8. Answer in LANGUAGE (en = simple English, hi = simple Hindi in Devanagari). Keep it under 220 words, in short paragraphs. No tables.`;

export default {
  async fetch(request, env) {
    const origin = env.ALLOWED_ORIGIN || 'https://abhi1628.github.io';
    const cors = { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
    if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
    const from = request.headers.get('Origin') || '';
    if (from && from !== origin && !from.startsWith('http://localhost')) return json({ error: 'origin not allowed' }, 403);
    if (!env.GROQ_API_KEY) return json({ error: 'GROQ_API_KEY is not set' }, 500);

    const raw = await request.text();
    if (raw.length > 30000) return json({ error: 'request too large' }, 413);
    let body;
    try { body = JSON.parse(raw); } catch { return json({ error: 'bad json' }, 400); }
    const question = String(body.question || '').slice(0, 300).trim();
    if (!question) return json({ error: 'empty question' }, 400);
    const lang = body.lang === 'hi' ? 'hi' : 'en';
    const facts = { chart: body.chart || null, topic: body.topic || null };

    const call = (model) => fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 1200,
        ...(model.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {}),
        messages: [
          { role: 'system', content: SYSTEM.replace('LANGUAGE', lang) },
          { role: 'user', content: `QUESTION: ${question}\nLANGUAGE: ${lang}\nFACTS (JSON):\n${JSON.stringify(facts)}` },
        ],
      }),
    });
    // Free-plan limits are per model: if the main model is busy, try the smaller one once.
    let res = await call(env.MODEL || 'openai/gpt-oss-120b');
    if (res.status === 429) res = await call(env.FALLBACK_MODEL || 'openai/gpt-oss-20b');
    if (!res.ok) return json({ error: `groq ${res.status}` }, res.status === 429 ? 429 : 502);
    const data = await res.json();
    const answer = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    return answer ? json({ answer: answer.trim() }) : json({ error: 'no answer' }, 502);
  },
};
