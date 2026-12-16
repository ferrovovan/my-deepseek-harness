# HISTORY

Хроника обновлений этой ветки: что принёс апстрим между версиями. Личные фичи — в [FEATURES.md](FEATURES.md), процедура слияния — в [UPDATING-GUIDE.md](UPDATING-GUIDE.md).

## 0.2.2-rc.3 → 0.3.0-rc.2 (merge-forward от 2026-12-15, апстрим `5cbf6b8d61`)

Слияние в отдельной worktree (`merge/0.3.0-rc.2`), fast-forward в `main` после зелёных гейтов. Из базы `39163dd30f` пришло 3400 не-мердж-коммита апстрима, отслоено 50 личных коммитов (включая дубликаты саб-мерджей); разрешение — 13 форк-коммитов поверх мерж-коммита `dc9e85c14b` (16 конфликтов). Версия дерева `0.3.0-rc.2`.

Разрешённые точки аудита (по проходам 2026-11-30 / 2026-12-11 / 2026-12-14):
- **Тёплый кеш**: свой код удалён, взята апстримовая Host-synced `recentViews`; лимит 3 — строкой `ui-workspace` в слое `~/.dsh/profiles/web/cordis.patch.yml` (вне гита; бэкап `.bak-pre-rc2`).
- **base-патч**: гарды форка (duplicate-call-block, bash-hygiene, step-budget, retry-budget) сохранены рядами в `packages/bundle/base/cordis.patch.yml`; под `DSH_SNAPSHOT` отключаются `disabled: !!js "!!process.env.DSH_SNAPSHOT"`, живое поведение не меняется; фикстуры снапшотов очищены от следов гардов (`4d3ebb1161`).
- **time-context**: вырезка рядов из шиппенных пресетов сохранена (FEATURES.md); в SDK/Desktop parity зарегистрирована sdk-only дельта (`parity-exceptions.ts`, `8ae9e70c3c`); у `dsh-sdk-preset` убрана зависимость `@deepseek-ai/dsh-time-context` — строк пакета в бандле больше нет.
- **model-selection**: своя реализация удалена, живёт апстримовая `subagent-model-selection-settings`; fork-рендер SidebarRoot принимает новые `responsiveHooks`/`themeHooks` апстрима + бренд-проп.
- **goal**: `defaultMaxGoalRounds: 64` из слоя профиля; sdk-ожидания refreshed под политику форка (`33f305eafa`).
- **CI-гард `ci-workflow`**: требует топ-level `DSH_EXPERIMENTAL_TYPESCRIPT_COMPILER` во всех workflow-файлах — добавлен в личный `desktop-windows-fork.yml`; в `ci-master-platforms` остаётся форк-вилка preflight (skip-with-notice вместо `exit 1` без ключа).

Гейты на merge-дереве: `pnpm install` + build зелёные; `doc-sync` 44 passed / 0 failed; `--dump-config` 426 строк; `test:snapshot` полностью зелёный (28 красных бейзлайна main залечены отключением гардов + очисткой фикстур); `test:expected` 175/176. Полный `pnpm test` — шардированный прогон (3 шарда, `--maxWorkers=3`); из 3448 файлов 25 красных, ни один не мердж-обусловлен: 13 красны и на чистом `main` (проверено панелями на `main`: macos-notarization-proxy, prepare-runtime-patches, account.client, formatBalance, generation, controller.host, lens-panel, checkout-safety, bash-sandbox/sandbox, partial-landlock, session-query-spill, verify-packed-install, ci-master-platforms + creator-plugin-manager e2e); locale-артефакт — `bash --version` на машине печатает «версия» и regex апстрима `GNU bash, version` не матчится (feedback-composition зелёный под `LANG=C.UTF-8`); жёсткий 5-с таймаут апстрима на 13 GiB боксе (tool-worktree loader-composition зелёный при `--testTimeout=60000`, wall 9 с; local-head.host — таймауты под нагрузкой); хостный Node 26.13.0 не проходит engines `^24.22.3 || >=26.13.1` и landlock/bwrap-класс (exec-host ×3, exec-host-ssh, exec-host-ssh-config, sandbox-policy-git — на `main` пакетов нет). Обновить Node на машине — пост-мердж задача.

CI-сборка `.exe`/portable на теге `main-0.3.0-rc.2` починена двумя фиксами после первых красных прогонов: `57cbac849d` — флаг `/D_SILENCE_EXPERIMENTAL_COROUTINE_DEPRECATION_WARNINGS` для app-cast-хелпера (MSVC 14.52 на windows-2025 перевёл деприкацию `<experimental/coroutine>` из WinRT-заголовков в error STL1011; задевает любой свежий Windows-пакет, не только форк); `e0a914a7f7` — версии четырёх личных guard-пакетов (`bash-hygiene`, `duplicate-call-block`, `retry-budget`, `step-budget`) подняты 0.2.2-rc.3 → 0.3.0-rc.2, гейт `pack-local-packages` (`scripts/release/families.ts verifyVersions`) требует единую версию dsh-семьи. Итог — релиз `main-0.3.0-rc.2`: win-x64 `.exe` (337 МБ, неподписанный) + linux-x64 portable `.tar.gz` (1,05 ГБ), прогон 20 зелёный.

## Аудит апстрима 0.2.2-rc.3 → 0.2.3-alpha.3 (проход от 2026-11-30, слияние ещё не выполнено)

Подготовка к будущему merge-forward: история апстрима за пять релизов разобрана заранее, чтобы к выходу `v0.2.3-rc` оставалось лишь сверить дельту. Срезы: `rc.3→rc.4` (8 комм., 17.11), `rc.4→rc.5` (5, 18.11), `rc.5→alpha.1` (2343, 22.11), `alpha.1→alpha.2` (5, 22.11), `alpha.2→alpha.3` (1150, 28.11; вершина `841f76d3c5`). Вершина main на момент прохода `7f52e9bf52`, база `39163dd30f` (rc.3). Пересечения личными файлами форка (135 файлов вилки): rc.4 — 2, rc.5 — 5, alpha.1 — 34, alpha.2 — 6, alpha.3 — 23. Папки upgrade-guide апстрима отстают от релизов: содержательные гайды alpha.2 и alpha.3 лежат в папке `v0.2.3-alpha.2/` — при аудите группировать по диапазону коммитов, а не по папке. `SESSION_FORMAT_VERSION` на всей линии = 4, дефолтный JSONL-профиль форка совместим во всех срезах.

### rc.4 (8 комм.)

`feat(llm-deepseek)`: переключатель `safetyCheck` для content-safety review, запрос проверки всегда, отказ без запроса ревью (`15762ff`, `e68c033`). `fix(liveshare)` — tunnel worker в Electron Node mode хоста. Гайды: `forge-rate-limited-failure` (у `ForgeFailure['code']` добавился `'rate-limited'` — личный код его не перечисляет, безопасно); `web-search-deepseek-model-default` (база апстрима больше не пинит `web.searchProvider` — выбор по маршруту модели, в меню настроек появился «Automatic»; наш пин остаётся активным, см. alpha.1); `workspace-write-boundary-follows-root` (граница sandbox идёт за рабочей директорией сессии, а не за исходным проектом: worktree-сессия больше не пишет исходный проект, git-команды в worktree требуют linked-worktree grant).

### rc.5 (5 комм.)

По сути релиз-обёртка: `feat/web-search-deepseek-model-default` (см. rc.4) + тест-клок liveshare. Из 14 гайдов папки для форка заметны: `list-agents-capacity` (`list_agents` возвращает `{capacity, agents}` вместо массива — плагинов форка не касается), `office-single-skill` (office-docx/pptx/xlsx удалены, один skill `office` с inline-гайдами), `personalized-recommendations-bundle-retired` (optional-бандл удалён, rows в Web-композиции под переключателем настроек), `ptc-default-scoped-repl` (Node PTC по умолчанию scoped REPL), `session-query-inspect-session-removed` (`ctx.sessionQuery.inspectSession` удалён), `system-prompt-integrations` (потребители system-message аккумулируют секции). В `packages/bundle/base/cordis.patch.yml` апстрим переписал комментарий web-блока и убрал `searchProvider: deepseek-search-api` — это тот блок, куда вилка форка вписывает свои guard-ряды (см. alpha.1, высокий конфликт).

### alpha.1 (2343 комм., breaking ×4)

- **Node floor `^24.22.3 || >=26.13.1`** (гайд node-24-22-3, security undici): узел машины **26.13.0 не проходит** — не хватает одного патча; обновить Node на машине и в переносном рантайме linux-portable бандла, поднять `node-version` в CI/e2e.yml при сборке.
- **Новая обязательная base-строка `deepseek-auth`** (+`cli-account`, +`upstream-skills`; удалена `tool-working-directory`) — DeepSeek-провайдеры берут ключ/аккаунт на каждый запрос. Проверка после мержа: `dsh --profile web --dump-config`.
- **PTC: Python удалён целиком** (`refactor(ptc)!`) — TS-only. Личные конфиги со старыми рядами `tool-executor-*`/`applyPatch: false` мигрируются пост-мердж (см. alpha.2/3).
- **SQLite-провайдер сессий как вторая опция** (`feat(session)!`): STRICT-таблицы, frames, JSONL импортируется при первом открытии без удаления оригиналов; **шиппенные профили остаются на JSONL**, downgrade отсутствует. На alpha.1 схема v1, на alpha.3 — v3 (см. ниже).
- **Worktree**: `create_worktree` слит в `enter_worktree({name?,from?})` (`feat(worktree)!`) — прогрепать личные скиллы/кодексы.
- **CUA без пресета получает `cua_run_code`** (`feat(cua)!`); Windows-ветка CUA (~200 комм. всего потока).
- Forge: GitLab-MR, status-бейджи; волна IM-коннекторов (feishu/wecom/dingtalk/tencent-meeting).
- **`d72d80bea7`** вернул общий лимит конкурентности субагентов; серия brand-сабпутей → `brandString` — прогрепать личные пакеты на `dsh-*/brand`.

### alpha.2 (5 комм. релизной обёртки, но 488 файлов)

Сам срез — node floor + вендор-миноры (cordis 4.2.0-alpha.1 и др.), гайды — только `node-24-22-3` и правки старых. Но по диапазону коммитов сюда попадают объёмные темы, разбирать которые надо вместе с alpha.3: `react-19-client-runtime`, `tool-registry-roots`, `sqlite-event-rows` (SCHEMA v1→3), `time-context-reminder`, `apply-patch-default-on`, `bundle-row-package-selection` (#9038), office→`document_*`, IM как experimental-бандл. Ломает личные ссылки на `@deepseek-ai/dsh-tool-executor-native` в тестах гардов, goal/subagent и `apps/cli/config/examples/ptc.yml` — пост-мердж миграция обязательна.

### alpha.3 (1150 комм., breaking ×7)

- **SQLite: строка на событие** + производные таблицы model calls/tool calls/compactions; SCHEMA 1→3 в одной транзакции (~4 с/100 МБ), `frameEvents` удалён, `recovery: replace|report`, лок БД → `SESSION_STORAGE_LOCKED` на всех платформах, `coldAfterDays: 30`. Дефолтный профиль форка не затронут.
- **Реестры инструментов**: `tool-executor-native/ptc` → `tool-registry-native/ptc`, `setExecutor` → `setRoot`, `TOOL_EXECUTOR_UNAVAILABLE` → `TOOL_REGISTRY_UNAVAILABLE`, `register(tool,{when})` удалён.
- **DOM-корни слотов рендерера** (`list-item-roots`, `factory-content-roots`, `hoc-slot-children-outlet`, scoped styles): корни с `display: contents` ломают `>`, `:first-child`, `:empty` в CSS/тестах клиентских плагинов.
- **React 19** + три client-пакета как immediate dynamic plugins, subpath `/client` в импортах.
- **time-context-reminder**: пакет жив, ряды в пресетах живы → **вырезка форка из standard/ptc/cordis остаётся нужной**; формат записи сменился (`user/message`, `source.kind:'time-context'`, `<system-reminder>`-рамка) — literal-матчинг текста переводить на `source.kind` + `source.sections[0].text` (касается личных e2e).
- **app-boot #9038**: ряды, вставленные бандлом, грузятся из пакета бандла; на наши репозиторные patch-строки не влияет (проверка — dump-config); опасен только если вторая копия пакета кладётся в `$DSH_HOME/profiles/*/node_modules` — такой копии нет.
- Environment handle API, office→`document_*`, desktop-channel-convergence (settings.json v1, stable-by-default), `workspace-changes.timeoutMs` 30 с → 3 с, `INVALID_TOOL_ARGUMENTS` (retryable) вместо MALFORMED_RESPONSE.

### Точки аудита личных фич (сводный приоритет при merge-forward)

1. **ui-workspace warm-reopen — решение принято (Мастер, 2026-11-30).** Апстрим сделал свой механизм: `recentViews`, Host-настройка `recentViewLimit` (default 10, SyncedConfig), `recent-views.ts`, переписанный `navigation.ts` (наша вилка `recentMain`/`recentSessionsRetained` вымывается). **Брать компромисс: забрать апстримов `RecentSessionViews` целиком, удалить свой warm-код (методы `warm*` и параметр `warmSessionLimit` из конструктора), а лимит выставить 3 настройкой/патчем профиля через Host-synced `recentViewLimit`** — дефолт апстрима не править, своей вилки не оставлять. После мержа обновить секцию FEATURES.md (механизм апстрима, лимит 3 из настроек). Конструктор навигации задевают обе правки (`warmSessionLimit` против `atSeq/placeFork/recentViewLimit`) — шить вручную вместе со снапшот-тестом.
2. **`packages/bundle/base/cordis.patch.yml` + package.json — высокая плотность конфликта.** Принять апстримов переписанный web-блок (без пина searchProvider) и новый config `repeat-tool-reminder` (`exclude`, `restartCountAfter` — частично дублирует наш `duplicate-call-block`, оставить наш как более строгий, сверить после мержа); вернуть guard-ряды, сохранив порядок `retry-budget` строго до `llm-retry` (waterfall); добавить апстримные `deepseek-auth`, `agent-preset-registry`, `cli-account`, `upstream-skills`; переименовать registry-ряды.
3. **`model-selection.ts` — вилка становится лишней.** Апстрим реализовал наше намерение (SubagentError-коды `MODEL_ROUTE_NOT_ALLOWED` и т. д.) и перезаписал те же функции; финальная форма апстрима — 4 аргумента без `routeDiscoveryVisible`, с внутренним `ROUTE_DISCOVERY_HINT`. Взять апстрим целиком, при необходимости вложить наш текст «разрешённые маршруты» в сообщение; обновить тест и call-sites.
4. **Presets standard/ptc/cordis ×3**: после мержа заново вырезать `time-context` (ряды живы в a3), принять апстримные `tool-document`, `tool-registry-ptc`, удаление `applyPatch`-блоков; в ptc не потерять двойную проверку `customSkillDirs`/plugin-manager.
5. **SidebarRoot.tsx + sidebar-root.client.spec.tsx + снапшот**: апстрим переписал pointer-логику и добавил `animating`/`data-sidebar-animating`, subpath-импорты; brand-правка (`t('brand.localBuild')`) механически переносится, тест с `DSH_CLIENT_TITLE` сохраняется, снапшоты перегенерировать (не мержить руками). Локали `brand.localBuild` срез не трогает — вилка бренда цела.
6. **goal**: `defaultMaxGoalRounds` апстрим не трогал (256) — наша 64 мерджится чисто; снапшоты goal апстрим регенерировал — перегенерить после мержа; `GOAL_STATE_CORRUPT`/`brandString` конвергированы.
7. **tsconfig.base.json / tsconfig.host.json**: принять апстрим, реинсертировать 4 guard-пути и guard-references + `session-reading.e2e.ts` (апстрим завёл свои e2e на наши личные тесты — убрать дубли include).
8. **docs/config-catalog.md/.zh.md**: принять апстрим и перегенерировать генератором — блоки гардов восстановятся из исходников. AGENTS.md — вилка в своей секции; manifest-бюджет 2140 + запас.
9. **e2e/снапшоты**: `built-boot.expected.e2e.ts` и `schedule-after.e2e.ts` перегенерировать (overlay time-context переписать с нуля), `test:snapshot` прогнать целиком.
10. **Пост-мердж миграция**: `tool-executor-*` → `tool-registry-*` и `applyPatch` в личных конфигах/тестах; `dsh-*/brand` → `brandString` в личных пакетах; `pnpm install`; retry-budget × новый INVALID_TOOL_ARGUMENTS — убедиться, что лимит 2 не удваивается; `typecheck`, `doc-sync`, `--dump-config`.

### Порядок слияния (копия в UPDATING-GUIDE при старте)

Полный диф `39163dd30f..v0.2.3-rc` одним merge-forward (не по кускам); оптовые принятия (pnpm-lock, docs-генерации, locales кроме brand); ручные точки 1–9 выше по списку; гейты: build 8/8, test:expected/snapshot перегенерацией, `--dump-config`, live-проверка web_search (наш пин local-bing не должен пострадать от переписки web-блока на Automatic).

## Аудит апстрима 0.2.3-alpha.3 → 0.3.0-alpha.1 (хвост, проход от 2026-12-11)

Master форка обновлён до `741a7ae1a5` = апстрим **0.3.0-alpha.1** (тег 11.12, вершина master). Стабильных тегов 0.2.3/0.3.0 у апстрима нет — master есть альфа-линия. Хвост после первого аудита: **1481 коммит** (alpha.3→alpha.4 — 737, 05.12; alpha.4→0.3.0-alpha.1 — 744, 11.12), 6045 файлов. Весь диф main→master теперь 4384 коммита. Пересечение хвоста с вилкой — те же 30 файлов, новых личных зон не появилось; якоря предыдущего аудита проверены на вершине: `recentViews` жив (решение №1 в силе), `time-context` по-прежнему в трёх пресетах (вырезка нужна), `SESSION_FORMAT_VERSION = 4` (данные совместимы), Node floor прежний `^24.22.3 || >=26.13.1`. Гайды хвоста: 22 в папке `v0.2.3-alpha.4/` + 22 дописанных в папку `v0.2.3-alpha.3/` — все прочитаны; папки `v0.3.0/` нет (гайды отстают от релиза, группировать по диапазону).

### Мажорные темы хвоста

- **Сессии разрезаны на три пакета** — крупнейший рефакторинг хвоста: данные сессий в новый `@deepseek-ai/dsh-session-data` (`ctx.sessionData` создаёт/открывает/форкает; `ArraySessionData` связан с создавшим его сервисом, `98f53594c9`, `3a4ed55af7`); `@deepseek-ai/dsh-session` больше не плагин — композиции монтируют `@deepseek-ai/dsh-session-store` (гайд session-store-package); State Map переехал в session-data, `evaluateState` удалён (session-state-map). Проекции: публикация кадра на событие с watermark (session-projection-publication), упавший юнит не ломает чтения (`meta`/`error`).
- **exec-host** (`refactor(exec-host)!` `c753c36ca1`): «tool execution environment» переименован в execution host во всём — пакеты, Cordis-сервисы, **персистированное поле `workspace-root/change`**, путь SSH-демона по умолчанию; SSH-хосты получают managed Node (exec-host-ssh-node-runtime), wire protocol 1.0 (environment-protocol-1), bootstrap-настройки ripgrep под `bootstrap` (`838adce48d`). Ключи настроек и patch-строки с `environment` переименовывать при мерже.
- **agent-loop: декларативный config удалён** (`refactor(agent-loop)!` `e98d408df1`): `config.agents` больше не принимается, агенты создаются/возобновляются через `ctx.agents` (agent-creation-registry, declarative-agent-config).
- **subagent: continuable providers** (`refactor(subagent)!` `c79555ed73`): провайдеры объявляют `continuable` на месте вместо `prepareContinuable()`, менеджер сам выбирает наследуемую историю ребёнка; `ToolExecutionInput.parent` — объект (tool-call-parent).
- **working-directory разрезан**: рядовой `dsh-working-directory` больше не добавляет строку cwd в запросы модели — для этого новый `dsh-working-directory-context` (новая строка в base). Поведение рабочего каталога форка проверять с учётом разделения.
- pi-ai 1.9.0: каталог теряет 22 model ID (в т. ч. три на каждом Qwen Token Plan standard маршруте) — проверить личные настройки маршрутов; форковый тест `convert.spec.ts` в пересечении.
- Прочее заметное: session-panel activities API переименован/перетипизирован (`sessionPanelActivities`); сессия без записанного пресета теперь записывает его при первом ходе (unrecorded-session-preset — пересекается с нашей политикой вырезки time-context из пресетов: headless one-shot откажется принимать такую сессию); PTC bootstrap protocol 6; session-panel-indicator удалён; models Remote namespace; app-cast 15 fps; CUA Windows уступает пользовательский ввод.

### Точки аудита хвоста (поверх первого аудита)

- **Пресеты standard/ptc/cordis хвост не трогал** — район вырезки time-context стабилен с alpha.3, конфликтов добавилось только в base (`+working-directory-context` строка).
- **base/cordis.patch.yml**: +`working-directory-context` ряд; guard-район (retry-budget/duplicate-call-block/bash-hygiene) хвостом не тронут; переименование environment→exec-host пройтись по всем рядам и deps.
- **goal-тесты переписаны апстримом** (goal.spec.ts +103/−61, command-goal +13): наша вилка 64 в src не тронута (дефолт апстрима по-прежнему 256), но тесты-ожидания мержить вручную, снапшоты регенерировать.
- **ui-workspace navigation.ts**: хвост добавил всего +14 строк, решение №1 (recentViews + Host-synced лимит 3) не устарело.
- **tsconfig.host**: guard-references хвостом не тронуты (0 пересечений).
- **llm-pi-ai**: апстрим правил `stream.ts`/`convert.spec.ts` — наш добавленный тест конверсии мержить вручную; каталог pi-ai 1.9 проверить на используемые маршруты.

### Тактика (решение Мастера от 2026-12-11: только аудит, мерж позже)

Мержить одним merge-forward `39163dd30f → dsh-v0.3.0-rc` (когда выйдет) или `→ dsh-v0.3.0-alpha.1` по явному решению, в отдельной worktree; порядок разрешения — список из первого аудита (10 точек), хвост добавляет: environment→exec-host в рядах/ключах, +working-directory-context, goal-тесты вручную, pi-ai маршруты. Ожидание «стабильного 0.3.0» удорожает дифф примерно на 1500 коммитов в неделю; апстрим стабильных тегов не выпускал с rc-линии.

## Аудит апстрима 0.3.0-alpha.1 → 0.3.0-rc.2 (хвост rc, проход от 2026-12-14)

Вышли `dsh-v0.3.0-rc.1` (12.12) и `rc.2` (14.12, вершина master `5cbf6b8d61`). Хвост rc мал: **89 коммитов** (feat 8 / fix 15), один breaking — `3b13fbfb3b refactor(experimental)!` удалён `dsh-client-ui-rewind` (сервис `ctx.rewind`, Remote `rewind`, отзыв отправленного сообщения); в вилке форка не используется. Гайды: 6 (rewind-removed, cua-bundle-retired, cua-native-cleanup, agent-testing-register, pi-ai-1-10-model-catalog, pi-image-dimensions) — все прочитаны.

- **CUA: optional-бандл уходит в профильную настройку** (rc.1 cua-bundle-retired, rc.2 native cleanup, пакет переехал из experimental в `packages/computer-use/cua`). Личный `scripts/optional-bundles.spec.ts` ссылается на удалённый `@deepseek-ai/dsh-cua-bundle` (строка platforms) — принять апстримов переписанный spec (−27 строк), свою часть STANDALONE (`dsh-cua-mcp`) сохранить.
- **pi-ai 1.10**: ещё −39 model ID, три модели без reasoning levels; изображения по умолчанию 2000 px. Сверить используемые маршруты при мерже.
- Тест-гард: `AgentRegistry.register()` в тестах → `registerTestAgent` из `dsh-agent-loop-testkit` — задевает тесты личных пакетов, миграция пост-мердж.
- Пересечение rc-хвоста с вилкой — 21 файл, содержательных конфликтов добавили только `optional-bundles.spec.ts` (cua) и генерируемые (config-catalog, doc-budgets manifest, pnpm-lock).
- Engines прежнее (`^24.22.3 || >=26.13.1`). Полный диф main→rc.2 — 4473 коммита.

**Мишень мержа: `dsh-v0.3.0-rc.2`.** Порядок разрешения — 10 точек первого аудита + пометки хвоста (exec-host, working-directory-context, goal-тесты, pi-ai, cua spec).

## Форк-CI: Windows-установщик с личным брендом (2026-11-18, `d0386ad2` → `eb3ca86f`)

Воркфлоу `.github/workflows/desktop-windows-fork.yml`: c 2026-11-18 сборка запускается только тегом `main-<version>` (доверенный коммит), раньше — любым пушем в `main`; на hosted `windows-2025` собирается неподписанный NSIS-установщик (`pnpm run package:desktop:win:x64:unsigned`), бренд `DSH_CLIENT_TITLE=Featured DSH` печётся наравне с локальной Linux-сборкой. VS Build Tools на `windows-2025` есть — `--check` проходит; апстримный `windows-package.yml` не пригоден (self-hosted лейбл `dsh-win-package-trial` и EV-подпись). Зелёный прогон: 44344750233, артефакт ~310 МБ.

Три истинные причины падений по порядку, каждая открывала следующую после починки; до зелёного — шесть прогонов (последняя причина стреляла дважды: до и после неудачной попытки shim-а). Позже добавились ещё две — публикация релиза и локализация бренда, описаны ниже:

1. **`tsc` host-агрегата** (`731ac046`): guard-тесты форка (`5cffdcd4`) никогда не компилировались полным агрегатом — неиспользуемые параметры и `isError: boolean | undefined`. Репродукция локально невозможна (полный `tsc -p tsconfig.host.json` съедает >2 ГБ), источник истины — аннотации CI.
2. **Единство семейства `dsh`** (`822c2940`): `DshFamily.verifyVersions` требует одну версию у всех `packages/*/*` и `apps/*`; личные гарды остались на `0.2.2-rc.1` после merge-forward. Гейт `verify-version-sync` такой рассинхрон не ловит, поэтому версии новых личных пакетов поднимают до корневой вручную.
3. **GNU tar vs bsdtar** (`eb3ca86f`): под `shell: bash` в PATH раньше системного GNU tar из Git-for-Windows; `tar -xOzf D:\a\...` принимает `D:` за remote host:path («Cannot connect to D:»). Апстрим этого не видит: его packaging-джобы идут под pwsh, где `tar` — системный bsdtar. Репозиторийный идиом — tar с `basename` и `cwd` рядом с tarball (`scripts/release/tarball.ts`); `prepare-package-set.ts` его миновал. Попытка shim-шагом подменить bsdtar через `GITHUB_PATH` (`4ec3f441`, отменён) не сработала: упаковщик пересобирает окружение стадий — починка должна быть в коде, не в PATH.

Приём диагностики без прав на логи: логи джоба анонимно 403, аннотации check-run публичны — шаг `if: failure()` печатает `::error::` с хвостами `events.jsonl`/`stderr.log` упаковочного журнала `apps/desktop/.desktop-build/packaging-runs/<timestamp>/` (оставлен в воркфлоу на постоянной основе).

Публикация релиза (`0b2a59cf`) — шаг с `GITHUB_TOKEN` и `permissions: contents: write`: тег `desktop-windows-<version>`, `--prerelease --latest=false`, повторная сборка той же версии — `gh release upload --clobber`. Первый же прогон зелёный: релиз `desktop-windows-0.2.2-rc.3` с ассетом `.exe` 325 МБ.

Локализация бренда: название продукта живёт в официальном пуле локалей — значения `brand.localBuild` в `packages/client/locale/src/locales/*.ts` (`Featured DSH` / `Изменённый DSH` / `定制 DSH`); локаль выбирает апстримный locale-плагин, код компонентов не тронут. Ранний вариант через рантайм-селектор `localizedBrandTitle` и переменные `DSH_CLIENT_TITLE_RU`/`_ZH` отменён (`3ee6dbed`): он дублировал механизм локализации и перекрывал словарь запечённой строкой. Четвёртая причина падения форк-CI (`a2247c17`): новый devDependency в `ui-layout` без обновления `pnpm-lock.yaml` — `pnpm install --frozen-lockfile` отклоняет рассинхрон; при любой правке `package.json` гонять `pnpm install --lockfile-only` и коммитить блокировку вместе.

## 0.2.2-rc.1 → 0.2.2-rc.3 (merge-forward от 2026-11-17, апстрим `39163dd3`)

База ветки — апстрим `fcc0ad4` (0.2.2-rc.1). Влита вершина `39163dd3` (1371 коммит, 5645 файлов). Аудированы 32 точки пересечения с личными фичами; все фичи проверены после слияния (test:gui-спекты фич, ci-workflow 74/74, гарды 30/30, presets 53/53, полная сборка 8/8 гейтов).

### Точки аудита и разрешения

- **e2e.yml**: апстрим добавил bubblewrap-cache и ужесточил Preflight до `exit 1`; вилка «skip без ключа» сохранена (ключа DEEPSEEK_API_KEY_EXTERNAL нет и не будет), кеш апстрима взят.
- **ui-workspace README (md/zh)**: сохранён абзац Warm reopen (тёплый кеш из FEATURES.md); формулировка доступа Ungrouped взята из апстрима; дигесты i18n перегенерированы.
- **model-selection**: сообщение вилки со списком разрешённых маршрутов переведено на новый `SubagentError('MODEL_ROUTE_NOT_ALLOWED')` апстрима; тест проверяет обе части.
- **goal**: апстрим не трогал `defaultMaxGoalRounds` — лимит 64 цел.
- **presets**: апстрим не трогал dsh-time-context — вырезка цела; новые апстримные строки (tool-office, interrupt:false, customSkillDirs) приняты.
- **SidebarRoot (brandTitle)**, ** cordis.patch.yml гардов**, **tsconfig-агрегаты**, **AGENTS.md/FEATURES.md/start.sh/UPDATE.md** — вилка целая.

## 0.2.1-rc.3 → 0.2.2-rc.1 (merge-forward от 2026-11-05, апстрим `fcc0ad46`)

База ветки — апстрим `22ddee37` (0.2.1-rc.3, 2026-10-23). Влита вершина `fcc0ad4` (0.2.2-rc.1, 2026-11-04): 1914 коммитов, 5252 изменённых файла.

Релизная линия апстрима в этом окне: 0.2.1-rc.4 (26.10) → 0.2.2-alpha.1 (28.10) → 0.2.1-rc.5 (29.10) → 0.2.2-alpha.3 (03.11) → 0.2.2-rc.1 (04.11).

### Мажорные нововведения апстрима

**LiveShare — совместный просмотр сессии DSH.** Новый подсистемный пакет `experimental/liveshare`: хост, viewer и клиентские поверхности расшаривания сессии коллеге; протокол и surface-каталог задокументированы (`docs/subsystems/liveshare.md`).

**Forge — панель change request и worktree-сессии.** Новый subsystem `forge`: просмотр change request, worktree-сессии, список forge-сессий, интеграция с GitHub (`forge-github`), единый плагин-вход для ревью и worktree; карточки изменений и панель — `experimental/client-ui-forge` (`docs/subsystems/forge.md`).

**Agent Teams переработаны.** teammate теперь subagent: командная доступность выбирается на сессию, коммуникация — через subagent-tool поверх всего дерева агентов, inbox-доска задач. Экспериментальные пакеты `agent-team*`/`tool-agent-team` удалены; клиентская часть переехала в `client/ui-agent-team`.

**Менеджер MCP-серверов.** Новый `mcp/mcp-manager`: серверами управляют из страницы настроек, а не только из cordis.yml.

**Computer Use (CUA) собран в optional-бандл.** Согласие на приложение хранят в профиле, добавлены bundle-id-согласие, разделяемый нативный хелпер, dev-подпись; бандл стал on-demand с platform-метаданными (это решение апстрим затем пересмотрел обратно на optional — слитый срез содержит финальный вариант).

**apply_patch для правки файлов.** Новый `fs/fs-patch` + `tool-fs`: аргумент `input` как в Codex, поставка включённой в web-стандартном пресете, observation policy по умолчанию выключена, guard для запуска без policy.

**Снапшоты сессий и пассивные подписки.** Транспорт истории переделан: session snapshot + passive subscription + веб-агрегация (`2026-10-21-session-history-stream-and-snapshot`). На этом механизме работает тёплый кеш закрытых чатов из FEATURES.md — при следующих слияниях проверять его в первую очередь.

**Планировщик.** Standalone schedules: задачи живут отдельно от сессий, интегрированы в WebUI, создание и редактирование объединены, правила хранятся по-новому.

**Контекстные меню.** Новый `client/ui-context-menu` + расширяемый вклад действий (`contextMenus.register`) для сессий, workspace и файлов; `client/ui-file-actions`.

**Провайдеры веб-поиска и fetchа.** Страница настроек разделяет выбор Search и Fetch; Search по умолчанию — DeepSeek Search API.

**Прочее заметное.** Desktop: переключение update-каналов из настроек, staged rollout при публикации, сборка Intel Mac. Клиент: перезапуск после упавших optional-плагинов, восстановление плавающих окон у края экрана, состояние дерева workspace на каждую панель, значки моделей в списке. PTC: evaluation и retention скриптов, сохранение прерываний. SDK: нативные plan/goal/permission/compact-команды через unified query.

### Сломанные изменения апстрима, затронувшие ветку

- Переименование experimental-пакетов без префикса `dsh-experimental-*` (2026-11-04): манифесты и импорты обновлены слиянием.
- Удаление `experimental/agent-team*`: ветка держала старые файлы — подтверждено удаление при аудите.
- `apps/cli` вернул зависимость `cua-bundle` (апстрим откатил on-demand-вариант); веточный `bundles.ts` из squash-снапшота возвращён к финальному варианту апстрима.
- `SESSION_FORMAT_VERSION` остался 4 — старые сессии совместимы.

## Как вести дальше

Следующее обновление: `git log upstream-<последний-тег>..origin/master --no-merges` как отправная точка аудита, новый тег `upstream-<версия>`, запись в этом файле одной секцией выше остальных.
