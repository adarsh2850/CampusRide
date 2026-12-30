const express = require('express');
const { protect } = require('../middleware/auth');

const router = express.Router();

const SYSTEM_PROMPT = `You are CampusRide Assistant, a helpful in-app assistant for a student bike commute platform.
Answer clearly and briefly. CampusRide supports:
- Commuters searching pickup nodes and requesting seats
- Riders posting one-time/recurring rides and accepting requests
- OTP ride start, live tracking, chat, SOS, UPI/cash settlement, and reviews
- Rider vehicle verification by an admin
Do not invent live ride availability, booking status, prices, or account details.
If a task requires live app data, tell the user to open the relevant screen.
Use a friendly student-focused tone.`;

router.post('/chat', ...protect, async (req, res, next) => {
  try {
    const message = String(req.body?.message || '').trim().slice(0, 2000);
    if (!message) return res.status(400).json({ message: 'Message is required' });
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return res.status(503).json({ message: 'AI assistant is not configured' });

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: message }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 500 },
        }),
      }
    );
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const detail = data?.error?.message || `Gemini request failed (${response.status})`;
      return res.status(502).json({ message: detail });
    }
    const reply = data?.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('').trim();
    if (!reply) return res.status(502).json({ message: 'AI assistant returned an empty response' });
    res.json({ reply });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
