// lib/blockchain.ts
// Fetches accurate wallet ROI from the Polymarket PNL subgraph (Goldsky).
// realizedPnl and totalBought are stored in 6-decimal USDC (divide by 1e6).

const PNL_SUBGRAPH = 'https://api.goldsky.com/api/public/project_cl6mb8i9h0003e201j6li0diw/subgraphs/pnl-subgraph/0.0.14/gn'

interface SubgraphPosition {
  realizedPnl: string
  totalBought:  string
  amount:       string
  avgPrice:     string
}

// Paginate through all userPositions for a wallet.
// Uses id range (id_gte / id_lt) since the user field may not be indexed.
export async function getWalletROI(address: string): Promise<{
  totalSpent:  number   // USDC spent across all positions
  totalPnl:    number   // realized P&L in USDC
  roi:         number   // percentage
  positions:   number   // number of positions found
}> {
  const lower   = address.toLowerCase()
  // Hex addresses end in 0-9 / a-f, so appending 'g' gives a clean upper bound
  const idStart = `${lower}-`
  const idEnd   = `${lower}g`

  const all: SubgraphPosition[] = []
  let skip = 0
  const PAGE = 1000

  while (true) {
    const query = `{
      userPositions(
        first: ${PAGE}
        skip: ${skip}
        where: { id_gte: "${idStart}", id_lt: "${idEnd}" }
      ) {
        realizedPnl
        totalBought
        amount
        avgPrice
      }
    }`

    const res = await fetch(PNL_SUBGRAPH, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ query }),
      cache:   'no-store',
    })

    if (!res.ok) {
      console.error(`[Blockchain] Subgraph HTTP ${res.status}`)
      break
    }

    const json = await res.json() as { data?: { userPositions: SubgraphPosition[] } }
    const page = json.data?.userPositions ?? []
    all.push(...page)

    if (page.length < PAGE) break   // last page
    skip += PAGE
  }

  if (all.length === 0) {
    return { totalSpent: 0, totalPnl: 0, roi: 0, positions: 0 }
  }

  // totalBought = shares held (6-decimal), NOT USDC cost
  // avgPrice    = entry price (6-decimal, e.g. 500000 = $0.50)
  // realizedPnl = net P&L in USDC (6-decimal):
  //   > 0  → WIN  (payout minus cost, settled)
  //   < 0  → LOSS (officially settled, shares gone, realizedPnl is negative cost)
  //   = 0  → OPEN or ABANDONED (amount > 0 means still holding)
  //
  // Category A — Wins:        realizedPnl > 0, amount ≈ 0
  // Category B — Settled loss: realizedPnl < 0, amount ≈ 0
  // Category C — Open/abandoned: realizedPnl = 0, amount > 0

  const meaningful = all.filter(p => Number(p.totalBought) > 0)

  // Category A: win net profit (already payout-minus-cost)
  const winProfits = meaningful
    .filter(p => Number(p.realizedPnl) > 0)
    .reduce((s, p) => s + Number(p.realizedPnl) / 1e6, 0)

  // Category B: officially settled losses (negative realizedPnl, amount=0)
  const settledLossPnl = meaningful
    .filter(p => Number(p.realizedPnl) < 0 && Number(p.amount) === 0)
    .reduce((s, p) => s + Number(p.realizedPnl) / 1e6, 0)  // already negative

  // Category C: open/abandoned positions — conservatively treat as full loss
  const abandonedCosts = meaningful
    .filter(p => Number(p.realizedPnl) === 0 && Number(p.amount) > 0)
    .reduce((s, p) => s + (Number(p.totalBought) / 1e6) * (Number(p.avgPrice) / 1e6), 0)

  // Total invested = win buy costs + settled loss costs + abandoned costs
  const winBuyCosts = meaningful
    .filter(p => Number(p.realizedPnl) > 0)
    .reduce((s, p) => s + (Number(p.totalBought) / 1e6) * (Number(p.avgPrice) / 1e6), 0)

  const settledLossCosts = meaningful
    .filter(p => Number(p.realizedPnl) < 0 && Number(p.amount) === 0)
    .reduce((s, p) => s + (Number(p.totalBought) / 1e6) * (Number(p.avgPrice) / 1e6), 0)

  const totalSpent = winBuyCosts + settledLossCosts + abandonedCosts
  const totalPnl   = winProfits + settledLossPnl - abandonedCosts
  const roi        = totalSpent > 0 ? (totalPnl / totalSpent) * 100 : 0

  return { totalSpent, totalPnl, roi, positions: all.length }
}
