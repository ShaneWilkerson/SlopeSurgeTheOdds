// lib/market-cache.ts
// Builds an in-memory lookup table of all active Sports markets.
// Gate 1 is a pure Set lookup — zero REST calls per trade.

export interface MarketInfo {
  conditionId: string
  title:       string
  url:         string
  category:    'Sports'
  liquidity:   number
}

// ── module-level state ────────────────────────────────────────────────────────

const marketByAssetId = new Map<string, MarketInfo>()

let initialized = false

const SPORTS_TAG_ID = 100639

// ── internal helpers ──────────────────────────────────────────────────────────

async function buildCache(): Promise<void> {
  marketByAssetId.clear()

  const url = `https://gamma-api.polymarket.com/markets?tag_id=${SPORTS_TAG_ID}&active=true&closed=false&limit=500`
  const res  = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching sports markets`)
  const markets = (await res.json()) as Record<string, unknown>[]

  // Log first market to confirm liquidity field name
  if (markets.length > 0) {
    const sample = markets[0]
    console.log('[Cache] Liquidity fields:', {
      liquidity:     sample.liquidity,
      liquidityClob: sample.liquidityClob,
      liquidityNum:  sample.liquidityNum,
    })
  }

  let tokenCount = 0

  for (const m of markets) {
    const conditionId = String(m.conditionId ?? m.condition_id ?? '')
    const title       = String(m.question ?? m.title ?? 'unknown')
    const slug        = String(m.slug ?? '')
    const url         = slug ? `https://polymarket.com/event/${slug}` : ''
    const liquidity   = Number(m.liquidityClob ?? m.liquidityNum ?? m.liquidity ?? 0)

    let tokenIds: string[] = []
    const raw = m.clobTokenIds
    if (Array.isArray(raw)) {
      tokenIds = raw.map(String)
    } else if (typeof raw === 'string' && raw.length > 0) {
      try { tokenIds = JSON.parse(raw) } catch { tokenIds = [raw] }
    }

    const info: MarketInfo = { conditionId, title, url, category: 'Sports', liquidity }

    for (const id of tokenIds) {
      if (!id) continue
      marketByAssetId.set(id, info)
      tokenCount++
    }
  }

  console.log(`[Cache] Market cache loaded — ${markets.length} sports markets → ${tokenCount} token IDs`)
}

// ── public API ────────────────────────────────────────────────────────────────

export async function initMarketCache(): Promise<void> {
  if (initialized) return
  initialized = true

  await buildCache()

  setInterval(async () => {
    console.log('[Cache] Refreshing market cache...')
    try { await buildCache() }
    catch (err) { console.error('[Cache] Refresh failed:', err) }
  }, 30 * 60 * 1000)
}

/** Gate 1 lookup — O(1), zero network cost. Returns null if not a Sports market. */
export function lookupMarket(assetId: string): MarketInfo | null {
  return marketByAssetId.get(assetId) ?? null
}
