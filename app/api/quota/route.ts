import { NextResponse } from 'next/server'
import { sql } from '@/lib/db'

export async function GET() {
  try {
    const quotaRows = await sql`
      SELECT * FROM quotas WHERE site_name = 'main' LIMIT 1
    `

    let quota = quotaRows[0]
    if (!quota) {
      // Створити квоту, якщо не існує
      const newQuotaRows = await sql`
        INSERT INTO quotas (site_name, used_bytes, limit_bytes)
        VALUES ('main', 0, 1073741824)
        RETURNING *
      `
      quota = newQuotaRows[0]
    }

    const usedBytes = Number(quota.used_bytes)
    const limitBytes = Number(quota.limit_bytes)

    return NextResponse.json({
      used: quota.used_bytes.toString(),
      limit: quota.limit_bytes.toString(),
      usedMB: (usedBytes / 1024 / 1024).toFixed(2),
      limitMB: (limitBytes / 1024 / 1024).toFixed(2),
      percentage: ((usedBytes / limitBytes) * 100).toFixed(1),
    })
  } catch (error) {
    console.error('[v0] Quota fetch error:', error)
    return NextResponse.json({ error: 'Помилка отримання квоти' }, { status: 500 })
  }
}

// Оновлення ліміту квоти (PUT)
export async function PUT(request: Request) {
  try {
    const { limitBytes } = await request.json()

    if (!limitBytes || limitBytes <= 0) {
      return NextResponse.json({ error: 'Невірний ліміт' }, { status: 400 })
    }

    const quotaRows = await sql`
      INSERT INTO quotas (site_name, used_bytes, limit_bytes)
      VALUES ('main', 0, ${limitBytes})
      ON CONFLICT (site_name) 
      DO UPDATE SET limit_bytes = ${limitBytes}, updated_at = NOW()
      RETURNING *
    `

    return NextResponse.json({
      success: true,
      limit: quotaRows[0].limit_bytes.toString(),
    })
  } catch (error) {
    console.error('[v0] Quota update error:', error)
    return NextResponse.json(
      { error: 'Помилка оновлення квоти' },
      { status: 500 }
    )
  }
}
