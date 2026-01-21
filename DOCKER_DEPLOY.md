# Гайд деплою через Docker

## Проблема: CONNECT_TIMEOUT до PostgreSQL

Якщо ви бачите помилку `CONNECT_TIMEOUT 31.97.129.75:5433`, це означає що додаток не може підключитися до бази даних.

### Можливі причини:

1. **Невірний DATABASE_URL**
   - Перевірте формат: `postgresql://username:password@host:port/database`
   - Переконайтеся що host доступний з Docker контейнера

2. **Закритий порт/файрвол**
   - PostgreSQL за замовчуванням використовує порт 5432 (не 5433)
   - Переконайтеся що порт відкритий у файрволі
   - Якщо використовуєте нестандартний порт (5433), він має бути відкритий

3. **БД у внутрішній Docker мережі**
   - Якщо PostgreSQL теж у Docker, використовуйте ім'я сервісу замість IP
   - Приклад: `postgresql://user:pass@postgres-service:5432/db`
   - Обидва контейнери мають бути у одній Docker мережі

## Правильне налаштування

### Варіант 1: Зовнішня БД (публічна)

```bash
DATABASE_URL="postgresql://user:password@31.97.129.75:5432/database"
```

**Перевірка підключення:**
```bash
# З хост-машини
psql "postgresql://user:password@31.97.129.75:5432/database"

# Або через telnet (перевірка порту)
telnet 31.97.129.75 5432
```

### Варіант 2: БД у Docker мережі Coolify

Якщо ви використовуєте Coolify з власною PostgreSQL:

```yaml
# docker-compose.yml
services:
  app:
    image: your-app:latest
    networks:
      - coolify
    environment:
      - DATABASE_URL=postgresql://user:pass@postgres-service:5432/db
      
networks:
  coolify:
    external: true
```

**DATABASE_URL має вказувати на ім'я сервісу PostgreSQL у Docker мережі.**

### Варіант 3: PostgreSQL на хост-машині

Якщо PostgreSQL працює на хост-машині (не у Docker):

```bash
# Використовуйте host.docker.internal (Mac/Windows) або IP хоста
DATABASE_URL="postgresql://user:pass@host.docker.internal:5432/db"

# Або IP хост-машини у локальній мережі
DATABASE_URL="postgresql://user:pass@192.168.1.100:5432/db"
```

**Важливо:** PostgreSQL має слухати на `0.0.0.0` (не тільки `localhost`)

Відредагуйте `postgresql.conf`:
```
listen_addresses = '*'
```

Додайте у `pg_hba.conf`:
```
host    all             all             172.17.0.0/16           md5
```

## Dockerfile деплой (без docker-compose)

Якщо ви деплоїте напряму через Dockerfile:

```bash
# Білд
docker build -t my-app .

# Запуск з змінними середовища
docker run -d \
  -p 3000:3000 \
  -e DATABASE_URL="postgresql://user:pass@host:5432/db" \
  -e R2_ENDPOINT="https://xxx.r2.cloudflarestorage.com" \
  -e R2_ACCESS_KEY="your_key" \
  -e R2_SECRET_KEY="your_secret" \
  -e R2_BUCKET_NAME="my-bucket" \
  -e R2_PUBLIC_URL="https://files.example.com" \
  my-app
```

## Діагностика

### 1. Перевірте логи контейнера:
```bash
docker logs <container-id>
```

Шукайте рядок:
```
[v0] Connecting to database: postgresql://user:****@host:port/db
```

### 2. Перевірте чи доступна БД з контейнера:
```bash
# Зайдіть у контейнер
docker exec -it <container-id> sh

# Встановіть postgresql-client (якщо потрібно)
apk add postgresql-client

# Спробуйте підключитися
psql "$DATABASE_URL"
```

### 3. Перевірте мережу Docker:
```bash
# Список мереж
docker network ls

# Інспекція мережі
docker network inspect coolify
```

## Рекомендації для Coolify

В Coolify найкраще працює така схема:

1. **Створіть PostgreSQL сервіс** у Coolify (або використовуйте існуючий)
2. **Підключіть додаток до тієї самої мережі** (зазвичай `coolify`)
3. **Використовуйте внутрішнє ім'я сервісу** у DATABASE_URL

Приклад:
- PostgreSQL сервіс: `my-postgres` (назва у Coolify)
- DATABASE_URL: `postgresql://user:pass@my-postgres:5432/db`

**Не використовуйте публічні IP адреси для внутрішньої комунікації!**

## Перевірка після деплою

1. Відкрийте сайт у браузері
2. Перевірте логи - має бути `[v0] Database initialized successfully`
3. Спробуйте завантажити файл - має створитися запис у БД

Якщо проблеми залишаються - надішліть повні логи контейнера.
