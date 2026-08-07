# opencode-telegram-bot

Плагин для [opencode](https://opencode.ai) — поднимает Telegram-бота и проксирует сообщения в сессию opencode. Модель и настройки берутся из `opencode.json`.

## 🏗️ Архитектура

```
Telegram user ──► Bot (grammy) ──► opencode SDK client ──► LLM
                     │                                          │
              session map (chatId → sessionId)          response parts
                     │                                          │
               access control ◄────────────────── extractText + chunk
```

- **Экспорт**: `TelegramBotPlugin` — реализует интерфейс `Plugin` из `@opencode-ai/plugin`
- **Точка входа**: плагин получает `{ client, $ }` от opencode runtime (полный контекст: `{ project, client, $, directory, worktree }`)
- **Сессии**: каждый Telegram чат (chatId) маппится на одну opencode-сессию; маппинг хранится в in-memory `Map<number, string>`
- **Жизненный цикл**: бот стартует при загрузке плагина; хук `dispose` останавливает бота при завершении opencode

## ⚙️ Конфигурация

### Переменные окружения

| Переменная               | Обязательна | Описание |
|--------------------------|-------------|----------|
| `TELEGRAM_BOT_TOKEN`     | Да          | Токен от `@BotFather`. Без неё плагин отключается с warning в консоль |
| `TELEGRAM_ALLOWED_USERS` | Нет         | Список Telegram user ID через запятую. Пустое значение = доступ открыт всем |

Шаблон `.env.example` лежит в корне плагина. Скопируй его в `.env` и заполни:

```bash
cp .env.example .env
```

Пример `.env`:

```bash
TELEGRAM_BOT_TOKEN=123456:ABC-DEF...
TELEGRAM_ALLOWED_USERS=111222333,444555666
```

### Подключение в opencode.json

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["./.opencode/plugins/telegram-bot/src/index.ts"]
}
```

## 🚀 Установка

1. Создай бота у `@BotFather`, получи токен.
2. Положи плагин в проект (например, `.opencode/plugins/telegram-bot/`) или установи как npm-пакет.
3. Подключи в `opencode.json` (см. выше).
4. Скопируй `.env.example` в `.env` и заполни значения (или экспортируй переменные в окружении).
5. Запусти opencode — бот стартует автоматически.

```bash
cd .opencode/plugins/telegram-bot
npm install
```

## 🤖 Команды бота

| Команда   | Действие                                                          |
|-----------|-------------------------------------------------------------------|
| `/start`  | Приветствие и список команд                                       |
| `/new`    | Сбросить текущую сессию (новая создастся со следующим сообщением) |
| `/whoami` | Показать Telegram user ID отправителя                             |

## 🔧 Внутреннее устройство

### Управление доступом

Функция `isAllowed(uid)`:
- Если `TELEGRAM_ALLOWED_USERS` пуст — доступ открыт всем
- Иначе — проверяет `uid` в списке разрешённых
- Неразрешённым пользователям возвращается «Доступ запрещён»

### Сессии

- `getOrCreateSession(chatId)` — ищет существующую сессию в мапе; если нет — создаёт через `client.session.create` с заголовком `Telegram chat <chatId>`
- Команда `/new` удаляет chatId из мапы — следующий запрос создаст новую сессию
- Сессии хранятся **только в памяти**: при перезапуске opencode мапа обнуляется, для каждого чата создастся новая сессия

### Обработка ответов

1. `extractText(parts)` — извлекает текст из массива response parts, фильтруя элементы с `type === "text"` или строковым полем `text`. Пробует три уровня: `data.parts`, `data.message.parts`, `data.info.parts`
   - По SDK opencode (`@opencode-ai/sdk`) ответ `client.session.prompt` имеет форму `{ info: AssistantMessage, parts: Array<Part> }` — рабочий путь `data.parts`; `data.message.parts` и `data.info.parts` — защитные fallback на случай альтернативной структуры
   - Фильтр `typeof p.text === "string"` захватывает не только `TextPart` (`type: "text"`), но и `ReasoningPart` (`type: "reasoning"`, тоже имеет поле `text`) — рассуждения модели могут попасть в ответ в Telegram
2. `chunk(text)` — разбивает длинный текст на части до 4000 символов (запас под лимит Telegram 4096). Ищет последний `\n` в пределах первых 4000 символов: если перенос на позиции ≥ 2000 — режет по нему, иначе (перенос у начала или отсутствует) — режет жёстко по 4000

### Индикатор набора

При обработке сообщения каждые 4 секунды отправляется `typing` action, пока не придёт ответ модели или не произойдёт ошибка.

## ⚠️ Ограничения

- Сессии **не персистятся** — перезапуск opencode сбрасывает контекст всех чатов
- Только текстовые сообщения — фото, голос, стикеры не обрабатываются
- `drop_pending_updates: true` — сообщения, отправленные пока бот был offline, теряются
- Ответ модели извлекается эвристикой по трём путям в response; если структура ответа изменится — плагин вернёт `(пустой ответ от модели)`
- `extractText` захватывает `ReasoningPart` наравне с `TextPart` — рассуждения модели (reasoning) могут отображаться в Telegram вместе с ответом
- Нет rate limiting — при высоком трафике Telegram может применить собственные ограничения API

## 🐛 Устранение неполадок

| Симптом                                 | Причина                                   | Решение |
|-----------------------------------------|-------------------------------------------|---------|
| Бот не стартует, `[telegram-bot] TELEGRAM_BOT_TOKEN is not set` | Переменная не задана | Установи `TELEGRAM_BOT_TOKEN` в `.env` или окружении |
| «Доступ запрещён» на любое сообщение    | User ID не в `TELEGRAM_ALLOWED_USERS`     | Укажи свой ID через `/whoami`, добавь в переменную |
| «(пустой ответ от модели)»              | Модель вернула пустой/неструктурированный ответ | Проверь модель в `opencode.json`, попробуй другую |
| `Ошибка: ...`                           | Исключение при вызове opencode SDK         | Проверь лог консоли opencode, убедись что сессия активна |
| Бот не отвечает на старые сообщения    | `drop_pending_updates`                    | Это нормальное поведение; отправь сообщение заново |
| Бот не останавливается при выходе из opencode | Хук cleanup зарегистрирован не под именем `dispose` | Используй `dispose` (не `app.cleanup` и подобные) — только его вызывает runtime |

## 🔒 Безопасность

- **Токен** хранится только в переменной окружения `TELEGRAM_BOT_TOKEN` — не в коде и не в конфиге
- `.env` добавлен в `.gitignore` — токен не попадёт в репозиторий
- **Если `TELEGRAM_ALLOWED_USERS` не задан** — бот отвечает любому пользователю. Для приватного использования обязательно указывай свой ID (узнать через `/whoami`)
- Токен нигде не логируется — при старте выводится только `@username` бота
- `drop_pending_updates: true` предотвращает выполнение команд, отправленных пока бот был offline

## 🛠️ Разработка

### Требования

- [Node.js](https://nodejs.org/) 14.13.1+ (требование grammy `^1.30.0`)
- opencode, установленный локально

### Установка зависимостей

```bash
npm install
```

Peer-зависимости `@opencode-ai/plugin` и `@opencode-ai/sdk` предоставляются opencode runtime — устанавливать их отдельно не нужно.

### Структура проекта

```
src/index.ts    — весь код плагина (экспорт TelegramBotPlugin + default)
.env.example    — шаблон переменных окружения
.gitignore      — исключает node_modules, .env, *.log
package.json    — метаданные, зависимости, точка входа
```

Сборка не требуется — `package.json` указывает `src/index.ts` как точку входа (`"main"` и `"exports"`). opencode загружает TypeScript напрямую.

### Локальный запуск

1. Заполни `.env` (см. раздел «Установка»).
2. Подключи плагин в `opencode.json` проекта.
3. Запусти `opencode` — бот стартует автоматически.
4. Пиши боту в Telegram — сообщения проксируются в opencode.

### Расширение плагина

**Добавление команды:**

```ts
bot.command("help", (ctx) => ctx.reply("Доступные команды: /new, /whoami"))
```

**Обработка фото (пример):**

```ts
bot.on("message:photo", async (ctx) => {
  // ctx.message.photo — массив размеров фото
  await ctx.reply("Сейчас я обрабатываю только текст.")
})
```

**Отправка промпта в opencode:**

```ts
const res = await client.session.prompt({
  path: { id: sessionID },
  body: { parts: [{ type: "text", text: prompt }] },
})
```

Текст ответа извлекается через `extractText()` — она проверяет `data.parts`, `data.message.parts`, `data.info.parts`. По SDK opencode рабочий путь — `data.parts` (ответ имеет форму `{ info, parts }`).

**Очистка ресурсов:**

```ts
return {
  dispose: async () => {
    await bot.stop().catch(() => {})
  },
}
```

opencode вызывает хук `dispose` при завершении — это единственный штатный способ остановить бота. Имена вида `app.cleanup` не являются хуками плагина и не вызываются runtime.
