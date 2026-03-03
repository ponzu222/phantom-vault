import { WebSocketServer, WebSocket } from 'ws'
import http from 'http'

let wss: WebSocketServer

export function initWebSocket(server: http.Server) {
  wss = new WebSocketServer({ server, path: '/ws' })
  wss.on('connection', (socket) => {
    socket.send(JSON.stringify({ type: 'connected', agent: 'PhantomVault' }))
    socket.on('close', () => {})
    socket.on('error', (e) => console.error('[WS]', e.message))
  })
  // Simulate live trade ticks
  setInterval(() => {
    const pairs = ['ETH/USDC', 'BRETT/ETH', 'TOSHI/ETH']
    broadcast({
      type: 'trade_tick',
      data: {
        pair: pairs[Math.floor(Math.random() * pairs.length)],
        direction: Math.random() > 0.5 ? 'buy' : 'sell',
        amount: +(Math.random() * 0.3).toFixed(4),
        ts: Date.now(),
      },
    })
  }, 12000)
}

export function broadcast(data: object) {
  if (!wss) return
  const msg = JSON.stringify(data)
  wss.clients.forEach((c) => { if (c.readyState === WebSocket.OPEN) c.send(msg) })
}
