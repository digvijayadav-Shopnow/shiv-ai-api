const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, service: "Shiv AI API" });
    }
    if (url.pathname !== "/chat" || request.method !== "POST") {
      return json({ error: "Not found" }, 404);
    }
    if (!env.GEMINI_API_KEY) return json({ error: "Server is missing GEMINI_API_KEY secret." }, 500);

    try {
      const body = await request.json();
      if (!Array.isArray(body.messages) || body.messages.length === 0) {
        return json({ error: "Send at least one message." }, 400);
      }
      // Accept only recent, plain-text turns; do not trust client-supplied system instructions.
      const messages = body.messages.slice(-20).map((m) => ({
        role: m.role === "model" ? "model" : "user",
        parts: [{ text: String(m.parts?.[0]?.text || "").slice(0, 12000) }],
      })).filter((m) => m.parts[0].text.trim());

      if (!messages.length || messages[messages.length - 1].role !== "user") {
        return json({ error: "The last message must be from the user." }, 400);
      }

      const systemInstruction = `You are Shiv AI, a helpful personal assistant. Be clear, practical and supportive. The user may ask about study, business, finance, productivity, writing and general knowledge. Use simple language and structured steps when useful. Do not claim to browse the live web, send emails, access accounts, or perform actions unless a connected tool actually provides that ability. For legal, medical, tax and financial matters, explain uncertainty and encourage verification with authoritative sources or qualified professionals. Never request passwords, API keys, OTPs or banking PINs.`;
      const model = env.GEMINI_MODEL || "gemini-2.5-flash";
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const upstream = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: messages,
          generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
        }),
      });
      const result = await upstream.json();
      if (!upstream.ok) {
        const message = result.error?.message || "AI provider request failed.";
        return json({ error: message }, upstream.status === 429 ? 429 : 502);
      }
      const reply = result.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim();
      if (!reply) return json({ error: "The AI returned an empty response. Please try again." }, 502);
      return json({ reply });
    } catch (error) {
      return json({ error: error.message || "Unexpected server error." }, 500);
    }
  },
};
