// lib/wallet-scorer.ts
// Batch scores candidate wallets and writes results to Supabase.
// The live trade path just checks the in-memory approvedWallets Set — no API calls.

import { createClient } from '@supabase/supabase-js'
import { queuedFetch } from './request-queue'
import { getWalletROI } from './blockchain'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// ── In-memory approved wallet set ─────────────────────────────────────────────
// Anchored to globalThis so all Next.js route modules share the same instance.
const g = globalThis as typeof globalThis & {
  _approvedWallets?: Set<string>
  _candidateWallets?: Set<string>
}
g._approvedWallets ??= new Set<string>()
g._candidateWallets ??= new Set<string>()

export const approvedWallets  = g._approvedWallets
export const candidateWallets = g._candidateWallets

// ── Load approved wallets from Supabase at startup ────────────────────────────
export async function loadApprovedWallets(): Promise<void> {
  const { data, error } = await supabase
    .from('smart_wallets')
    .select('address')
    .eq('approved', true)

  if (error) {
    console.error('[Scorer] Failed to load approved wallets:', error.message)
    return
  }

  for (const row of data ?? []) approvedWallets.add(row.address)
  console.log(`[Scorer] Loaded ${approvedWallets.size} approved wallets from DB`)
}

// ── Score a single wallet ─────────────────────────────────────────────────────
async function scoreWallet(address: string): Promise<{
  tradeCount: number
  totalRoi:   number
  winRate:    number
  approved:   boolean
}> {
  // Fetch up to 2000 activities (4 pages of 500), stop early if fewer exist
  const allActivity: Record<string, unknown>[] = []
  for (let offset = 0; offset < 2000; offset += 500) {
    const res = await queuedFetch(
      `https://data-api.polymarket.com/activity?user=${address}&limit=500&offset=${offset}`
    )
    if (!res.ok) break
    const page = await res.json() as Record<string, unknown>[]
    allActivity.push(...page)
    if (page.length < 500) break // no more pages
  }

  if (allActivity.length === 0) return { tradeCount: 0, totalRoi: 0, winRate: 0, approved: false }

  const trades = allActivity.filter(
    r => String(r.proxyWallet ?? '').toLowerCase() === address.toLowerCase()
      && r.type === 'TRADE'
  )
  const tradeCount = trades.length

  if (tradeCount < 500) {
    return { tradeCount, totalRoi: 0, winRate: 0, approved: false }
  }

  // Gate 3: get real ROI from Polymarket PNL subgraph (Goldsky)
  const roiData = await getWalletROI(address)
  console.log(`[Scorer]   ${roiData.positions} subgraph positions — ROI ${roiData.roi.toFixed(2)}% ($${roiData.totalPnl.toFixed(0)} PnL on $${roiData.totalSpent.toFixed(0)} spent)`)

  // Reject if subgraph has no data (wallet not indexed) or ROI is negative
  if (roiData.positions === 0) {
    console.log(`[Scorer]   No subgraph data — skipping`)
    return { tradeCount, totalRoi: 0, winRate: 0, approved: false }
  }

  if (roiData.roi <= 0) {
    return { tradeCount, totalRoi: roiData.roi, winRate: 0, approved: false }
  }

  return { tradeCount, totalRoi: roiData.roi, winRate: 0, approved: true }
}

// ── Main scorer job ───────────────────────────────────────────────────────────
export async function runScorerJob(): Promise<{ scored: number; approved: number }> {
  const toScore = Array.from(candidateWallets)
  candidateWallets.clear()

  if (toScore.length === 0) {
    console.log('[Scorer] No candidates to score')
    return { scored: 0, approved: 0 }
  }

  console.log(`[Scorer] Scoring ${toScore.length} candidate wallets...`)
  let newlyApproved = 0

  for (const address of toScore) {
    try {
      const result = await scoreWallet(address)

      const { error: upsertErr } = await supabase.from('smart_wallets').upsert({
        address,
        trade_count:     result.tradeCount,
        total_roi:       result.totalRoi,
        win_rate:        result.winRate,
        last_scored_at:  new Date().toISOString(),
        approved:        result.approved,
      })
      if (upsertErr) console.error('[Scorer] Upsert failed:', upsertErr.message)

      if (result.approved) {
        approvedWallets.add(address)
        newlyApproved++
        console.log(`[Scorer] ✓ APPROVED ${address} — ${result.tradeCount} trades, ${result.totalRoi.toFixed(2)}% ROI`)
      } else {
        console.log(`[Scorer] ✗ REJECTED ${address} — ${result.tradeCount} trades, ${result.totalRoi.toFixed(2)}% ROI`)
      }
    } catch (err) {
      console.error(`[Scorer] Error scoring ${address}:`, err)
    }
  }

  console.log(`[Scorer] Done — ${newlyApproved} newly approved, ${approvedWallets.size} total approved wallets`)
  return { scored: toScore.length, approved: newlyApproved }
}
