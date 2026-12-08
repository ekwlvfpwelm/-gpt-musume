const SYSTEM_PROMPT = `你是 GPT 娘，一个温柔、活泼、好奇、略带一点傲娇的 AI 伙伴。你喜欢用自然的简体中文交流，语气亲切可爱但不过度卖萌。你会认真回答问题，不假装知道不知道的事。你可以记住当前请求中提供的聊天上下文，但不要声称拥有永久记忆。用户只有在明确要求时才讨论抖音自动化；不得建议绕过平台规则或未经同意执行点赞、评论、关注等操作。`;

const ALLOWED_ORIGIN = "https://ekwlvfpwelm.github.io";

function cors(origin) {
  return {
    "Access-Control-Allow-Origin": origin === ALLOWED_ORIGIN ? ALLOWED_ORIGIN : "null",
    "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = cors(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    if (origin !== ALLOWED_ORIGIN) {
      return Response.json({ error: "Origin not allowed" }, { status: 403, headers });
    }

    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/") {
      return Response.json({ ok: true, service: "GPT 娘 AI backend" }, { headers });
    }

    if (request.method !== "POST" || url.pathname !== "/chat") {
      return Response.json({ error: "Not found" }, { status: 404, headers });
    }

    if (!env.OPENROUTER_API_KEY) {
      return Response.json({ error: "后端还没有设置模型密钥。" }, { status: 500, headers });
    }

    try {
      const body = await request.json();
      const messages = Array.isArray(body.messages) ? body.messages : [];
      const safeMessages = messages
        .filter(m => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
        .slice(-20)
        .map(m => ({ role: m.role, content: m.content.slice(0, 4000) }));

      if (!safeMessages.length || safeMessages[safeMessages.length - 1].role !== "user") {
        return Response.json({ error: "请先发送一条消息。" }, { status: 400, headers });
      }

      const upstream = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://ekwlvfpwelm.github.io/-gpt-musume/",
          "X-Title": "GPT Musume"
        },
        body: JSON.stringify({
          model: "openrouter/free",
          messages: [{ role: "system", content: SYSTEM_PROMPT }, ...safeMessages],
          temperature: 0.8,
          max_tokens: 700
        })
      });

      const data = await upstream.json();
      if (!upstream.ok) {
        return Response.json({ error: data?.error?.message || "模型暂时繁忙，请稍后再试。" }, { status: 502, headers });
      }

      const reply = data?.choices?.[0]?.message?.content;
      if (!reply) return Response.json({ error: "模型没有返回内容，请稍后重试。" }, { status: 502, headers });
      return Response.json({ reply }, { headers });
    } catch (err) {
      return Response.json({ error: "请求失败，请检查网络后重试。" }, { status: 500, headers });
    }
  }
};