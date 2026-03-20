import { NextResponse } from 'next/server'
import { startPolymarketWS, isWSRunning } from '@/lib/polymarket-ws'

export const dynamic = 'force-dynamic'

export async function GET() {
  if (isWSRunning()) {
    return NextResponse.json({ status: 'already_running', message: 'WebSocket is already connected.' })
  }

  startPolymarketWS()
  return NextResponse.json({ status: 'started', message: 'WebSocket connection initiated. Watch your terminal.' })
}
