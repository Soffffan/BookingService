# Booking Service — сервис бронирования переговорных

Учебный микросервис на Node.js, моделирующий процесс бронирования переговорной комнаты с конечным автоматом, идемпотентностью, компенсацией при сбоях и полной наблюдаемостью.

## 📋 О проекте

Сервис демонстрирует ключевые принципы построения надёжных распределённых систем:

- **Конечный автомат** — управление состоянием процесса бронирования
- **Идемпотентность** — защита от повторной доставки событий
- **Компенсация (SAGA)** — автоматический откат действий при сбоях
- **Наблюдаемость** — логи с correlationId, метрики, health checks

## 🚀 Быстрый старт

### Требования

- Node.js 16+

### Установка и запуск

```bash
# Клонирование репозитория
git clone <repository-url>
cd booking-service

# Установка зависимостей
npm install

# Запуск сервера
npm start
```

Сервер запустится на `http://localhost:3000`

## 🔧 API

### Основной эндпоинт

**POST /process-event** — отправка события

Тело запроса (JSON):

| Поле | Описание |
|------|----------|
| `processId` | Уникальный ID процесса бронирования |
| `event` | Событие: `ПринятьЗаявку`, `Забронировать`, `ВыдатьДоступ`, `Завершить` |
| `idempotencyKey` | Ключ для защиты от повторов |
| `correlationId` | Сквозной ID для связки логов |

Пример запроса:

```json
{
  "processId": "room_101",
  "event": "ПринятьЗаявку",
  "idempotencyKey": "evt_001",
  "correlationId": "user_session_123"
}
```

Пример ответа:

```json
{
  "processId": "room_101",
  "previousState": "Новый",
  "currentState": "ЗаявкаПринята",
  "ignored": false,
  "error": null
}
```

### Мониторинг

| Эндпоинт | Описание |
|----------|----------|
| `GET /health/live` | Проверка живости сервиса |
| `GET /health/ready` | Проверка готовности к работе |
| `GET /metrics` | Сбор метрик (счётчики, задержки) |

### Администрирование (для тестирования)

| Эндпоинт | Описание |
|----------|----------|
| `POST /admin/enable-fail` | Включить сбой на шаге `ВыдатьДоступ` |
| `POST /admin/disable-fail` | Отключить сбой |
| `POST /admin/degrade` | Включить режим критической деградации |
| `POST /admin/recover` | Выключить режим деградации |

## 🔄 Процесс бронирования

### Успешный сценарий

```
Новый → ЗаявкаПринята → РесурсЗабронирован → ДоступВыдан → Завершён
```

### Сценарий с компенсацией

При сбое на шаге `ВыдатьДоступ`:

```
РесурсЗабронирован → [СБОЙ] → КомпенсацияВыполнена
```

Бронирование автоматически отменяется, система остаётся консистентной.

## 📊 Метрики

Пример ответа `/metrics`:

```json
{
  "transitionsSuccess": 12,
  "transitionsError": 3,
  "duplicateEvents": 2,
  "compensations": 1,
  "recentLatencies": [
    { "step": "ПринятьЗаявку", "duration": 102 },
    { "step": "Забронировать", "duration": 98 }
  ],
  "totalProcesses": 4
}
```

## 📝 Логирование

Все логи выводятся в JSON-формате со сквозным идентификатором `correlationId`:

```json
{"timestamp":"...","correlationId":"user_123","message":"Transition success","from":"Новый","to":"ЗаявкаПринята"}
```

## 🧪 Тестирование

### Быстрый тест через curl

Успешное бронирование:

```bash
# Шаг 1
curl -X POST http://localhost:3000/process-event \
  -H "Content-Type: application/json" \
  -d '{"processId":"room1","event":"ПринятьЗаявку","idempotencyKey":"e1","correlationId":"c1"}'

# Шаг 2
curl -X POST http://localhost:3000/process-event \
  -H "Content-Type: application/json" \
  -d '{"processId":"room1","event":"Забронировать","idempotencyKey":"e2","correlationId":"c1"}'

# Шаг 3 (выключив сбой)
curl -X POST http://localhost:3000/admin/disable-fail

curl -X POST http://localhost:3000/process-event \
  -H "Content-Type: application/json" \
  -d '{"processId":"room1","event":"ВыдатьДоступ","idempotencyKey":"e3","correlationId":"c1"}'

# Шаг 4
curl -X POST http://localhost:3000/process-event \
  -H "Content-Type: application/json" \
  -d '{"processId":"room1","event":"Завершить","idempotencyKey":"e4","correlationId":"c1"}'
```

Тест сбоя и компенсации:

```bash
# Включить сбой
curl -X POST http://localhost:3000/admin/enable-fail

# Шаг 1 и 2
curl -X POST http://localhost:3000/process-event \
  -H "Content-Type: application/json" \
  -d '{"processId":"room2","event":"ПринятьЗаявку","idempotencyKey":"f1","correlationId":"c2"}'

curl -X POST http://localhost:3000/process-event \
  -H "Content-Type: application/json" \
  -d '{"processId":"room2","event":"Забронировать","idempotencyKey":"f2","correlationId":"c2"}'

# Шаг 3 — произойдёт сбой и компенсация
curl -X POST http://localhost:3000/process-event \
  -H "Content-Type: application/json" \
  -d '{"processId":"room2","event":"ВыдатьДоступ","idempotencyKey":"f3","correlationId":"c2"}'
```

## 📁 Структура проекта

```
booking-service/
├── app.js                 # Точка входа
├── package.json
└── src/
    ├── states.js          # Состояния процесса
    ├── storage.js         # In-memory хранилище
    ├── logger.js          # Логирование
    ├── metrics.js         # Сбор метрик
    ├── health.js          # Health checks
    ├── compensation.js    # Компенсация
    ├── steps.js           # Шаги процесса
    ├── stateMachine.js    # Конечный автомат
    └── routes/
        ├── process.js     # Обработка событий
        └── admin.js       # Администрирование
```

## 🛠️ Технологии

- Node.js
- Express.js
- JavaScript

## ✨ Ключевые особенности

- ✅ 7 состояний конечного автомата
- ✅ Идемпотентность по ключу события
- ✅ Компенсация при сбоях (паттерн SAGA)
- ✅ Liveness и Readiness проверки
- ✅ Метрики (счётчики, задержки)
- ✅ Сквозной correlationId в логах
- ✅ In-memory хранилище (можно заменить на Redis/БД)
