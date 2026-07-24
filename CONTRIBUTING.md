# Вклад в syntax-loader

## Добавление записи в чейнджлог

1. Отредактируйте `changelog.json` — добавьте объект в **конец** массива.
2. Поля: `date` (формат `Mon D, YYYY`) и `text` (перенос строки — `\n`).
3. Описание формата и примеры — в [README.md](README.md).
4. Проверьте валидность JSON:

```bash
# Через ajv-cli (проверка по схеме)
npx ajv validate -s changelog.schema.json -d changelog.json

# Через Python (только синтаксис JSON)
python3 -c "import json; json.load(open('changelog.json')); print('OK')"
```

5. Создайте PR в ветку `main`.

## Стиль

- Дата на английском: `Mar 1, 2026`.
- Описание на русском.
- Каждая запись — один релиз.
- Без хвостовой запятой в JSON.
- Посторонние поля в объектах запрещены (см. `changelog.schema.json`).
