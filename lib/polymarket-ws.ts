import WebSocket from 'ws'

const WS_URL = 'wss://ws-subscriptions-clob.polymarket.com/ws/market'
const GAMMA_MARKETS_URL = 'https://gamma-api.polymarket.com/markets?active=true&closed=false&limit=100'

let ws: WebSocket | null = null
let pingInterval: ReturnType<typeof setInterval> | null = null
let isConnecting = false

async function fetchActiveTokenIds(): Promise<string[]> {
  try {
    const res = await fetch(GAMMA_MARKETS_URL)
    const markets = await res.json() as Array<{ tokens?: Array<{ token_id: string }> }>
    const ids: string[] = []
    for (const market of markets) {
      if (market.tokens) {
        for (const token of market.tokens) {
          if (token.token_id) ids.push(token.token_id)
        }
      }
    }
    console.log(`[SlopeSurge] Fetched ${ids.length} token IDs from ${markets.length} active markets`)
    return ids
  } catch (err) {
    console.error('[SlopeSurge] Failed to fetch markets:', err)
    return []
  }
}

async function connect() {
  if (isConnecting || (ws && ws.readyState === WebSocket.OPEN)) return
  isConnecting = true

  const assetIds = await fetchActiveTokenIds()
  if (assetIds.length === 0) {
    console.error('[SlopeSurge] No token IDs fetched — aborting connection')
    isConnecting = false
    return
  }

  ws = new WebSocket(WS_URL)

  ws.on('open', () => {
    isConnecting = false
    console.log('\n[SlopeSurge] WebSocket connected — listening for trades...\n')

    ws!.send(JSON.stringify({
      type: 'market',
      assets_ids: assetIds,
      custom_feature_enabled: true,
    }))

    // heartbeat required every 10s
    pingInterval = setInterval(() => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send('PING')
      }
    }, 10000)
  })

  ws.on('message', (data: WebSocket.RawData) => {
    const raw = data.toString()

    if (raw === 'PONG') return // heartbeat ack — ignore

    try {
      const parsed = JSON.parse(raw)
      const events: unknown[] = Array.isArray(parsed) ? parsed : [parsed]

      for (const event of events) {
        const e = event as Record<string, unknown>
        if (e.event_type !== 'trade') continue

        const timestamp = new Date().toISOString()
        const wallet    = (e.maker ?? e.taker ?? 'unknown') as string
        const market    = (e.market_id ?? e.asset_id ?? 'unknown') as string
        const direction = (e.outcome ?? e.side ?? 'unknown') as string
        const amount    = e.size as string ?? '0'
        const price     = e.price as string ?? '0'

        console.log(
          `[${timestamp}]` +
          `  wallet=${wallet}` +
          `  market=${market}` +
          `  side=${direction.toUpperCase()}` +
          `  size=$${Number(amount).toLocaleString()}` +
          `  price=${price}`
        )
      }
    } catch {
      // non-JSON — ignore
    }
  })

  ws.on('close', () => {
    isConnecting = false
    ws = null
    if (pingInterval) { clearInterval(pingInterval); pingInterval = null }
    console.log('[SlopeSurge] WebSocket disconnected — reconnecting in 5s...')
    setTimeout(connect, 5000)
  })

  ws.on('error', (err) => {
    console.error('[SlopeSurge] WebSocket error:', err.message)
    ws?.terminate()
  })
}

export function startPolymarketWS() {
  connect()
}

export function isWSRunning(): boolean {
  return ws !== null && ws.readyState === WebSocket.OPEN
}
