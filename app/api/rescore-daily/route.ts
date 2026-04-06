import { NextResponse } from 'next/server'
import { runDailyRescore } from '@/lib/wallet-scorer'

export const dynamic = 'force-dynamic'
export const maxDuration = 300  // 5 min timeout for Vercel

// Secured with a secret token — set CRON_SECRET in your env vars
export async function POST(req: Request) {
  const auth = req.headers.get('authorization')
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const result = await runDailyRescore()
  return NextResponse.json({ status: 'done', ...result })
}

// Also allow manual GET trigger in dev (no auth required locally)
export async function GET() {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Use POST with auth token in production' }, { status: 405 })
  }
  const result = await runDailyRescore()
  return NextResponse.json({ status: 'done', ...result })
}
