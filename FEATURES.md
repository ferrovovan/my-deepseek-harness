# FEATURES

Личные фичи этого форка. При обновлении с апстрима каждая позиция здесь важнее изменений апстрима: сначала проводится тщательный аудит обновления (см. [UPDATING-GUIDE.md](UPDATING-GUIDE.md)), затем изменения апстрима подгоняются под эти фичи, а не наоборот.

## Тёплый кеш закрытых чатов

Механизм апстрима (после merge-forward на 0.3.0-rc.2 своей вилки нет): `packages/client/ui-workspace` — `RecentSessionViews` хранит порядок ухода закрытых чатов и держит их открытыми в памяти клиента; переключение между чатами не рвёт follow-стрим и не тянет историю заново. Лимит — Host-настройка `recentViewLimit` (SyncedConfig, апстримный дефолт 10), у нас выставлен **3** в личном слое профиля `~/.dsh/profiles/web/cordis.patch.yml` (ряд `ui-workspace`, вне git). Сессии, требующие внимания (работают / ждут ответа / unread), апстрим держит сверх лимита.

## start.sh

systemd-хелпер запуска `dsh web` в фоне; остаётся в корне репозитория.

## CI без реальных API-ключей

Этот форк не хранит секрет `DEEPSEEK_API_KEY_EXTERNAL`. Апстримные жёсткие preflight-падения при отсутствии ключа — `.github/workflows/e2e.yml` (джоб `e2e`) и `.github/workflows/build-exe-for-python-sdk.yml` (шаги `Preflight installed-wheel real API test`) — заменены на корректный skip: отдельная проверка публикует `has_key`, джобы/шаги реальных API-тестов выполняются только при `has_key=true`, иначе пропускаются с `::notice::`. Кластер keyless-гейтов (ci.yml, ci-windows.yml, coverage, snapshot) не затронут. Ручной workflow `pi-ai-provider-e2e.yml` оставлен как есть: он запускается только вручную и без своих ключей обязан падать. Ночные расписания (`schedule`) из workflow удалены — сборки идут только по тегу, пулу или вручную (`workflow_dispatch`), почасового шума CI не даёт. Если ключ когда-нибудь появится, достаточно завести repo secret — файлы трогать не нужно. При слиянии апстрима оставлять версию форка (skip), не апстримную (hard-fail).

## Личные гарды и лимиты агента

Группа `packages/guard/` дополнена четырьмя пакетами, которых в апстриме нет; они подключены в базовом профиле (`packages/bundle/base/cordis.patch.yml`), описаны в `docs/config-catalog.md(.zh)` и в README группы:

- `@deepseek-ai/dsh-step-budget` — жёсткий потолок шагов хода: предупреждение модели у потолка (`warnAt: 40`) и отказ шагов после него (`maxSteps: 60`).
- `@deepseek-ai/dsh-retry-budget` — потолок LLM-ретраев на шаг (`maxRetriesPerStep: 2`); монтируется до `llm-retry`, чтобы оставаться внешним слушателем ошибок запроса (порядок waterfall = порядок регистрации).
- `@deepseek-ai/dsh-duplicate-call-block` — отказ инструментального вызова, точно повторяющего предыдущий в том же ходе. Апстримный мягкий аналог — напоминание `repeat-tool-reminder`; при слиянии остаются оба: напоминание апстрима, блокирующий гард форка.
- `@deepseek-ai/dsh-bash-hygiene` — отказ sleep-поллинга и прогона полного тестового набора на переднем плане в bash.

Личные лимиты и диагностики в апстримных файлах: в `packages/goal/goal` `defaultMaxGoalRounds` понижен с 256 до 64; в `packages/subagent/tool-subagent` отказ неразрешённого маршрута перечисляет разрешённые маршруты вместо бесплодного «not allowed» (модель получает точный выбор или указание опустить provider/model для наследования родительского).

## Своё название продукта при сборке

Название продукта задаётся значениями официального пула локалей: в `packages/client/locale/src/locales/*.ts` ключ `brand.localBuild` переопределён на `Featured DSH` (en), `Изменённый DSH` (ru), `定制 DSH` (zh); остальные языки — `Featured DSH`. Локаль выбирает сам апстримный locale-плагин, код `AppFrame`/`SidebarRoot` остаётся апстримным (`t('brand.localBuild')`), вмешательство — только значения словаря. Название попадает в заголовок вкладки (DocumentTitle через productTitle) и бренд сайдбара. Опциональный build-time override `DSH_CLIENT_TITLE` (`scripts/client-build-environment.ts`, local-профиль сохраняет его — правка форка) перекрывает словарь одной строкой на всех локалях; в форк-CI Windows он не задаётся, чтобы не глушить мультиязычность. Профиль `official` неизменён — гейт `assertClientBuildEnvironment` держит точное `DeepSeek Harness`. При слиянии апстрима сохранять форк-значения `brand.localBuild` (тест `sidebar-root.client.spec.tsx` проверяет бренд сайдбара).

## Локальный поиск: сперва выбирается сам ПК

На этом ПК поиск по умолчанию идёт через локальный провайдер — сам компьютер, а не DeepSeek. Реализован личным плагином `@local/dsh-search-local` (`/home/vovan/Software/dsh-dev-plugins/dsh-search-local`, вне git-репозитория харнесса): регистрирует в шве `ctx.web` поисковый провайдер `local-bing`, объединяющий анонимные безключевые источники — выдачу Bing (HTML и RSS), DuckDuckGo (`html.duckduckgo.com`, при anti-bot `lite.duckduckgo.com`) и структурные API (Wikipedia, StackExchange, HN Algolia) — **ни одного API-ключа**. Анонимная выдача Bing и DuckDuckGo из этой сети подменяется кэшем или anti-bot-заглушкой (DDG отвечает `202` без результатов), поэтому их строки проходят фильтр по вхождению слов запроса, а скважина DDG при заглушке молча уступает выдачу остальным; структурные API релевантны всегда. `available()`/`ready()` всегда `true`, поэтому `web_search` доступен модели без настройки учётки.

Выбор провайдера: тот же плагин добавляет тул `search_providers` (`list` / `status` / `select`). `select` пишет `searchProvider` в volatile-конфиг строки `web` через `ctx.settings` — те же поля, что и страница настроек, — поэтому смена действует со следующего вызова **без перезапуска** сервиса; `provider: auto` возвращает автовыбор. Список тул берёт у `ctx.web.listProviders()`, то есть видит и апстримные `deepseek-search-api`, и `deepseek-official`.

Пин провайдера по умолчанию живёт в бандл-патче самого плагина `dsh-search-local/cordis.patch.yml` (строка `web`: `searchProvider: local-bing`, `fetchProvider: http`) — самый нижний слой, перекрываемый настройками; подключение плагина — в `package.json` профиля (`dsh.profile.bundles` + `dependencies` со ссылкой `link:`). Оба файла вне git. Переключение тулом пишет в слой профиля `~/.dsh/profiles/web/cordis.patch.yml` **обоими полями сразу**: патч `config` заменяет объект `config` целиком, поэтому без строки `fetchProvider: http` `web_fetch` теряет провайдера и падает в `WEB_PROVIDER_AMBIGUOUS`. Ограничение по честности: структурные API дают энциклопедическую и Q&A-выдачу, а не вебовсе — для широкого веба достаточно `search_providers(action=select, provider=deepseek-search-api)`.

## Отслеживание мажорных нововведений апстрима

Репозиторий отслеживает мажорные нововведения оригинальной команды — это личная фича удобства, а не изменение апстрима. Каждое обновление записывает что принёс апстрим в [HISTORY.md](docs/history/HISTORY.md) одной секцией выше остальных; слитый срез апстрима фиксируется SHA апстримного коммита в HISTORY.md (теги форка не используются — теги зарезервированы за доверенными сборками), от этого среза стартует аудит следующего слияния. При аудите пересечение с личной фичей остаётся точкой приоритета личной фичи, а нововведение апстрима не считается потерянным молча: оно либо вошло в ветку, либо осознанно отброшено с записью в HISTORY.md.

## Доверенная сборка Windows-установщика по тегу

Форк CI (`.github/workflows/desktop-windows-fork.yml`) собирает неподписанный `.exe` ТОЛЬКО при пуше тега `main-<version>` — сам тег выражает доверие к коммиту; обычные пуши в `main` сборку не запускают (заготовочные `main-pre-update-*` исключены из триггера явным отрицанием). Релиз attach-ится к тегу-триггеру (`gh release create "$GITHUB_REF_NAME" --prerelease --latest=false`, повтор прогона — `--clobber`), публикация идёт штатным `GITHUB_TOKEN` (`permissions: contents: write`) — личных секретов нет. Теги в форке не копятся: перед пересборкой старого удаляются, шаг публикации зачищает legacy-релизы `desktop-windows-*`.

## Портативный Linux-бандл в релизе

Та же форк-CI по доверенному тегу собирает джоба `linux-portable` архив `deepseek-harness-<version>-linux-x64-portable.tar.gz`: рабочее дерево после полного `pnpm run build` вместе с `node_modules` и переносным Node той же версии, что на runner. На другом Linux-компьютере (glibc x86-64, включая Arch) достаточно распаковать архив и запустить `./run-dsh-web.sh` — пересобирать исходники и ставить pnpm не нужно; Web UI поднимется на `http://127.0.0.1:3080` (порт через `DSH_WEB_PORT`). Архив весит гигабайты (Node 130 МБ + `node_modules` ~2,2 ГБ в сжатом виде), лежит prerelease-ассетом рядом с `.exe`.

## Подписочные провайдеры как отдельные маршруты

Четыре личных маршрута подают подписочные планы вместо списания с API-ключа: `@deepseek-ai/dsh-llm-glm-coding` (`packages/llm/llm-glm-coding`) берёт маршрут `zai` на ключ Coding Plan с закреплённым адресом `https://api.z.ai/api/coding/paas/v4`; `@deepseek-ai/dsh-llm-anthropic-account` (`packages/llm/llm-anthropic-account`) берёт `anthropic` на OAuth-логин Claude Pro/Max; `@deepseek-ai/dsh-llm-openai-codex-account` (`packages/llm/llm-openai-codex-account`) берёт `openai-codex` на логин ChatGPT Plus/Pro (у того маршрута в pi-ai нет ключевой авторизации вовсе); `@deepseek-ai/dsh-llm-kimi-code-account` (`packages/llm/llm-kimi-code-account`) берёт `kimi-coding` на device-code логин Kimi Code с закреплённым адресом `https://api.kimi.com/coding/v1` (pi-ai ведёт этот flow как `Sign in with Kimi Code`; ключевой `KIMI_API_KEY` остаётся у ключ-маршрута pi-ai). Все четыре — отдельные пакеты поверх шва `ctx.piAiProviders.register`, а не дополнения `llm-pi-ai`: эндпоинты запинены в коде (отправить учётный токен на чужой хост нельзя конфигурацией), список моделей наследуется из установленного каталога pi-ai, `models`/`retryPolicy`/`streamIdleTimeoutMs` волатильны. Ключевые id маршрутов — каталожные `zai`/`anthropic`/`openai-codex`/`kimi-coding`: ключ-маршрут того же провайдера, объявленный раньше, замещается, при снятии строки возвращается. Аккаунт-строки не объявляют `apiKeyEnv` — профиль без ссылки на креденциал оставляет авторизацию нативному OAuth-хранилищу pi-ai, тот же логин пишет и logout удаляет. Подключение по умолчанию настроено в базовом бандле `packages/bundle/base/cordis.patch.yml` (зависимости в его `package.json`): строка Coding Plan вмонтирована в каждый профиль на `dsh-base`, а три аккаунт-строки вмонтированы с `disabled: true` — незаключённый план лишь заполнял бы пикер молчащими моделями; включение имеющегося плана — `disabled: false` в профиле, отключение Coding Plan — `disabled: true` (возвращает ключ-маршрут pi-ai). руководство — `docs/user/guide/providers.md` § «Subscription provider routes».
