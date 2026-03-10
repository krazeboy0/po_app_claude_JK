import 'dotenv/config'
import express from 'express'
import { connectDb } from './db.js'
import { Po } from './models/Po.js'

const app = express()
app.use(express.json({ limit: '50mb' }))

// GET /api/pos — return all POs, newest first
app.get('/api/pos', async (_req, res) => {
  try {
    const pos = await Po.find().sort({ id: -1 }).lean()
    res.json(pos)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch POs' })
  }
})

// POST /api/pos — save a new PO
app.post('/api/pos', async (req, res) => {
  try {
    const po = new Po(req.body)
    await po.save()
    res.status(201).json(po.toObject())
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to save PO' })
  }
})

// DELETE /api/pos/:id — delete by numeric id field
app.delete('/api/pos/:id', async (req, res) => {
  try {
    await Po.deleteOne({ id: Number(req.params['id']) })
    res.status(204).send()
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to delete PO' })
  }
})

const PORT = 3001

connectDb()
  .then(() => {
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`))
  })
  .catch(err => {
    console.error('DB connection failed:', err)
    process.exit(1)
  })
