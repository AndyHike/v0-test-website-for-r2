# 🚀 R2 Storage Tester - Інструкція з Деплою

## 📋 Технологічний Стек

- **Next.js 16** (App Router)
- **postgres.js** (Pure SQL PostgreSQL client)
- **Cloudflare R2** (S3-compatible storage)
- **Sharp** (Image optimization)

---

## 🗄️ Гібридна Стратегія БД

### Dev Mode (v0 Preview)
Підключення до зовнішньої **Master-Dev DB** через публічний URL:
```env
DATABASE_URL="postgresql://user:pass@dev-db.example.com:5432/devdb"
```

### Prod Mode (Coolify)
Підключення до локальної БД через внутрішню мережу Docker:
```env
DATABASE_URL="postgresql://user:pass@db-service:5432/proddb"
```

---

## 🔧 Налаштування Cloudflare R2

1. **Створіть R2 Bucket** у Cloudflare Dashboard
2. **Згенеруйте API токени**:
   - Access Key ID
   - Secret Access Key
3. **Налаштуйте Custom Domain** (необов'язково):
   - Додайте власний домен до bucket
   - Або використовуйте R2.dev subdomain

### Змінні середовища R2:
```env
R2_ACCESS_KEY="your_access_key"
R2_SECRET_KEY="your_secret_key"
R2_ENDPOINT="https://account-id.r2.cloudflarestorage.com"
R2_BUCKET_NAME="my-storage"
R2_PUBLIC_URL="https://files.yourdomain.com"
```

---

## 📦 Build Script (package.json)

```json
{
  "scripts": {
    "build": "next build"
  }
}
```

**Автоматична ініціалізація БД:**
- Таблиці створюються автоматично через `CREATE TABLE IF NOT EXISTS` у `lib/db.ts`
- Ініціалізація відбувається при першому імпорті модуля БД
- Не потрібні міграції або додаткові команди

---

## 🐳 Деплой у Coolify

### 1. Створення проекту в Coolify

1. Додайте новий Application → Docker Compose
2. Завантажте `docker-compose.yml` з проекту
3. Налаштуйте змінні середовища

### 2. Змінні Середовища

В Coolify панелі додайте:

```env
# PostgreSQL (внутрішня мережа)
DATABASE_URL=postgresql://user:pass@postgres-service:5432/mydb

# Cloudflare R2
R2_ACCESS_KEY=your_key
R2_SECRET_KEY=your_secret
R2_ENDPOINT=https://abc123.r2.cloudflarestorage.com
R2_BUCKET_NAME=my-bucket
R2_PUBLIC_URL=https://files.example.com
```

### 3. Налаштування мережі

Переконайтеся, що сервіс підключено до мережі `coolify`:
```yaml
networks:
  coolify:
    external: true
```

### 4. Traefik Labels для SSL

```yaml
labels:
  - "traefik.enable=true"
  - "traefik.http.routers.app.rule=Host(`your-domain.com`)"
  - "traefik.http.routers.app.entrypoints=websecure"
  - "traefik.http.routers.app.tls.certresolver=letsencrypt"
  - "traefik.http.services.app.loadbalancer.server.port=3000"
```

---

## 🎯 Логіка Обробки Файлів та Квот

### Алгоритм завантаження:

1. **Оптимізація файлу** через Sharp:
   ```typescript
   const optimizedBuffer = await sharp(buffer)
     .webp({ quality: 80 })
     .toBuffer()
   ```

2. **Розрахунок розміру**:
   ```typescript
   const optimizedSize = BigInt(optimizedBuffer.length)
   ```

3. **Перевірка квоти**:
   ```typescript
   const newUsage = quota.usedBytes + optimizedSize
   if (newUsage > quota.limitBytes) {
     return error('Перевищено ліміт')
   }
   ```

4. **Завантаження у R2**:
   ```typescript
   await r2Client.send(new PutObjectCommand({
     Bucket: R2_BUCKET_NAME,
     Key: r2Key,
     Body: optimizedBuffer,
     ContentType: 'image/webp'
   }))
   ```

5. **Оновлення лічильника** після успіху (HTTP 200):
   ```typescript
   await sql`
     UPDATE quotas 
     SET used_bytes = ${newUsage.toString()}, updated_at = NOW()
     WHERE site_name = 'main'
   `
   ```

---

## ✅ Перевірка після Деплою

1. **База даних**: Таблиці `quotas` та `uploaded_files` створені автоматично через `CREATE TABLE IF NOT EXISTS`
2. **Логи ініціалізації**: Перевірте консоль на повідомлення "[v0] Database initialized successfully"
3. **R2 Connection**: Спробуйте завантажити тестове зображення
4. **Квоти**: Перевірте, що лічильник оновлюється після завантаження
5. **URLs**: Переконайтеся, що публічні URL працюють

---

## 🛠️ Troubleshooting

### Помилка: "Cannot connect to R2"
- Перевірте `R2_ENDPOINT` (повинен містити `https://`)
- Перевірте Access Key та Secret Key

### Помилка: "Database connection failed"
- У Prod: використовуйте внутрішнє ім'я сервісу (не IP)
- У Dev: переконайтеся, що БД доступна публічно

### Таблиці не створюються
- Перевірте логи на наявність "[v0] Database initialization error"
- Переконайтеся, що DATABASE_URL правильний та БД доступна
- Таблиці створюються автоматично при першому запиті через `lib/db.ts`

---

## 📊 Моніторинг Квот

Квота відображається на головній сторінці:
- Використано / Ліміт (MB)
- Прогрес-бар заповнення
- Попередження при >80% використання

---

Готово! 🎉 Ваш R2 Storage Tester розгорнутий та готовий до роботи.
