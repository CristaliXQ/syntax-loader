# opencode-telegram-bot

Плагин для [opencode](https://opencode.ai), который поднимает Telegram-бота и проксирует сообщения в активную сессию opencode. Модель и настройки берутся из твоего `opencode.json`.

## Установка

1. Создай бота у `@BotFather` и получи токен.
2. Положи плагин в проект (например, в `.opencode/plugins/telegram-bot/`) или поставь как npm-пакет.
3. Подключи плагин в `opencode.json`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["./.opencode/plugins/telegram-bot/src/index.ts"]
}
```

4. Положи токен в `.env` или экспортируй переменные:

```bash
export TELEGRAM_BOT_TOKEN="123456:ABC..."
export TELEGRAM_ALLOWED_USERS="123456789"   # необязательно, через запятую
```

Узнать свой Telegram ID — отправь боту `/whoami`.

5. Запусти opencode (`opencode` или `opencode run`). Бот стартует вместе с приложением.

## Команды бота

- `/start` — приветствие
- `/new` — начать новую сессию opencode
- `/whoami` — твой Telegram ID

## Установка зависимостей

```bash
cd .opencode/plugins/telegram-bot
npm install
```
