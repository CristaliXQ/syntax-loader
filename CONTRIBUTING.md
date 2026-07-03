# Вклад в syntax-loader

## Как добавить запись в чейнджлог

1. Отредактируйте `changelog.json` — добавьте объект в **конец** массива.
2. Поля: `date` (формат `Mon D, YYYY`) и `text` (перенос строки — `\n`).
3. Проверьте валидность JSON: `npx ajv validate -s changelog.schema.json -d changelog.json` или любым онлайн-валидатором.
4. Создайте PR в ветку `main`.

## Проверка JSON

Для автоматической валидации используется схема `changelog.schema.json`:

```bash
# Через ajv-cli
npx ajv validate -s changelog.schema.json -d changelog.json

# Через Python
python3 -c "import json; json.load(open('changelog.json')); print('OK')"
```

## Стиль

- Дата на английском: `Mar 1, 2026`.
- Описание на русском.
- Каждая запись — один релиз.
- Без хвостовой запятой в JSON.
