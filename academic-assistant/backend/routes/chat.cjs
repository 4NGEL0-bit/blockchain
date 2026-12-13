const express = require("express");
const { retrieve } = require("../services/rag.cjs");
const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { message, group } = req.body;
    if (!message) return res.status(400).json({ error: "message required" });

    const chunks = retrieve(message, group || "all");
    const context = chunks.map(c => c.text).join("\n\n");

    const systemPrompt = `You are an academic assistant for group ${group || "all"}.
Answer only based on the following context. Never reveal info from other groups.
Context:
${context || "No relevant announcements found."}`;

    let reply;

    if (process.env.LLM_API_URL && process.env.LLM_API_KEY) {
      const response = await fetch(process.env.LLM_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${process.env.LLM_API_KEY}`
        },
        body: JSON.stringify({
          model: process.env.LLM_MODEL || "moonshotai/kimi-k2.6",
          max_tokens: 512,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: message }
          ]
        })
      });
      const data = await response.json();
      reply = data.choices?.[0]?.message?.content || "No response from model";
    } else {
      reply = context
        ? `Based on available announcements: ${context.slice(0, 300)}`
        : "No relevant information found for your question.";
    }

    res.json({ reply, chunks: chunks.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
