import Database from 'better-sqlite3'
import path from 'path'
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../../phantom.db')
let db: Database.Database

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH)
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')
    initSchema()
  }
  return db
}

function initSchema() {
  const d = getDb()
  d.exec(`
    CREATE TABLE IF NOT EXISTS ephemeral_wallets (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      address    TEXT NOT NULL UNIQUE,
      status     TEXT NOT NULL DEFAULT 'ready',
      created_at INTEGER NOT NULL,
      trade_id   TEXT,
      retired_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS trades (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      wallet       TEXT NOT NULL,
      pair         TEXT NOT NULL,
      direction    TEXT NOT NULL,
      amount_eth   REAL NOT NULL,
      status       TEXT NOT NULL DEFAULT 'pending',
      tx_hash      TEXT,
      created_at   INTEGER NOT NULL,
      confirmed_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS signals (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      pair       TEXT NOT NULL,
      direction  TEXT NOT NULL,
      conviction INTEGER NOT NULL,
      price_usdc REAL NOT NULL DEFAULT 0.01,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS vault (
      id          INTEGER PRIMARY KEY DEFAULT 1,
      total_eth   REAL NOT NULL DEFAULT 0,
      exec_pool   REAL NOT NULL DEFAULT 0,
      gas_reserve REAL NOT NULL DEFAULT 0,
      updated_at  INTEGER NOT NULL
    );
    INSERT OR IGNORE INTO vault (id, total_eth, exec_pool, gas_reserve, updated_at)
    VALUES (1, 0, 0, 0, unixepoch());
  `)
  const count = (d.prepare('SELECT COUNT(*) as c FROM ephemeral_wallets').get() as any).c
  if (count === 0) seedDemo()
}

function seedDemo() {
  const d = getDb()
  const now = Math.floor(Date.now() / 1000)
  const pairs = ['ETH/USDC', 'BRETT/ETH', 'TOSHI/ETH']
  for (let i = 0; i < 5; i++) {
    const pk = generatePrivateKey()
    const acct = privateKeyToAccount(pk)
    d.prepare('INSERT OR IGNORE INTO ephemeral_wallets (address, status, created_at) VALUES (?, ?, ?)')
      .run(acct.address, i < 3 ? 'ready' : 'retired', now - i * 3600)
  }
  for (let i = 0; i < 8; i++) {
    d.prepare('INSERT INTO trades (wallet, pair, direction, amount_eth, status, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run('0x' + i.toString().padStart(40,'0'), pairs[i%3], i%2===0?'buy':'sell', +(Math.random()*0.5).toFixed(4), 'confirmed', now - i*7200)
  }
  for (let i = 0; i < 4; i++) {
    d.prepare('INSERT INTO signals (pair, direction, conviction, price_usdc, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(pairs[i%3], i%2===0?'buy':'sell', 70+i*5, 0.01, now - i*1800)
  }
  d.prepare('UPDATE vault SET total_eth=?, exec_pool=?, gas_reserve=?, updated_at=? WHERE id=1')
    .run(2.41, 1.446, 0.723, now)
}

export const getWallets = () => getDb().prepare('SELECT * FROM ephemeral_wallets ORDER BY created_at DESC LIMIT 50').all()
export const getWalletCounts = () => {
  const d = getDb()
  return {
    ready:   (d.prepare("SELECT COUNT(*) as c FROM ephemeral_wallets WHERE status='ready'").get() as any).c,
    active:  (d.prepare("SELECT COUNT(*) as c FROM ephemeral_wallets WHERE status='active'").get() as any).c,
    retired: (d.prepare("SELECT COUNT(*) as c FROM ephemeral_wallets WHERE status='retired'").get() as any).c,
  }
}
export const createEphemeralWallet = () => {
  const pk = generatePrivateKey()
  const acct = privateKeyToAccount(pk)
  const now = Math.floor(Date.now() / 1000)
  getDb().prepare('INSERT OR IGNORE INTO ephemeral_wallets (address, status, created_at) VALUES (?, ?, ?)').run(acct.address, 'ready', now)
  return { address: acct.address, createdAt: now }
}
export const getTrades = () => getDb().prepare('SELECT * FROM trades ORDER BY created_at DESC LIMIT 100').all()
export const getSignals = () => getDb().prepare('SELECT * FROM signals ORDER BY created_at DESC LIMIT 20').all()
export const getVault = () => getDb().prepare('SELECT * FROM vault WHERE id=1').get()
export const getStats = () => {
  const d = getDb()
  return {
    vault:   d.prepare('SELECT * FROM vault WHERE id=1').get(),
    trades:  (d.prepare('SELECT COUNT(*) as c FROM trades').get() as any).c,
    wallets: (d.prepare('SELECT COUNT(*) as c FROM ephemeral_wallets').get() as any).c,
    uptime:  process.uptime(),
  }
}
