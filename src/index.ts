import type { Plugin } from "@opencode-ai/plugin"
import { Bot } from "grammy"

type SessionMap = Map<number, string>

const MAX_TG_MSG = 4000

function chunk(text: string): string[] {
  const out: string[] = []
  let s = text
  while (s.length > MAX_TG_MSG) {
    let cut = s.lastIndexOf("\n", MAX_TG_MSG)
    if (cut < MAX_TG_MSG / 2) cut = MAX_TG_MSG
    out.push(s.slice(0, cut))
    s = s.slice(cut)
  }
  if (s.length) out.push(s)
  return out
}

function extractText(parts: any[]): string {
  if (!Array.isArray(parts)) return ""
  return parts
    .filter((p) => p && (p.type === "text" || typeof p.text === "string"))
    .map((p) => p.text ?? "")
    .join("")
    .trim()
}

export const TelegramBotPlugin: Plugin = async ({ client, app, $ }) => {
  const token = process.env.TELEGRAM_BOT_TOKEN
  if (!token) {
    console.warn("[telegram-bot] TELEGRAM_BOT_TOKEN is not set — plugin disabled")
    return {}
  }

  const allowed = (process.env.TELEGRAM_ALLOWED_USERS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number)

  const isAllowed = (uid?: number) =>
    allowed.length === 0 || (uid !== undefined && allowed.includes(uid))

  const sessions: SessionMap = new Map()

  async function getOrCreateSession(chatId: number): Promise<string> {
    const existing = sessions.get(chatId)
    if (existing) return existing
    const res = await client.session.create({
      body: { title: `Telegram chat ${chatId}` },
    })
    const id = (res as any).data?.id ?? (res as any).id
    sessions.set(chatId, id)
    return id
  }

  const bot = new Bot(token)

  bot.command("start", (ctx) =>
    ctx.reply(
      "Привет! Я мост между Telegram и opencode.\n" +
        "Пиши сюда — отвечу через ту же модель, что настроена в opencode.\n\n" +
        "/new — начать новую сессию\n" +
        "/whoami — показать твой Telegram ID",
    ),
  )

  bot.command("whoami", (ctx) => ctx.reply(`Your id: ${ctx.from?.id}`))

  bot.command("new", async (ctx) => {
    sessions.delete(ctx.chat.id)
    await ctx.reply("Новая сессия создана.")
  })

  bot.on("message:text", async (ctx) => {
    if (!isAllowed(ctx.from?.id)) {
      await ctx.reply("Доступ запрещён.")
      return
    }

    const prompt = ctx.message.text
    if (!prompt) return

    await ctx.replyWithChatAction("typing")
    const typing = setInterval(() => {
      ctx.replyWithChatAction("typing").catch(() => {})
    }, 4000)

    try {
      const sessionID = await getOrCreateSession(ctx.chat.id)

      const res: any = await client.session.prompt({
        path: { id: sessionID },
        body: {
          parts: [{ type: "text", text: prompt }],
        },
      })

      const data = res.data ?? res
      const reply =
        extractText(data?.parts) ||
        extractText(data?.message?.parts) ||
        extractText(data?.info?.parts) ||
        ""

      clearInterval(typing)

      if (!reply) {
        await ctx.reply("(пустой ответ от модели)")
        return
      }

      for (const part of chunk(reply)) {
        await ctx.reply(part)
      }
    } catch (err: any) {
      clearInterval(typing)
      console.error("[telegram-bot] error:", err)
      await ctx.reply(`Ошибка: ${err?.message ?? String(err)}`)
    }
  })

  bot.catch((err) => {
    console.error("[telegram-bot] bot error:", err)
  })

  bot.start({
    drop_pending_updates: true,
    onStart: (info) => {
      console.log(`[telegram-bot] started as @${info.username}`)
    },
  })

  return {
    "app.cleanup": async () => {
      await bot.stop().catch(() => {})
    },
  }
}

export default TelegramBotPlugin
