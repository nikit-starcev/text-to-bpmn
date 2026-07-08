# BPMN Process Generator Skill

Этот навык генерирует описание BPMN-процесса на DSL-языке, готовое для визуализации в BPMN Generator.

## Требования к окружению

Перед генерацией убедись, что проект установлен. Если нет — выполни установку:

### Linux (Ubuntu/Debian)
```bash
# Установка Node.js
sudo apt update && sudo apt install -y nodejs npm

# Клонирование и установка зависимостей
git clone https://github.com/nikit-starcev/text-to-bpmn.git /home/user/LLM/text-to-bpmn
cd /home/user/LLM/text-to-bpmn/app
npm install

# Установка навыка
mkdir -p ~/.config/opencode/skills/bpmn_generator
cp ../skill/SKILL.md ~/.config/opencode/skills/bpmn_generator/SKILL.md
```

### macOS
```bash
# Установка Node.js (через brew или nvm)
brew install node

# Клонирование и установка зависимостей
git clone https://github.com/nikit-starcev/text-to-bpmn.git ~/text-to-bpmn
cd ~/text-to-bpmn/app
npm install

# Установка навыка
mkdir -p ~/.config/opencode/skills/bpmn_generator
cp ../skill/SKILL.md ~/.config/opencode/skills/bpmn_generator/SKILL.md
```

### Windows (PowerShell)
```powershell
# Установка Node.js: скачай с https://nodejs.org (LTS), запусти установщик

# Клонирование и установка зависимостей
git clone https://github.com/nikit-starcev/text-to-bpmn.git $env:USERPROFILE\text-to-bpmn
cd $env:USERPROFILE\text-to-bpmn\app
npm install

# Установка навыка
New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\.config\opencode\skills\bpmn_generator"
Copy-Item ..\skill\SKILL.md "$env:USERPROFILE\.config\opencode\skills\bpmn_generator\SKILL.md"
```

### Проверка установки
```bash
node -v   # должно быть >= 18
npm -v    # должно быть >= 9
```

Проект должен находиться в известном пути. После установки можно запускать сервер:
```bash
cd <project_root>/app && npm run dev -- --host &
```

## Когда использовать

Используй когда пользователь просит:
- «Нарисуй бизнес-процесс...»
- «Создай BPMN диаграмму для...»
- «Опиши процесс... в нотации BPMN»
- «Смоделируй workflow...»
- Любой запрос на визуализацию процесса/воркфлоу

## DSL синтаксис (кратко)

```
BPMN
name "Название диаграммы"
  pool "Название" as poolId (x, y)
    lane "Название" as laneId
      типЭлемента "Подпись" as elementId (x, y)
  flow источник -> цель: "условие"
  message источник --> цель: "текст"
  dataObject "Название" as id (x, y)
  dataStore "Название" as id (x, y)
  textAnnotation "Текст" as id (x, y) associatedWith elementId
```

### Типы элементов

**События:** `startEvent`, `endEvent`, `intermediateCatchEvent`, `intermediateThrowEvent`, `boundaryEvent`

**Задачи:** `task`, `userTask`, `serviceTask`, `sendTask`, `receiveTask`, `scriptTask`, `manualTask`, `businessRuleTask`, `callActivity`, `subProcess`

**Шлюзы:** `exclusiveGateway`, `inclusiveGateway`, `parallelGateway`, `eventBasedGateway`, `complexGateway`

## Правила моделирования BPMN (OMG BPMN 2.0 Best Practices)

### Именование
| Элемент | Правило | Пример |
|---------|---------|--------|
| Pool | Существительное (роль/организация) | "Отдел продаж", "Customer" |
| Lane | Существительное (под-роль) | "Менеджер", "Accountant" |
| Event | Существительное + причастие | "Заказ получен", "Invoice Received" |
| Task/Activity | Глагол + существительное | "Проверить заказ", "Approve Request" |
| Gateway | Вопрос | "Заказ валиден?", "Amount > 1000?" |
| Flow label | Краткий ответ | "да", "нет", "approved" |

### Структурные правила
1. **Каждый процесс** должен иметь минимум один startEvent и один endEvent
2. **Шлюзы-развилки** требуют либо шлюза-сборки, либо endEvent для каждой ветки
3. **Sequence Flow** НЕ пересекает границы пулов — между пулами ТОЛЬКО message flow
4. **Исключающий шлюз (XOR):** каждая ветка ОБЯЗАТЕЛЬНО подписана условием
5. **Параллельный шлюз (AND):** используется когда задачи могут выполняться одновременно
6. **Включающий шлюз (OR):** одна или несколько веток могут быть активны
7. **Поток слева направо** — стандартное направление чтения диаграммы
8. **Избегать пересечения** линий потоков

### Критические правила валидации (несоблюдение ломает импорт в bpmn-js)
1. **message flow ТОЛЬКО между элементами разных пулов.** `message` НЕЛЬЗЯ направлять на `dataObject`, `dataStore` или элементы того же пула
2. **dataObject/dataStore — только на верхнем уровне** (с тем же отступом, что и `pool`), НЕ внутри lane
3. **Имена задач без спецсимволов** — избегай кавычек «», используй обычные скобки и тире
4. **Все id элементов уникальны** в пределах всего документа

### Когда что использовать

| Ситуация | Элемент |
|----------|---------|
| Начало процесса | `startEvent` |
| Конец процесса | `endEvent` |
| Действие выполняет человек | `userTask` |
| Действие выполняет система/сервис | `serviceTask` |
| Отправка сообщения | `sendTask` |
| Ожидание сообщения | `receiveTask` / `intermediateCatchEvent` |
| Выполнение скрипта | `scriptTask` |
| Ручное действие (вне системы) | `manualTask` |
| Проверка бизнес-правила | `businessRuleTask` |
| Вызов другого процесса | `callActivity` |
| Вложенный процесс | `subProcess` |
| Только один путь (if/else) | `exclusiveGateway` |
| Несколько путей одновременно | `parallelGateway` |
| Один или несколько путей | `inclusiveGateway` |
| Ожидание события (таймер, сообщение) | `intermediateCatchEvent` |
| Генерация события | `intermediateThrowEvent` |
| Обработка исключения/ошибки у задачи | `boundaryEvent` |
| Связь между пулами | `message` (`-->`) |
| Входной/выходной документ | `dataObject` |
| База данных/хранилище | `dataStore` |
| Пояснение/комментарий к элементу | `textAnnotation` |

### Размеры элементов (для расчёта координат)
- События: 36×36 px
- Задачи: 100×80 px
- Шлюзы: 50×50 px
- Подпроцесс: 300×200 px

### Шаблоны позиционирования
- **Горизонтальный шаг** между элементами: 180–200 px по x
- **Вертикальный шаг** для веток в одной дорожке: 130–160 px по y
- **Отступ дорожек** друг от друга: 120–150 px по y
- **Отступ пула слева**: 50–100 px
- **Отступ пула сверху**: 50–80 px
- **Первый элемент в дорожке**: x ≈ 150 px от левого края пула

## Процесс генерации

1. Проанализируй описание процесса от пользователя
2. **Выдели участников (pools)** — это разные системы, роли или отделы. Каждый, кто выполняет действия, получает свой pool
3. **Выдели роли (lanes)** внутри каждого pool — если у участника несколько ролей
4. Определи последовательность действий (tasks), точек принятия решений (gateways), событий (events)
5. Назначь правильные типы элементов BPMN согласно таблице выше
6. Рассчитай координаты, следуя шаблонам позиционирования
7. Проверь выполнение структурных правил (особенно критические правила валидации)
8. Сохрани DSL в файл `.bpmn`
9. Запусти dev-сервер приложения и открой браузер с авто-загрузкой (см. ниже)

### Важно: как разбирать описание процесса

- Нумерованные списки (1., 2., 3.) — это шаги процесса, идущие последовательно
- Подпункты (а., b., с.) — это вложенные действия внутри шага
- Если подпункты содержат условия («если... то... иначе...») — ставь `exclusiveGateway`
- Если подпункты выполняются одновременно — ставь `parallelGateway`
- Если шаг ссылается на другой процесс или систему — это message flow между пулами
- Циклы («сверяет, если не совпадают → помечает на изменение») — это поток обратно к предыдущему шагу через gateway

### Типовые шаблоны

**Условие (if/else):**
```
действие -> gateway
gateway -> действие_да: "да"
gateway -> действие_нет: "нет"
```

**Цикл (проверка → повтор):**
```
действие -> gateway
gateway -> действие: "не пройдено"
gateway -> следующий_шаг: "пройдено"
```

**Параллельные действия:**
```
parallelGateway "Параллельно" as pg1
действие1 -> pg1
действие2 -> pg1
pg1 -> действие_после
```

### Альтернатива: CLI-экспорт без браузера

Если нужно получить BPMN 2.0 XML без открытия браузера, используй CLI:

```bash
cd <project_root>/app
node cli.js examples/диаграмма.bpmn output.xml --ortho --num
```

Параметры:
- `--ortho` — ортогональные линии
- `--num` — нумерация элементов
- Без `output.xml` — вывод в stdout

## Автоматический запуск и открытие в браузере

После генерации DSL ВСЕГДА выполняй следующие шаги:

### Шаг 1: Сохранить DSL в файл

Сохрани сгенерированный DSL в файл с расширением `.bpmn`. Используй путь относительно директории проекта `app/`:
```
<project_root>/examples/<имя_диаграммы>.bpmn
```

### Шаг 2: Запустить dev-сервер

```bash
cd <project_root>/app && npm run dev -- --host 2>&1 &
```

Сервер запускается на `http://localhost:5173`. Если порт занят — сервер уже работает, используй его.

### Шаг 3: Открыть браузер с авто-загрузкой

Используй URL с параметром `?load=` и абсолютным путём к файлу. Выбери команду под ОС:

**Linux:**
```bash
xdg-open "http://localhost:5173?load=<project_root>/examples/<имя>.bpmn" 2>/dev/null
```

**macOS:**
```bash
open "http://localhost:5173?load=<project_root>/examples/<имя>.bpmn"
```

**Windows (PowerShell):**
```powershell
start "http://localhost:5173?load=<project_root>/examples/<имя>.bpmn"
```

Если автоматическое открытие не сработало — выведи URL для ручного открытия в браузере.

Приложение автоматически загрузит DSL из файла, распарсит его и отобразит BPMN-диаграмму.

### Шаг 4: Сообщи пользователю

После открытия браузера сообщи пользователю:
- Файл DSL сохранён: `<путь>`
- Браузер открыт с загруженной диаграммой
- Для экспорта: кнопки **Export SVG** / **Export XML** в тулбаре
- Для повторной загрузки: кнопка **Load File** → указать путь к `.bpmn` файлу
- **Нумерация элементов**: чекбокс **Num** в тулбаре — добавляет последовательные номера к названиям всех элементов на диаграмме
- **Ортогональные линии** (по умолчанию включены): чекбокс **Ortho** переключает между прямыми и ортогональными стрелками
- **Подсветка синтаксиса**: ключевые слова (pool/lane/flow) подсвечиваются красным, строки — синим, ID — оранжевым, типы элементов — фиолетовым

## Ручная загрузка (если авто-загрузка не сработала)

Сгенерированный DSL можно:
1. Скопировать и вставить в левую панель редактора BPMN Generator
2. Сохранить в файл `.bpmn` и загрузить через **Load File** в тулбаре
3. Загрузить через API: `GET /api/load?path=/path/to/file.bpmn`

Приложение доступно по адресу: `http://localhost:5173` (запуск: `cd /home/user/LLM/LLM_BPMN/bpmn-generator && npm run dev`)

## Пример диалога

**Пользователь:** Опиши процесс обработки заявки на отпуск. Сотрудник подаёт заявку, руководитель рассматривает. Если одобрено — отправляется в HR, если отклонено — сотрудник получает уведомление.

**Ответ:**
```bpmn
BPMN
name "Обработка заявки на отпуск"
  pool "Сотрудник" as employee (50, 50)
    lane "Действия" as emp
      startEvent "Нужен отпуск" as s1 (150, 180)
      userTask "Подать заявку" as submit (350, 180)
      intermediateCatchEvent "Ожидание решения" as wait (550, 180)
      exclusiveGateway "Одобрено?" as gw1 (750, 180)
      userTask "Оформить отпуск" as plan (950, 180)
      endEvent "Отпуск оформлен" as e1 (1150, 180)
      endEvent "Заявка отклонена" as e2 (950, 340)
  pool "Руководитель" as manager (50, 400)
    lane "Действия" as mgr
      startEvent "Заявка получена" as s2 (150, 530)
      userTask "Рассмотреть заявку" as review (350, 530)
      exclusiveGateway "Решение?" as gw2 (550, 530)
      userTask "Одобрить" as approve (750, 480)
      userTask "Отклонить" as reject (750, 580)
      endEvent "Решение отправлено" as e3 (950, 530)
  pool "HR" as hr (50, 800)
    lane "Действия" as hrLane
      startEvent "Заявка получена" as s3 (150, 930)
      userTask "Внести в график" as update (350, 930)
      endEvent "График обновлён" as e4 (550, 930)
  flow s1 -> submit
  flow submit -> wait
  flow wait -> gw1
  flow gw1 -> plan: "да"
  flow gw1 -> e2: "нет"
  flow plan -> e1
  flow s2 -> review
  flow review -> gw2
  flow gw2 -> approve: "одобрить"
  flow gw2 -> reject: "отклонить"
  flow approve -> e3
  flow reject -> e3
  flow s3 -> update
  flow update -> e4
  message submit --> s2: "Заявка"
  message e3 --> wait: "Решение"
  message approve --> s3: "Одобрено"
```

### Пример сложного процесса (с циклами, nested gateway, проверкой данных)

**Пользователь:** Опиши процесс проверки документов. Система получает документ, проверяет формат. Если формат неверный — возвращает на доработку. Если верный — проверяет подпись. Подпись может быть валидной или невалидной. При невалидной подписи — уведомление и блокировка. При валидной — регистрация документа.

**Ответ:**
```bpmn
BPMN
name "Проверка документов"
  pool "Система" as sys (50, 50)
    lane "Автоматика" as auto
      startEvent "Документ получен" as s1 (150, 130)
      serviceTask "Проверить формат" as checkFmt (350, 130)
      exclusiveGateway "Форматы верен?" as gwFmt (550, 130)
      serviceTask "Проверить ЭП" as checkSig (750, 130)
      exclusiveGateway "Подпись валидна?" as gwSig (950, 130)
      serviceTask "Зарегистрировать документ" as register (1150, 130)
      endEvent "Документ зарегистрирован" as e1 (1350, 130)
      userTask "Уведомить об ошибке" as notifyErr (950, 300)
      endEvent "Документ заблокирован" as e2 (1150, 300)
    lane "Оператор" as oper
      userTask "Исправить формат" as fixFmt (550, 260)
  flow s1 -> checkFmt
  flow checkFmt -> gwFmt
  flow gwFmt -> checkSig: "верный"
  flow gwFmt -> fixFmt: "неверный"
  flow fixFmt -> checkFmt
  flow checkSig -> gwSig
  flow gwSig -> register: "валидна"
  flow gwSig -> notifyErr: "невалидна"
  flow notifyErr -> e2
  flow register -> e1
```