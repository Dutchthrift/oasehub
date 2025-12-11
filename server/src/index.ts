import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'

import authRoutes from './routes/auth.js'
import inventoryRoutes from './routes/inventory.js'
import clientsRoutes from './routes/clients.js'
import projectsRoutes from './routes/projects.js'
import messagesRoutes from './routes/messages.js'
import dashboardRoutes from './routes/dashboard.js'
import uploadRoutes from './routes/upload.js'
import tasksRoutes from './routes/tasks.js'
import appointmentsRoutes from './routes/appointments.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const PORT = process.env.PORT || 3001

// Middleware
app.use(cors())
app.use(express.json())

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')))

// API Routes
app.use('/api/auth', authRoutes)
app.use('/api/inventory', inventoryRoutes)
app.use('/api/clients', clientsRoutes)
app.use('/api/projects', projectsRoutes)
app.use('/api/messages', messagesRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/upload', uploadRoutes)
app.use('/api/tasks', tasksRoutes)
app.use('/api/appointments', appointmentsRoutes)

// Health check
app.get('/api/health', (_, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Error:', err.message)
    res.status(500).json({ message: err.message || 'Internal server error' })
})

app.listen(PORT, () => {
    console.log(`🌿 OaseHub server running on http://localhost:${PORT}`)
})
