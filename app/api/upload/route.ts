import { NextRequest, NextResponse } from 'next/server'
import { PutObjectCommand } from '@aws-sdk/client-s3'
import sharp from 'sharp'
import { sql } from '@/lib/db'
import { r2Client, R2_BUCKET_NAME } from '@/lib/r2-client'

// Збільшення ліміту body до 50MB для великих зображень
export const config = {
  api: {
    bodyParser: false,
  },
}

// Максимальний розмір файлу: 50MB
export const maxDuration = 60

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ error: 'Файл не знайдено' }, { status: 400 })
    }

    // Перевірка типу файлу
    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'Тільки зображення дозволені' }, { status: 400 })
    }

    // Конвертація у Buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Оптимізація через Sharp: конвертація у .webp (quality: 80)
    const optimizedBuffer = await sharp(buffer)
      .webp({ quality: 80 })
      .toBuffer()

    const optimizedSize = BigInt(optimizedBuffer.length)

    // Перевірка квоти перед завантаженням
    const quotaRows = await sql`
      SELECT * FROM quotas WHERE site_name = 'main' LIMIT 1
    `

    let quota = quotaRows[0]
    if (!quota) {
      // Створити квоту, якщо не існує (1GB за замовчуванням)
      const newQuotaRows = await sql`
        INSERT INTO quotas (site_name, used_bytes, limit_bytes)
        VALUES ('main', 0, 1073741824)
        RETURNING *
      `
      quota = newQuotaRows[0]
    }

    // Перевірка: current_usage + file_size <= site_limit
    const newUsage = BigInt(quota.used_bytes) + optimizedSize
    if (newUsage > BigInt(quota.limit_bytes)) {
      return NextResponse.json(
        {
          error: 'Перевищено ліміт сховища',
          used: quota.used_bytes.toString(),
          limit: quota.limit_bytes.toString(),
          needed: optimizedSize.toString(),
        },
        { status: 413 }
      )
    }

    // Генерація унікального імені файлу
    const timestamp = Date.now()
    const fileName = `${timestamp}-${file.name.replace(/\.[^/.]+$/, '')}.webp`
    const r2Key = `uploads/${fileName}`

    // Завантаження у R2
    await r2Client.send(
      new PutObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: r2Key,
        Body: optimizedBuffer,
        ContentType: 'image/webp',
      })
    )

    // Формування публічного URL
    const r2Url = `${process.env.R2_PUBLIC_URL}/${r2Key}`

    // Збереження інформації у БД
    const uploadedFileRows = await sql`
      INSERT INTO uploaded_files (file_name, original_name, file_size, mime_type, r2_key, r2_url)
      VALUES (${fileName}, ${file.name}, ${optimizedSize.toString()}, 'image/webp', ${r2Key}, ${r2Url})
      RETURNING *
    `
    const uploadedFile = uploadedFileRows[0]

    // Оновлення лічильника used_bytes після успіху (HTTP 200)
    await sql`
      UPDATE quotas 
      SET used_bytes = ${newUsage.toString()}, updated_at = NOW()
      WHERE site_name = 'main'
    `

    return NextResponse.json({
      success: true,
      file: {
        id: uploadedFile.id,
        fileName: uploadedFile.file_name,
        fileSize: uploadedFile.file_size.toString(),
        url: uploadedFile.r2_url,
      },
      quota: {
        used: newUsage.toString(),
        limit: quota.limit_bytes.toString(),
      },
    })
  } catch (error) {
    console.error('[v0] Upload error:', error)
    
    // Детальна інформація про помилку
    const errorMessage = error instanceof Error ? error.message : 'Невідома помилка'
    const errorStack = error instanceof Error ? error.stack : undefined
    
    console.error('[v0] Error details:', {
      message: errorMessage,
      stack: errorStack,
      type: error?.constructor?.name,
    })
    
    return NextResponse.json(
      { 
        error: 'Помилка завантаження файлу',
        details: errorMessage,
      },
      { status: 500 }
    )
  }
}
