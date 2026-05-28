# UniHelp — Платформа взаимопомощи студентов

Полноценное full-stack приложение:
- **Backend**: NestJS + Prisma + PostgreSQL + JWT
- **Frontend**: Next.js 14 + TypeScript + Tailwind CSS
- **Инфраструктура**: Docker + docker-compose

---

## Быстрый старт (Docker)

```bash
# 1. Скопируйте все файлы проекта
# 2. Перейдите в корень проекта
cd project/

# 3. Запустите всё одной командой
docker-compose up --build
```

Через 2–3 минуты приложение будет доступно:

| Сервис     | URL                          |
|------------|------------------------------|
| Фронтенд   | http://localhost:3000        |
| Backend API| http://localhost:3001/api    |
| Swagger    | http://localhost:3001/api/docs |

---

## Структура проекта

```
project/
├── docker-compose.yml
├── backend/
│   ├── src/
│   │   ├── auth/           # JWT авторизация
│   │   ├── users/          # Профиль, навыки
│   │   ├── tasks/          # Задачи + жизненный цикл
│   │   ├── responses/      # Отклики
│   │   ├── comments/       # Комментарии (вложенные)
│   │   ├── reviews/        # Отзывы и рейтинг
│   │   ├── skills/         # Навыки
│   │   ├── categories/     # Категории
│   │   └── prisma/         # Prisma сервис
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   └── Dockerfile
└── frontend/
    ├── src/
    │   ├── app/            # Next.js App Router
    │   │   ├── tasks/      # Список и детали задач
    │   │   ├── profile/    # Профили студентов
    │   │   ├── my/         # Личный кабинет
    │   │   ├── login/
    │   │   └── register/
    │   ├── components/     # UI компоненты
    │   ├── hooks/          # useAuth
    │   ├── lib/            # axios клиент
    │   └── types/          # TypeScript типы
    └── Dockerfile
```

---

## Запуск для разработки (без Docker)

### База данных

```bash
docker run -d \
  --name unihelp-pg \
  -e POSTGRES_USER=unihelp \
  -e POSTGRES_PASSWORD=unihelp_secret \
  -e POSTGRES_DB=unihelp \
  -p 5432:5432 \
  postgres:16-alpine
```

### Backend

```bash
cd backend
npm install
cp .env.example .env   # или создайте .env вручную (см. ниже)
npx prisma migrate deploy
npx ts-node prisma/seed.ts
npm run start:dev
```

Содержимое `.env`:
```env
DATABASE_URL=postgresql://unihelp:unihelp_secret@localhost:5432/unihelp
JWT_SECRET=super_secret_jwt_key
JWT_EXPIRES_IN=7d
PORT=3001
```

### Frontend

```bash
cd frontend
npm install
# Создайте .env.local:
echo "NEXT_PUBLIC_API_URL=http://localhost:3001" > .env.local
npm run dev
```

---

## API — основные эндпоинты

### Auth
| Метод | URL | Описание |
|-------|-----|----------|
| POST | /api/auth/register | Регистрация |
| POST | /api/auth/login | Вход |

### Tasks
| Метод | URL | Описание |
|-------|-----|----------|
| GET | /api/tasks | Список (фильтры: skillIds, categoryId, urgentOnly, sortByDeadline) |
| GET | /api/tasks/:id | Детали |
| POST | /api/tasks | Создать (draft) |
| PATCH | /api/tasks/:id | Обновить (только draft) |
| DELETE | /api/tasks/:id | Удалить (только draft/published) |
| POST | /api/tasks/:id/transition | Сменить статус |

### Жизненный цикл задачи

```
draft → published → in_progress → on_review → completed
                                ↗             ↘
                         (выбор исполнителя)  (принять работу)
```

- `draft → published` — заказчик публикует
- `published → in_progress` — через принятие отклика (`POST /responses/:id/accept`)
- `in_progress → on_review` — исполнитель сдаёт работу
- `on_review → completed` — заказчик принимает (+ оценка)
- `on_review/in_progress → published` — заказчик переоткрывает (+ опциональная оценка)

### Responses
| Метод | URL | Описание |
|-------|-----|----------|
| POST | /api/tasks/:taskId/responses | Откликнуться |
| GET | /api/tasks/:taskId/responses | Список откликов (заказчик) |
| POST | /api/responses/:id/accept | Принять отклик |
| DELETE | /api/responses/:id | Отозвать отклик |

### Users
| Метод | URL | Описание |
|-------|-----|----------|
| GET | /api/users/me | Мой профиль |
| PATCH | /api/users/me | Редактировать профиль |
| GET | /api/users/:id | Профиль другого |
| POST | /api/users/me/skills/:skillId | Добавить навык |
| DELETE | /api/users/me/skills/:skillId | Убрать навык |
| GET | /api/users/me/created-tasks | Мои созданные задачи |
| GET | /api/users/me/worker-tasks | Задачи где я исполнитель |

### Comments
| Метод | URL | Описание |
|-------|-----|----------|
| GET | /api/tasks/:taskId/comments | Все комментарии (с репликами) |
| POST | /api/tasks/:taskId/comments | Создать комментарий |
| DELETE | /api/tasks/:taskId/comments/:id | Удалить (soft delete) |
| PATCH | /api/tasks/:taskId/comments/:id/pin | Закрепить/открепить |

---

## Тестовые данные (seeded)

При первом запуске автоматически создаются:
- 7 категорий (Программирование, Дизайн, Математика и др.)
- 39 навыков (Python, React, Figma, Английский и др.)
- Все статусы задач и откликов

Для создания тестового пользователя зарегистрируйтесь через интерфейс или API.
