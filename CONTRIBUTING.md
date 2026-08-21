# Вклад в syntax-loader

## Добавление записи в чейнджлог

1. Отредактируйте `changelog.json` — добавьте объект в **конец** массива.
2. Поля: `date` (формат `Mon D, YYYY`) и `text` (перенос строки — `\n`).
3. Описание формата и примеры — в [README.md](README.md).
4. Проверьте валидность JSON:

```bash
# Через ajv-cli (полная проверка по схеме)
npx ajv validate -s changelog.schema.json -d changelog.json

# Через Python (только синтаксис JSON)
python3 -c "import json; json.load(open('changelog.json')); print('OK')"
```

5. Создайте PR в ветку `main`.

## Стиль записей

- **Дата** на английском: `Mar 1, 2026` (формат `Mon D, YYYY`).
- **Описание** на русском.
- Каждая запись — один релиз.
- Переносы строк в описании — через `\n`, не реальные переносы.
- Без хвостовой запятой в JSON.
- Посторонние поля в объектах запрещены (см. `changelog.schema.json`).

## Пример записи

```json
{
  "date": "Aug 14, 2026",
  "text": "Добавлена поддержка модов формата .zip.\nИсправлен краш при пустом конфиге."
}
```

## Чек-лист перед PR (чейнджлог)

- [ ] Объект добавлен в конец массива
- [ ] Дата в формате `Mon D, YYYY`
- [ ] Описание на русском, переносы через `\n`
- [ ] Нет хвостовой запятой
- [ ] Нет посторонних полей
- [ ] `changelog.json` проходит валидацию по схеме

## Изменение плагина opencode-telegram-bot

Плагин находится в `src/index.ts`. Сборка не требуется — opencode загружает TypeScript напрямую.

- Код плагина — один файл `src/index.ts`, экспортирует `TelegramBotPlugin` (default + named).
- Зависимости: `grammy` (устанавливается через `npm install`), peer-deps `@opencode-ai/plugin` и `@opencode-ai/sdk` предоставляются opencode runtime.
- Хук очистки — **`dispose`** (не `app.cleanup` и подобные — runtime вызывает только `dispose`).
- При изменении логики `chunk()` или `extractText()` обнови соответствующие разделы в [README.md](README.md).

### Чек-лист перед PR (плагин)

- [ ] Код не использует несуществующие поля `PluginInput` (доступны: `project`, `client`, `$`, `directory`, `worktree`)
- [ ] Cleanup-хук назван `dispose`
- [ ] Токен не хардкоден — только `process.env.TELEGRAM_BOT_TOKEN`
- [ ] `.env` не закоммичен (в `.gitignore`)
- [ ] README актуален относительно изменений в коде
