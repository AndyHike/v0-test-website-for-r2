// WORKAROUND: Цей файл існує для сумісності з кешем Turbopack
// Реекспортуємо sql клієнт з lib/db.ts
export { sql as prisma } from './db'
