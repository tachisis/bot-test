import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

export async function getAiReply(
  chatHistory: { role: "user" | "assistant" | "system"; content: string }[]
): Promise<string> {
  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: chatHistory,
    temperature: 0.7,
  });

  return (
    completion.choices[0]?.message?.content ?? "I'm having trouble answering."
  );
}
