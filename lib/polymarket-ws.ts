// Uses Node.js 22+ built-in WebSocket — no npm package, no webpack issues
import { initMarketCache, lookupMarket } from './market-cache'
import { runGates } from './gates'

const WS_URL = 'wss://ws-subscriptions-clob.polymarket.com/ws/market'

let ws: WebSocket | null = null
let pingInterval: ReturnType<typeof setInterval> | null = null
let isConnecting = false
let readyAt = 0

// Deduplicate by hash — Polymarket fires two events per trade (YES + NO token)
const seenHashes = new Set<string>()
setInterval(() => seenHashes.clear(), 5 * 60_000)

async function connect() {
  if (isConnecting || (ws && ws.readyState === WebSocket.OPEN)) return
  isConnecting = true

  await initMarketCache()

  const sportsRes = await fetch('https://gamma-api.polymarket.com/markets?tag_id=100639&active=true&closed=false&limit=500')
  const sportsMarkets = await sportsRes.json() as Record<string, unknown>[]

  const assetIds: string[] = []

  for (const m of sportsMarkets) {
    const raw = m.clobTokenIds
    if (Array.isArray(raw)) {
      assetIds.push(...raw.map(String).filter(Boolean))
    } else if (typeof raw === 'string' && raw.length > 0) {
      try {
        const parsed = JSON.parse(raw) as string[]
        assetIds.push(...parsed.map(String).filter(Boolean))
      } catch { assetIds.push(raw) }
    }
  }

  if (assetIds.length === 0) {
    console.error('[SlopeSurge] No token IDs — aborting')
    isConnecting = false
    return
  }

  console.log(`[SlopeSurge] Subscribing to ${assetIds.length} Sports token IDs`)

  ws = new WebSocket(WS_URL)

  ws.addEventListener('open', () => {
    isConnecting = false
    readyAt = Date.now() + 10000
    console.log('\n[SlopeSurge] WebSocket connected — warming up for 10s...\n')

    ws!.send(JSON.stringify({
      type: 'market',
      assets_ids: assetIds,
      custom_feature_enabled: true,
    }))

    pingInterval = setInterval(() => {
      if (ws && ws.readyState === WebSocket.OPEN) ws.send('PING')
    }, 10000)
  })

  ws.addEventListener('message', (event: MessageEvent) => {
    const raw = String(event.data)
    if (raw === 'PONG') return
    if (Date.now() < readyAt) return // discard initial burst

    try {
      const parsed = JSON.parse(raw)
      const messages: unknown[] = Array.isArray(parsed) ? parsed : [parsed]

      for (const msg of messages) {
        const m = msg as Record<string, unknown>
        if (!Array.isArray(m.price_changes)) continue

        const market  = String(m.market ?? 'unknown')
        const changes = m.price_changes as Array<Record<string, unknown>>

        for (const change of changes) {
          const size = Number(change.size ?? 0)
          if (size === 0) continue

          // Only process BUY side — SELL is always the mirror on the complementary token
          if (String(change.side ?? '').toUpperCase() !== 'BUY') continue

          const hash = String(change.hash ?? '')

          // Deduplicate by hash before anything else
          if (seenHashes.has(hash)) continue
          seenHashes.add(hash)

          const assetId = String(change.asset_id ?? '')
          if (!lookupMarket(assetId)) continue

          const trade = {
            asset_id: assetId,
            price:    String(change.price ?? '0'),
            size:     String(size),
            side:     String(change.side ?? ''),
            hash,
            best_bid: String(change.best_bid ?? '0'),
            best_ask: String(change.best_ask ?? '0'),
            market,
          }

          runGates(trade)
        }
      }
    } catch { /* non-JSON, ignore */ }
  })

  ws.addEventListener('close', () => {
    isConnecting = false
    ws = null
    if (pingInterval) { clearInterval(pingInterval); pingInterval = null }
    console.log('[SlopeSurge] WebSocket disconnected — reconnecting in 5s...')
    setTimeout(connect, 5000)
  })

  ws.addEventListener('error', () => {
    console.error('[SlopeSurge] WebSocket error — will reconnect')
    ws?.close()
  })
}

export function startPolymarketWS() {
  connect()
}

export function isWSRunning(): boolean {
  return ws !== null && ws.readyState === WebSocket.OPEN
}
