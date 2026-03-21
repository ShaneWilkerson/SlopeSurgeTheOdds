import WebSocket from 'ws'

const urls = [
  'wss://ws-subscriptions-clob.polymarket.com/ws/market',
  'wss://ws-subscriptions-clob.polymarket.com/ws/',
  'wss://ws-subscriptions-clob.polymarket.com/',
  'wss://ws-live-data.polymarket.com',
]

async function testUrl(url) {
  return new Promise((resolve) => {
    console.log(`\nTesting: ${url}`)
    const ws = new WebSocket(url)
    const timeout = setTimeout(() => {
      ws.terminate()
      resolve({ url, result: 'TIMEOUT (no error — may be working)' })
    }, 4000)

    ws.on('open', () => {
      clearTimeout(timeout)
      console.log(`  ✓ CONNECTED: ${url}`)
      ws.send('PING')
      setTimeout(() => { ws.terminate(); resolve({ url, result: 'CONNECTED' }) }, 1000)
    })
    ws.on('message', (data) => {
      console.log(`  → message: ${data.toString().slice(0, 100)}`)
    })
    ws.on('error', (err) => {
      clearTimeout(timeout)
      console.log(`  ✗ ERROR: ${err.message}`)
      resolve({ url, result: `ERROR: ${err.message}` })
    })
  })
}

for (const url of urls) {
  await testUrl(url)
}

console.log('\nDone.')
