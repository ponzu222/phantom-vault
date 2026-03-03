/**
 * Ephemeral wallet engine.
 * Keys are generated in-memory ONLY — never persisted to disk, DB, or logs.
 */
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'

export interface EphemeralWallet {
  address: `0x${string}`
  privateKey: `0x${string}`
  createdAt: number
}

/** Generate a fresh ephemeral wallet. Use immediately, then call destroy(). */
export function generate(): EphemeralWallet {
  const privateKey = generatePrivateKey()
  const account = privateKeyToAccount(privateKey)
  return { address: account.address, privateKey, createdAt: Date.now() }
}

/** Wipe the private key reference. The address can be stored safely. */
export function destroy(wallet: EphemeralWallet): void {
  ;(wallet as any).privateKey = null
  console.log(`[stealth] retired ${wallet.address}`)
}
