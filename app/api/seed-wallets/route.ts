import { NextRequest, NextResponse } from 'next/server'
import { candidateWallets, runScorerJob } from '@/lib/wallet-scorer'

export const dynamic = 'force-dynamic'

// POST /api/seed-wallets
// Runs leaderboard wallets through the same scorer as auto-discovered wallets.
// Body: { "wallets": ["0xabc...", "0xdef...", ...] }
export async function POST(req: NextRequest) {
  const body = await req.json() as { wallets?: string[] }
  const wallets = body.wallets

  if (!Array.isArray(wallets) || wallets.length === 0) {
    return NextResponse.json({ error: 'Provide a "wallets" array' }, { status: 400 })
  }

  for (const address of wallets) {
    const clean = address.trim().toLowerCase()
    if (clean.startsWith('0x')) candidateWallets.add(clean)
  }

  console.log(`[Seeder] Queued ${wallets.length} wallets for scoring`)

  const result = await runScorerJob()

  return NextResponse.json({
    status:    'done',
    submitted: wallets.length,
    scored:    result.scored,
    approved:  result.approved,
  })
}
