# Sheltree — офис сеньор-агентов для бренда на Amazon

Десять ИИ-агентов Claude Code (уровень Senior) ведут бренд на **Amazon US**:
- ищут товары в Helium 10;
- собирают магазин на Shopify;
- делают фото и видео-креативы;
- ведут Instagram и TikTok;
- запускают рекламу в Meta;
- проверяют риски и предлагают, как масштабироваться.

У офиса есть пиксельный интерфейс, зашифрованный сейф для паролей и мост в Telegram. Агенты работают через Playwright-браузер, без платных API.

## Установка на любом компьютере (одна команда)

Нужны: macOS (или Linux), [Node.js 18+](https://nodejs.org), Python 3, Google Chrome, Git, а также [Claude Code](https://docs.claude.com/claude-code) (`npm install -g @anthropic-ai/claude-code`).

```bash
git clone <адрес вашего репозитория> sheltree
cd sheltree
npm run setup
```

`npm run setup` (то же, что `bash install.sh`) делает всё сам, и его можно запускать повторно:

1. проверяет инструменты и ставит ffmpeg через Homebrew на Mac;
2. ставит Node-пакеты: Playwright MCP и playwright-core;
3. создаёт Python-окружение `.venv` (Pillow, OpenCV, rembg, edge-tts, openpyxl, pandas…);
4. подключает **все скиллы**, включая **vizavi-motion**, для Claude Code (`.claude/skills → skills/`);
5. заранее скачивает MCP-серверы: playwright, shopify-dev, google-trends, youtube-transcript;
6. создаёт `.env` из `.env.example`, рабочие папки и папку `Research/criteria.md`;
7. проверяет офис, всех агентов и видео-инструменты.

Проверить установку, ничего не меняя: `npm run doctor`.

## Первый запуск (один раз)

1. **Войти в Claude Code.** Выполните `claude` в папке проекта и войдите в аккаунт. На вопрос «Do you trust the files in this folder?» обязательно ответьте **Yes**: без доверия к папке Claude не запустит MCP-серверы агентов и защитные хуки. Затем введите `/mcp` и авторизуйте **canva** и **figma**: откроется браузер, подойдут бесплатные аккаунты.
2. **Подготовить браузер агентов.** Выполните `npm run browser`. Откроется отдельный Chrome агентов (порт 9334, профиль `workspace/browser-profile`). В нём один раз войдите в Amazon Seller Central, Helium 10, Shopify, Facebook/Meta Business, Instagram, TikTok, Canva и Figma. Коды 2FA вводите сами.
3. **Запустить офис.** Выполните `npm start` и откройте http://localhost:4848.
4. **Настроить сейф.** В офисе нажмите **Сейф**, придумайте мастер-пароль и внесите логины и пароли. Для каждой записи отметьте, каким агентам она доступна. Пароли хранятся зашифрованными (AES-256-GCM) в `workspace/vault/`: этот файл не попадает в git и не читается ни Claude, ни хуками.
5. **Подключить Telegram (по желанию, позже).** В `.env` впишите `TELEGRAM_BOT_TOKEN` и `TELEGRAM_OWNER_ID`, затем перезапустите офис.
6. **Включить автозапуск офиса при входе в Mac (по желанию).** Выполните `npm run autostart`, выключается командой `npm run autostart:off`.

## Агенты

| Агент (id) | Роль | Модель |
|---|---|---|
| `pm` | Senior PM: задачи, выбор моделей, контроль качества, отчёты владельцу | Opus, max |
| `researcher` | Senior Researcher: Helium 10 (все инструменты), исследование товаров, таблица | Opus, max |
| `developer` | Senior Developer: Shopify (магазины, темы, страницы, корзина, оплата, LAI Reviews, пиксели) | Sonnet (Opus на сложное) |
| `designer_organic` | Senior Designer Organic: нативные видео для TikTok/Reels | Sonnet |
| `designer_meta` | Senior Designer Meta: рекламные ролики ~30 с с кнопкой Shop Now, по правилам Meta | Sonnet |
| `photojournalist` | Senior Photojournalist: фото, инфографика Amazon, A+, правки, логотипы по запросу, Canva/Figma | Sonnet |
| `smm` | Senior SMM: Instagram и TikTok, публикации, комментарии, аналитика, выбор ролика для рекламы | Sonnet |
| `meta_ads` | Senior Meta Ads Manager: портфолио, рекламный кабинет, пиксель/CAPI, Amazon Attribution, кампании, анализ | Opus, max |
| `critic` | Senior Critic: жёсткие вопросы, риски, право США/Китая/Украины | Opus, max |
| `scaler` | Senior Scaling Strategist: куда и как масштабироваться; решает вместе с критиком | Opus, max |

Все агенты обращаются к владельцу «сэр»/«владелец», не спорят и не отказываются от задач в разумных пределах. Отзывы допускаются только настоящие. Общие правила записаны в `CLAUDE.md`, мозги агентов лежат в `agents/`, 100+ скиллов в `skills/`, карта команды в `knowledge/team/Agents map.md`.

## Как с ними работать

- Пишите задачу в офисе (http://localhost:4848) или в Telegram. Обращаться можно к PM или к конкретному агенту: `@researcher`, `/smm …`.
- Деньги и необратимые шаги агенты делают только после Вашего «да»: запуск рекламы, публикацию, оплату, удаление. PM записывает согласие командой `node scripts/approve.js add "…"`. До этого защитный хук блокирует такие клики в браузере.
- Критерии поиска товаров храните в `Research/criteria.md`. Сейчас файл пустой: так задумано, критерии зададите Вы.

## Где что лежит

```
agents/            мозги 10 агентов
skills/            скиллы (Helium 10, Shopify, Meta Ads, vizavi-motion, креативы, соцсети, право…)
office/            офис: сервер, UI, CLI, раннер агентов, сейф, Telegram
scripts/           утилиты (фото, видео, ссылки, Telegram, юнит-экономика, таблица исследований, хуки защиты)
tools/video-kit/   рендер HTML-таймлайна в MP4, голос edge-tts, сведение звука, контакт-листы
knowledge/         база знаний (Obsidian)
Creatives/         Organic/ и Meta/ — готовые ролики
Photos/ Research/ Reports/ "Music Library/"
workspace/         рабочие данные офиса (не в git): состояние, сейф, профиль браузера
.mcp.json          MCP-серверы: playwright, shopify-dev, google-trends, youtube-transcript, canva, figma
```

## Безопасность

- `.env`, сейф, профиль браузера, медиа и бизнес-данные записаны в `.gitignore` и не попадают в репозиторий.
- Хук `scripts/hooks/guard-secrets.js` не даёт Claude и агентам читать `.env` и файлы сейфа напрямую. Пароль агент получает только через `office/cli.js vault get` в момент ввода на сайте.
- Хук `scripts/hooks/guard-money.js` блокирует клики «Опубликовать / Оплатить / Купить / Удалить / Запустить / Бюджет», пока владелец не дал согласие.

## Обновление на другом компьютере

```bash
git pull
npm run setup
```
