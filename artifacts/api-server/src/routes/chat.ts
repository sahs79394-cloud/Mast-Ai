import { Router, type IRouter } from "express";
import { SendChatMessageBody, SendChatMessageResponse } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();
const model = "gpt-5.2";

router.post("/chat", async (req, res) => {
  const parsedBody = SendChatMessageBody.safeParse(req.body);

  if (!parsedBody.success) {
    res.status(400).json({
      error: "Invalid request body. Send a JSON object with a non-empty message.",
    });
    return;
  }

  try {
    const completion = await openai.chat.completions.create({
      model,
      max_completion_tokens: 8192,
      messages: [
        {
          role: "system",
          content:
            "You are Mast Ai, a helpful AI assistant. Reply clearly, confidently, and naturally. If the user writes in Hindi, Hinglish, or Urdu, answer in the same style.",
        },
        ...(parsedBody.data.history ?? []),
        {
          role: "user",
          content: parsedBody.data.message,
        },
      ],
    });

    const reply = completion.choices[0]?.message?.content;

    if (!reply) {
      throw new Error("OpenAI returned an empty chat response.");
    }

    res.json(SendChatMessageResponse.parse({ reply, model }));
  } catch (err) {
    req.log.error({ err }, "Mast Ai chat request failed");
    res.status(502).json({
      error: "Mast Ai could not generate a response right now.",
    });
  }
});

export default router;