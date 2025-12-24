import "dotenv/config";
import { Telegraf } from "telegraf";
import { getDb } from "./db";
import { getMessageCollection } from "./models/Message";
import { getAiReply } from "./openai";

const bot = new Telegraf(process.env.BOT_TOKEN!);

function shouldRespond(text: string, botUsername?: string): boolean {
  const lower = text.toLowerCase();

  // react if mentioned by username
  if (botUsername && lower.includes(botUsername.toLowerCase())) return true;

  // react on keywords
  if (
    lower.includes("лиса") &&
    (lower.includes("поиграем") || lower.includes("ответь"))
  ) {
    return true;
  }

  return false;
}

let cachedBotUsername: string | undefined;

// listen to all text messages
bot.on("text", async (ctx) => {
  const msg = ctx.message;
  const chatId = msg.chat.id;
  const userId = msg.from.id;
  const username = msg.from.username || msg.from.first_name;
  const text = msg.text;

  const db = await getDb();
  const messages = getMessageCollection(db);

  // save message to database
  await messages.insertOne({
    chatId,
    userId,
    username,
    text,
    date: new Date(msg.date * 1000),
  });

  // cache bot username
  if (!cachedBotUsername) {
    const me = await ctx.telegram.getMe();
    cachedBotUsername = me.username;
  }

  // decide if we need to call AI
  if (!shouldRespond(text, cachedBotUsername)) return;

  // get last N messages for context
  const lastMessages = await messages
    .find({ chatId })
    .sort({ date: -1 })
    .limit(15)
    .toArray();

  // form context for model (from new to old → reverse)
  const history = lastMessages.reverse().map((m) => ({
    role: "user" as const,
    content: `${m.username ?? "пользователь"}: ${m.text}`,
  }));

  // add system‑instruction: who is the bot
  const messagesForAI = [
    {
      role: "system" as const,
      content:
        "You are observing a group chat. " +
        "Sometimes you comment on what is happening, joke, help, but do not intervene aggressively. " +
        "Answer in Russian maximum 1–2 sentences and only on the point.",
    },
    ...history,
  ];

  await ctx.reply("Rolling…");

  try {
    const aiReply = await getAiReply(messagesForAI);
    await ctx.reply(aiReply, {
      reply_parameters: { message_id: msg.message_id },
    });
  } catch (e) {
    console.error(e);
    await ctx.reply("Failed to get answer from Fox.");
  }
});

// /ping for testing
bot.command("ping", async (ctx) => {
  await ctx.reply("I'm here and reading the chat 👀");
});

// start
console.log("Starting bot...");
bot.launch().then(() => {
  console.log("✓ AI observer bot started successfully");
});

// correct termination
process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
