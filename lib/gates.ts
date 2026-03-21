// lib/gates.ts — Three hard gates. Every trade runs through these in order.

import { lookupMarket, MarketInfo } from './market-cache'

// ── profile cache ─────────────────────────────────────────────────────────────
// Cache wallet profiles for 5 minutes to avoid repeat lookups for active wallets
interface CachedProfile { data: Record<string, unknown>; expiresAt: number }
const profileCache = new Map<string, CachedProfile>()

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
  tradeCount:      number
  sportsRoi:       number
  totalRoi:        number
  winRate:         number
  avgTradeSize:    number
  totalProfit:     number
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

  console.log(`[GATE 1 PASS] ${market.title} — Sports`)

  // Pre-filter: minimum trade size $10,000 USDC (size is in shares × price)
  const usdcValue = Number(trade.size) * Number(trade.price)
  if (usdcValue < 10000) return

  // Pre-filter: minimum market liquidity $80,000
  if (market.liquidity < 80_000) {
    console.log(`[LIQUIDITY FAIL] ${market.title} — $${market.liquidity.toLocaleString()} liquidity, need $80k+`)
    return
  }
  console.log(`[LIQUIDITY PASS] ${market.title} — $${market.liquidity.toLocaleString()} liquidity`)

  // Pre-filter: price must be between 0.15 and 0.75
  const price = Number(trade.price)
  if (price < 0.15 || price > 0.75) return

  // Pre-filter: spread must be under 5%
  const spread = Number(trade.best_ask) - Number(trade.best_bid)
  if (spread > 0.05) return

  // All pre-filters passed — run gates 2 + 3 async, no queue
  runGates2and3(trade, market, usdcValue).catch(err =>
    console.error('[GATES ERROR]', err)
  )
}

// ── Wallet lookup via Polymarket data API ─────────────────────────────────────

async function getWalletFromHash(hash: string): Promise<string | null> {
  try {
    const url = `https://data-api.polymarket.com/trades?hash=${hash}`
    const res = await fetch(url)
    if (!res.ok) {
      console.log(`[WALLET FAIL] HTTP ${res.status} for hash ${hash}`)
      return null
    }
    const trades = await res.json() as Record<string, unknown>[]
    const wallet = String(trades?.[0]?.proxyWallet ?? '')
    if (!wallet) {
      console.log(`[WALLET FAIL] No proxyWallet in response for hash ${hash}`)
      return null
    }
    console.log(`[WALLET FOUND] ${wallet}`)
    return wallet
  } catch (err) {
    console.log(`[WALLET ERROR] hash=${hash} — ${err}`)
    return null
  }
}

// ── Gates 2 + 3 ───────────────────────────────────────────────────────────────

async function runGates2and3(trade: Trade, market: MarketInfo, usdcValue: number): Promise<void> {

  // ── Wallet lookup via Polymarket data API ────────────────────────────────────
  const walletAddress = await getWalletFromHash(trade.hash)
  if (!walletAddress) return

  // ── Gate 2 + 3: Wallet profile ──────────────────────────────────────────────
  let tradeCount       = 0
  let sportsRoi        = 0
  let totalRoi         = 0
  let winRate          = 0
  let avgTradeSize     = 0
  let totalProfit      = 0
  let sportsTradeCount = 0

  try {
    let p: Record<string, unknown> = {}
    const cached = profileCache.get(walletAddress)

    if (cached && cached.expiresAt > Date.now()) {
      p = cached.data
    } else {
      const profileUrl = `https://data-api.polymarket.com/profiles?address=${walletAddress}`
      const profileRes = await fetch(profileUrl)
      if (profileRes.status === 404) {
        console.log(`[GATE 2 FAIL] ${walletAddress} — no profile found`)
        return
      }
      if (!profileRes.ok) throw new Error(`HTTP ${profileRes.status} from ${profileUrl}`)
      const profileRaw = await profileRes.json()
      console.log('[PROFILE RAW]', JSON.stringify(profileRaw).slice(0, 600))
      const profiles = Array.isArray(profileRaw)
        ? profileRaw as Record<string, unknown>[]
        : [profileRaw as Record<string, unknown>]
      p = profiles[0] ?? {}
      profileCache.set(walletAddress, { data: p, expiresAt: Date.now() + 5 * 60_000 })
    }

    tradeCount       = Number(p.tradesCount ?? p.trade_count ?? p.numTrades ?? p.totalTrades ?? 0)
    totalRoi         = Number(p.roi ?? p.totalRoi ?? p.total_roi ?? 0)
    sportsRoi        = Number(p.sportsRoi ?? p.sports_roi ?? 0)
    winRate          = Number(p.winRate ?? p.win_rate ?? 0)
    avgTradeSize     = Number(p.avgTradeSize ?? p.avg_trade_size ?? 0)
    totalProfit      = Number(p.profit ?? p.totalProfit ?? p.pnl ?? p.total_profit ?? 0)
    sportsTradeCount = Number(p.sportsTradesCount ?? p.sports_trades ?? 0)

    if (Math.abs(totalRoi)  <= 1) totalRoi  *= 100
    if (Math.abs(sportsRoi) <= 1) sportsRoi *= 100

  } catch (err) {
    console.error(`[PROFILE ERROR] wallet=${walletAddress} — ${err}`)
    return
  }

  // Gate 2 — minimum 1,000 total trades
  if (tradeCount < 1000) {
    console.log(`[GATE 2 FAIL] ${walletAddress} — ${tradeCount} trades, need 1,000+`)
    return
  }
  console.log(`[GATE 2 PASS] ${walletAddress} — ${tradeCount} trades`)

  // Gate 3 — minimum 4% sports ROI (fallback to total ROI if < 500 sports trades)
  const roiToCheck = sportsTradeCount >= 500 ? sportsRoi : totalRoi
  const roiLabel   = sportsTradeCount >= 500 ? 'Sports' : 'Total'

  if (roiToCheck < 4) {
    console.log(`[GATE 3 FAIL] ${walletAddress} — ${roiLabel} ROI: ${roiToCheck.toFixed(2)}%, need 4%+`)
    return
  }
  console.log(`[GATE 3 PASS] ${walletAddress} — ${roiLabel} ROI: ${roiToCheck.toFixed(2)}%`)

  // ── All gates passed ────────────────────────────────────────────────────────
  console.log(`\n🚨 [ALL GATES PASSED] ${walletAddress} — ${market.title} — $${usdcValue.toLocaleString()} USDC — ${roiLabel} ROI: ${roiToCheck.toFixed(2)}%\n`)

  const result: GateResult = {
    walletAddress,
    tradeCount,
    sportsRoi,
    totalRoi,
    winRate,
    avgTradeSize,
    totalProfit,
    tradeSize:       usdcValue,
    tradePrice:      Number(trade.price),
    tradeSide:       trade.side,
    marketId:        market.conditionId,
    marketTitle:     market.title,
    marketUrl:       market.url,
    marketLiquidity: market.liquidity,
  }

  console.log('[GATE RESULT]', JSON.stringify(result, null, 2))
}
