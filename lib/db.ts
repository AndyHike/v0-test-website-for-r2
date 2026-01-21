import postgres from 'postgres'

// Логування для діагностики підключення
const dbUrl = process.env.DATABASE_URL
if (!dbUrl) {
  console.error('[v0] DATABASE_URL is not set!')
  throw new Error('DATABASE_URL environment variable is required')
}

// Приховати пароль у логах
const maskedUrl = dbUrl.replace(/:([^:@]+)@/, ':****@')
console.log('[v0] Connecting to database:', maskedUrl)

const sql = postgres(dbUrl, {
  max: 20,
  idle_timeout: 20,
  connect_timeout: 30, // Збільшено до 30 секунд
})

let isInitialized = false
let initPromise: Promise<void> | null = null

// Автоматична ініціалізація таблиць при старті додатку
async function initDatabase() {
  if (isInitialized) return
  
  if (initPromise) {
    await initPromise
    return
  }

  initPromise = (async () => {
    try {
      console.log('[v0] Starting database initialization...')
      
      // Створення таблиці quotas
      await sql`
        CREATE TABLE IF NOT EXISTS quotas (
          id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
          site_name TEXT UNIQUE NOT NULL DEFAULT 'main',
          used_bytes BIGINT NOT NULL DEFAULT 0,
          limit_bytes BIGINT NOT NULL DEFAULT 1073741824,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `

      // Створення таблиці uploaded_files
      await sql`
        CREATE TABLE IF NOT EXISTS uploaded_files (
          id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
          file_name TEXT NOT NULL,
          original_name TEXT NOT NULL,
          file_size BIGINT NOT NULL,
          mime_type TEXT NOT NULL,
          r2_key TEXT UNIQUE NOT NULL,
          r2_url TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `

      // Створення індексів для оптимізації
      await sql`
        CREATE INDEX IF NOT EXISTS idx_uploaded_files_created_at 
        ON uploaded_files(created_at DESC)
      `

      // Ініціалізація дефолтної квоти, якщо не існує
      await sql`
        INSERT INTO quotas (site_name, used_bytes, limit_bytes)
        VALUES ('main', 0, 1073741824)
        ON CONFLICT (site_name) DO NOTHING
      `

      isInitialized = true
      console.log('[v0] Database initialized successfully')
    } catch (error) {
      console.error('[v0] Database initialization error:', error)
      initPromise = null
      throw error
    }
  })()

  await initPromise
}

// Wrapper для виконання запитів з автоматичною ініціалізацією
async function query(strings: TemplateStringsArray, ...values: any[]) {
  await initDatabase()
  return sql(strings, ...values)
}

// Копіюємо всі властивості з sql до query
Object.setPrototypeOf(query, sql)
Object.assign(query, sql)

export { query as sql, initDatabase }
