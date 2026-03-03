import { Router, Request, Response } from 'express'
import { getWallets, getWalletCounts, createEphemeralWallet, getTrades, getVault, getSignals, getStats } from '../db/index'
import { broadcast } from '../ws/index'

const router = Router()

router.get('/health', (_: Request, res: Response) => {
  res.json({ ok: true, ts: Date.now(), agent: 'PhantomVault', version: '0.1.0' })
})

router.get('/stats', (_: Request, res: Response) => { res.json(getStats()) })
router.get('/wallets', (_: Request, res: Response) => { res.json(getWallets()) })
router.get('/wallets/counts', (_: Request, res: Response) => { res.json(getWalletCounts()) })

router.post('/wallets/generate', (req: Request, res: Response) => {
  const count = Math.min(parseInt(req.body.count || '1'), 10)
  const generated = []
  for (let i = 0; i < count; i++) {
    const w = createEphemeralWallet()
    generated.push(w)
    broadcast({ type: 'wallet_generated', data: w })
  }
  res.json({ generated, count })
})

router.get('/trades', (_: Request, res: Response) => { res.json(getTrades()) })
router.get('/vault', (_: Request, res: Response) => { res.json(getVault()) })

// x402-gated signals
router.get('/signals', (req: Request, res: Response) => {
  const receipt = req.headers['x-402-receipt']
  if (!receipt) {
    return res.status(402).json({
      error: 'Payment required',
      accepts: [{
        scheme: 'exact',
        network: process.env.X402_NETWORK || 'base-sepolia',
        maxAmountRequired: String(Math.floor((parseFloat(process.env.X402_PRICE_USD||'0.01')) * 1e6)),
        resource: req.path,
        description: 'PhantomVault trade signal',
        mimeType: 'application/json',
        payTo: process.env.X402_RECEIVER || '',
        maxTimeoutSeconds: 300,
        asset: '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
      }],
    })
  }
  res.json(getSignals())
})

export default router
