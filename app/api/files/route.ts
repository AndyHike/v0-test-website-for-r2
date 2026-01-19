import { NextResponse } from 'next/server'
import { sql } from '@/lib/db'

export async function GET() {
  try {
    const files = await sql`
      SELECT * FROM uploaded_files 
      ORDER BY created_at DESC 
      LIMIT 50
    `

    return NextResponse.json({
      files: files.map((file) => ({
        id: file.id,
        fileName: file.file_name,
        originalName: file.original_name,
        fileSize: file.file_size.toString(),
        fileSizeKB: (Number(file.file_size) / 1024).toFixed(2),
        mimeType: file.mime_type,
        url: file.r2_url,
        createdAt: file.created_at.toISOString(),
      })),
    })
  } catch (error) {
    console.error('[v0] Files fetch error:', error)
    return NextResponse.json({ error: 'Помилка отримання файлів' }, { status: 500 })
  }
}
