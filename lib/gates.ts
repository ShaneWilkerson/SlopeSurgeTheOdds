// lib/gates.ts — Three hard gates. Every trade runs through these in order.

import { lookupMarket, MarketInfo } from './market-cache'
import { approvedWallets, candidateWallets } from './wallet-scorer'
import { queuedFetch } from './request-queue'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// ── hash → wallet cache ────────────────────────────────────────────────────────
// Avoid re-fetching the same hash twice (same trade can arrive on YES + NO token)
const hashToWallet = new Map<string, string>()

// ─────────────────────────────────────────────────────────────────────────────

export interface Trade {
  asset_id: string
  price:    string
  size:     string
  side:     string
  hash:     string
  best_bid: string
  best_ask: string
  market:   string
}

export interface GateResult {
  walletAddress:   string
  tradeSize:       number
  tradePrice:      number
  tradeSide:       string
  marketId:        string
  marketTitle:     string
  marketUrl:       string
  marketLiquidity: number
}

// ── Gate 1 (sync, free) ───────────────────────────────────────────────────────

export function runGates(trade: Trade): void {
  // Gate 1 — pure memory lookup, zero REST calls, Sports only
  const market = lookupMarket(trade.asset_id)
  if (!market) return

  const usdcValue = Number(trade.size) * Number(trade.price)
  if (usdcValue < 5_000) return

  const hoursToClose = (market.closeTime - Date.now()) / 3_600_000
  if (hoursToClose < 0 || hoursToClose > 48) return

  if (market.liquidity < 60_000) return

  console.log(`\n[PRE-FILTER PASSED] ${market.title}`)
  console.log(`  BET SIZE   $${usdcValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}`)
  console.log(`  CLOSE TIME ${hoursToClose.toFixed(1)}h away`)
  console.log(`  LIQUIDITY  $${market.liquidity.toLocaleString(undefined, { maximumFractionDigits: 0 })}`)
  console.log(`  → Resolving wallet...`)

  // All pre-filters passed — resolve wallet and check approved set
  resolveAndCheck(trade, market, usdcValue).catch(err =>
    console.error('[GATES ERROR]', err)
  )
}

// ── Wallet lookup via Polymarket data API ─────────────────────────────────────

async function getWalletFromHash(hash: string, assetId: string): Promise<string | null> {
  try {
    const url = `https://data-api.polymarket.com/trades?hash=${hash}`
    const res = await queuedFetch(url)
    if (!res.ok) {
      console.log(`[WALLET FAIL] HTTP ${res.status} for hash ${hash}`)
      return null
    }
    const trades = await res.json() as Record<string, unknown>[]
    // Match by asset_id — one block can contain many trades from different wallets
    const match = trades.find(t => String(t.asset ?? '') === assetId) ?? trades[0]
    const wallet = String(match?.proxyWallet ?? '')
    if (!wallet) {
      console.log(`[WALLET FAIL] No proxyWallet in response for hash ${hash}`)
      return null
    }
    console.log(`[WALLET FOUND] ${wallet.slice(0, 10)}...`)
    return wallet
  } catch (err) {
    console.log(`[WALLET ERROR] hash=${hash} — ${err}`)
    return null
  }
}

// ── Resolve wallet + check approved set ──────────────────────────────────────

async function resolveAndCheck(trade: Trade, market: MarketInfo, usdcValue: number): Promise<void> {
  let walletAddress = hashToWallet.get(trade.hash) ?? ''
  console.log(`[HASH] ${trade.hash.slice(0, 16)}... cached=${!!hashToWallet.get(trade.hash)}`)
  if (!walletAddress) {
    const found = await getWalletFromHash(trade.hash, trade.asset_id)
    if (!found) return
    walletAddress = found
    hashToWallet.set(trade.hash, walletAddress)
  }

  // Gate 2+3: check pre-computed approved set (O(1), no API calls)
  if (approvedWallets.has(walletAddress)) {
    console.log(`\n🚨 [SMART MONEY] ${walletAddress} — ${market.title} — $${usdcValue.toLocaleString(undefined, { maximumFractionDigits: 0 })} USDC\n`)

    const result: GateResult = {
      walletAddress,
      tradeSize:       usdcValue,
      tradePrice:      Number(trade.price),
      tradeSide:       trade.side,
      marketId:        market.conditionId,
      marketTitle:     market.title,
      marketUrl:       market.url,
      marketLiquidity: market.liquidity,
    }

    console.log('[GATE RESULT]', JSON.stringify(result, null, 2))

    // Fetch wallet stats from DB for display
    const { data: walletRow } = await supabase
      .from('smart_wallets')
      .select('total_roi, trade_count')
      .eq('address', walletAddress)
      .single()

    // Write signal to Supabase
    const { error: insertErr } = await supabase.from('signals').insert({
      wallet_address:   result.walletAddress,
      market_id:        result.marketId,
      market_title:     result.marketTitle,
      market_url:       result.marketUrl,
      market_liquidity: result.marketLiquidity,
      trade_size:       result.tradeSize,
      trade_price:      result.tradePrice,
      trade_side:       result.tradeSide,
      wallet_roi:       walletRow?.total_roi ?? null,
      wallet_trades:    walletRow?.trade_count ?? null,
    })
    if (insertErr) console.error('[GATES] Failed to insert signal:', insertErr.message)
    else console.log('[GATES] Signal written to DB')

    return
  }

  // Unknown wallet — queue for batch scoring, drop this trade
  if (!candidateWallets.has(walletAddress)) {
    candidateWallets.add(walletAddress)
    console.log(`[CANDIDATE] ${walletAddress} queued for scoring (${candidateWallets.size} pending)`)
  }
}
