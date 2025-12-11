import { Router } from 'express'
import { db, clients, unifiedMessages } from '../db/index.js'
import { eq, desc } from 'drizzle-orm'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)

// Get all clients
router.get('/', async (req, res) => {
    try {
        const { type } = req.query

        let query = db.select().from(clients)

        if (type && typeof type === 'string') {
            query = query.where(eq(clients.type, type as any))
        }

        const allClients = await query.orderBy(clients.name)
        res.json(allClients)
    } catch (error) {
        console.error('Get clients error:', error)
        res.status(500).json({ message: 'Kon klanten niet ophalen' })
    }
})

// Get single client with messages
router.get('/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id)
        const [client] = await db.select().from(clients).where(eq(clients.id, id)).limit(1)

        if (!client) {
            return res.status(404).json({ message: 'Klant niet gevonden' })
        }

        // Get recent messages
        const messages = await db.select()
            .from(unifiedMessages)
            .where(eq(unifiedMessages.clientId, id))
            .orderBy(desc(unifiedMessages.timestamp))
            .limit(50)

        res.json({ ...client, messages })
    } catch (error) {
        console.error('Get client error:', error)
        res.status(500).json({ message: 'Kon klant niet ophalen' })
    }
})

// Create client
router.post('/', async (req, res) => {
    try {
        const { name, email, phone, type, notes } = req.body

        if (!name || !type) {
            return res.status(400).json({ message: 'Naam en type zijn verplicht' })
        }

        const [newClient] = await db.insert(clients).values({
            name,
            email,
            phone,
            type,
            notes,
        }).returning()

        res.status(201).json(newClient)
    } catch (error) {
        console.error('Create client error:', error)
        res.status(500).json({ message: 'Kon klant niet aanmaken' })
    }
})

// Update client
router.put('/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id)
        const { name, email, phone, type, notes } = req.body

        const [updated] = await db.update(clients)
            .set({
                name,
                email,
                phone,
                type,
                notes,
                updatedAt: new Date(),
            })
            .where(eq(clients.id, id))
            .returning()

        if (!updated) {
            return res.status(404).json({ message: 'Klant niet gevonden' })
        }

        res.json(updated)
    } catch (error) {
        console.error('Update client error:', error)
        res.status(500).json({ message: 'Kon klant niet bijwerken' })
    }
})

// Delete client
router.delete('/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id)

        const [deleted] = await db.delete(clients).where(eq(clients.id, id)).returning()

        if (!deleted) {
            return res.status(404).json({ message: 'Klant niet gevonden' })
        }

        res.status(204).send()
    } catch (error) {
        console.error('Delete client error:', error)
        res.status(500).json({ message: 'Kon klant niet verwijderen' })
    }
})

export default router
