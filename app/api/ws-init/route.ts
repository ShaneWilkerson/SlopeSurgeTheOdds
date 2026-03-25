import { NextResponse } from 'next/server'
import { startPolymarketWS, isWSRunning } from '@/lib/polymarket-ws'
import { loadApprovedWallets } from '@/lib/wallet-scorer'

export const dynamic = 'force-dynamic'

export async function GET() {
  if (isWSRunning()) {
    return NextResponse.json({ status: 'already_running', message: 'WebSocket is already connected.' })
  }

  await loadApprovedWallets()
  startPolymarketWS()
  return NextResponse.json({ status: 'started', message: 'WebSocket connection initiated. Watch your terminal.' })
}
