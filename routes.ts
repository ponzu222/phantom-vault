import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import http from 'http'
import { initWebSocket } from './ws/index'
import routes from './api/routes'
import { getDb } from './db/index'

const app  = express()
const PORT = parseInt(process.env.PORT || '3001')

getDb()
console.log('[DB] ready')

const allowed = [
  'http://localhost:5173',
  'http://localhost:3000',
  process.env.FRONTEND_URL,
].filter(Boolean) as string[]

app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowed.includes(origin)) return cb(null, true)
    cb(new Error('CORS blocked'))
  },
  credentials: true,
}))

app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use((req, _res, next) => { console.log(`[HTTP] ${req.method} ${req.path}`); next() })
app.use('/api', routes)
app.use((_req, res) => res.status(404).json({ error: 'not found' }))

const server = http.createServer(app)
initWebSocket(server)

server.listen(PORT, () => {
  console.log(`PhantomVault backend running on :${PORT}`)
})
