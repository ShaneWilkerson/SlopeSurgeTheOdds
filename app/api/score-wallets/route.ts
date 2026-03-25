import { NextResponse } from 'next/server'
import { runScorerJob } from '@/lib/wallet-scorer'

export const dynamic = 'force-dynamic'

export async function GET() {
  const result = await runScorerJob()
  return NextResponse.json({
    status: 'done',
    scored:   result.scored,
    approved: result.approved,
  })
}
