// lib/request-queue.ts
// Simple rate limiter for Polymarket data API calls.
// Enforces a minimum gap between requests and caps concurrent in-flight calls.

const MIN_GAP_MS   = 1200  // minimum ms between requests
const MAX_INFLIGHT = 1     // max concurrent requests at once

let lastSent    = 0
let inFlight    = 0
const queue: Array<() => void> = []

function drain() {
  if (queue.length === 0) return
  if (inFlight >= MAX_INFLIGHT) return

  const now  = Date.now()
  const wait = Math.max(0, lastSent + MIN_GAP_MS - now)

  setTimeout(() => {
    if (queue.length === 0) return
    const next = queue.shift()!
    lastSent = Date.now()
    inFlight++
    next()
  }, wait)
}

/** Wraps a fetch call in the rate limiter queue. */
export function queuedFetch(url: string, init?: RequestInit): Promise<Response> {
  return new Promise((resolve, reject) => {
    queue.push(() => {
      console.log(`[QUEUE] → ${url.slice(0, 80)}`)
      fetch(url, init)
        .then(resolve)
        .catch(reject)
        .finally(() => {
          inFlight--
          drain()
        })
    })
    drain()
  })
}

export function queueLength(): number {
  return queue.length
}
