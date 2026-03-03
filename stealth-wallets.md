/**
 * x402-gated signal market.
 */
export interface Signal {
  id: string
  pair: string
  direction: 'buy' | 'sell'
  conviction: number
  priceUsdc: number
  createdAt: number
}

export function generateSignal(): Signal {
  const pairs = ['ETH/USDC', 'BRETT/ETH', 'TOSHI/ETH']
  return {
    id: Math.random().toString(36).slice(2),
    pair: pairs[Math.floor(Math.random() * pairs.length)],
    direction: Math.random() > 0.5 ? 'buy' : 'sell',
    conviction: 60 + Math.floor(Math.random() * 35),
    priceUsdc: 0.01,
    createdAt: Date.now(),
  }
}
