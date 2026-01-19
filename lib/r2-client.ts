import { S3Client } from '@aws-sdk/client-s3'

// Singleton для R2 клієнта (використовує S3 API)
const globalForR2 = globalThis as unknown as {
  r2: S3Client | undefined
}

export const r2Client =
  globalForR2.r2 ??
  new S3Client({
    region: 'auto',
    endpoint: process.env.R2_ENDPOINT,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY!,
      secretAccessKey: process.env.R2_SECRET_KEY!,
    },
  })

if (process.env.NODE_ENV !== 'production') globalForR2.r2 = r2Client

export const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME!
