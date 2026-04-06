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
  _approvedWallets?:  Set<string>
  _candidateWallets?: Set<string>
  _rejectedWallets?:  Set<string>
}
g._approvedWallets  ??= new Set<string>()
g._candidateWallets ??= new Set<string>()
g._rejectedWallets  ??= new Set<string>()

export const approvedWallets  = g._approvedWallets
export const candidateWallets = g._candidateWallets
export const rejectedWallets  = g._rejectedWallets

// ── Load approved wallets from Supabase at startup ────────────────────────────
export async function loadApprovedWallets(): Promise<void> {
  const { error } = await supabase
    .from('smart_wallets')
    .select('address')
    .eq('approved', true)

  if (error) {
    console.error('[Scorer] Failed to load approved wallets:', error.message)
    return
  }

  const { data: allWallets } = await supabase
    .from('smart_wallets')
    .select('address, approved')

  for (const row of allWallets ?? []) {
    if (row.approved) approvedWallets.add(row.address)
    else rejectedWallets.add(row.address)
  }
  console.log(`[Scorer] Loaded ${approvedWallets.size} approved, ${rejectedWallets.size} rejected wallets from DB`)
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

  if (tradeCount < 450) {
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

  if (roiData.roi < 5) {
    return { tradeCount, totalRoi: roiData.roi, winRate: 0, approved: false }
  }

  return { tradeCount, totalRoi: roiData.roi, winRate: 0, approved: true }
}

// ── Main scorer job ───────────────────────────────────────────────────────────
export async function runScorerJob(): Promise<{ scored: number; approved: number }> {
  const toScore = Array.from(candidateWallets)

  if (toScore.length === 0) {
    console.log('[Scorer] No candidates to score')
    return { scored: 0, approved: 0 }
  }

  // Filter out wallets already scored in DB
  const { data: existing } = await supabase
    .from('smart_wallets')
    .select('address')
    .in('address', toScore)
  const alreadyScored = new Set((existing ?? []).map(r => r.address))
  const fresh = toScore.filter(a => !alreadyScored.has(a))

  if (fresh.length === 0) {
    console.log('[Scorer] All candidates already scored — clearing queue')
    for (const a of toScore) candidateWallets.delete(a)
    return { scored: 0, approved: 0 }
  }

  console.log(`[Scorer] Scoring ${fresh.length} candidate wallets (${alreadyScored.size} already in DB)...`)
  let newlyApproved = 0

  for (const address of fresh) {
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

      // Only remove from queue after successful score
      candidateWallets.delete(address)

      if (result.approved) {
        approvedWallets.add(address)
        newlyApproved++
        console.log(`[Scorer] ✓ APPROVED ${address} — ${result.tradeCount} trades, ${result.totalRoi.toFixed(2)}% ROI`)
      } else {
        rejectedWallets.add(address)
        console.log(`[Scorer] ✗ REJECTED ${address} — ${result.tradeCount} trades, ${result.totalRoi.toFixed(2)}% ROI`)
      }
    } catch (err) {
      console.error(`[Scorer] Error scoring ${address}:`, err)
      // Leave in queue on error — will retry next time
    }
  }

  console.log(`[Scorer] Done — ${newlyApproved} newly approved, ${approvedWallets.size} total approved wallets`)
  return { scored: fresh.length, approved: newlyApproved }
}

// ── Daily rescore: re-scores every wallet already in the DB ──────────────────
export async function runDailyRescore(): Promise<{ rescored: number; approved: number; revoked: number }> {
  const { data: allRows, error } = await supabase
    .from('smart_wallets')
    .select('address')

  if (error || !allRows?.length) {
    console.log('[Rescore] No wallets in DB to rescore')
    return { rescored: 0, approved: 0, revoked: 0 }
  }

  console.log(`[Rescore] Starting daily rescore of ${allRows.length} wallets...`)
  let newlyApproved = 0
  let revoked = 0

  for (const row of allRows) {
    const address = row.address
    try {
      const result = await scoreWallet(address)

      await supabase.from('smart_wallets').upsert({
        address,
        trade_count:    result.tradeCount,
        total_roi:      result.totalRoi,
        win_rate:       result.winRate,
        last_scored_at: new Date().toISOString(),
        approved:       result.approved,
      })

      if (result.approved && !approvedWallets.has(address)) {
        approvedWallets.add(address)
        rejectedWallets.delete(address)
        newlyApproved++
        console.log(`[Rescore] ✓ NOW APPROVED ${address} — ${result.totalRoi.toFixed(2)}% ROI`)
      } else if (!result.approved && approvedWallets.has(address)) {
        approvedWallets.delete(address)
        rejectedWallets.add(address)
        revoked++
        console.log(`[Rescore] ✗ REVOKED ${address} — ${result.totalRoi.toFixed(2)}% ROI`)
      }
    } catch (err) {
      console.error(`[Rescore] Error on ${address}:`, err)
    }
  }

  console.log(`[Rescore] Done — ${newlyApproved} newly approved, ${revoked} revoked, ${approvedWallets.size} total approved`)
  return { rescored: allRows.length, approved: newlyApproved, revoked }
}

// ── Auto-scorer: runs every 30 min, skips if nothing to score ─────────────────
setInterval(async () => {
  if (candidateWallets.size === 0) return
  console.log(`[Scorer] Auto-run triggered — ${candidateWallets.size} candidates pending`)
  await runScorerJob()
}, 30 * 60 * 1000)
