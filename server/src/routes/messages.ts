import { Router } from 'express'
import { db, unifiedMessages, clients } from '../db/index.js'
import { eq, desc } from 'drizzle-orm'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)

// Get messages for a client
router.get('/client/:clientId', async (req, res) => {
    try {
        const clientId = parseInt(req.params.clientId)

        const messages = await db.select()
            .from(unifiedMessages)
            .where(eq(unifiedMessages.clientId, clientId))
            .orderBy(desc(unifiedMessages.timestamp))
            .limit(100)

        res.json(messages)
    } catch (error) {
        console.error('Get messages error:', error)
        res.status(500).json({ message: 'Kon berichten niet ophalen' })
    }
})

// Get clients with latest message (for inbox sidebar)
router.get('/inbox', async (req, res) => {
    try {
        // Get all clients with their latest message
        const allClients = await db.query.clients.findMany({
            with: {
                messages: {
                    limit: 1,
                    orderBy: [desc(unifiedMessages.timestamp)],
                },
            },
        })

        // Sort by latest message timestamp
        const sorted = allClients
            .map(c => ({
                ...c,
                latestMessage: c.messages[0] || null,
            }))
            .sort((a, b) => {
                const aTime = a.latestMessage?.timestamp?.getTime() || 0
                const bTime = b.latestMessage?.timestamp?.getTime() || 0
                return bTime - aTime
            })

        res.json(sorted)
    } catch (error) {
        console.error('Get inbox error:', error)
        res.status(500).json({ message: 'Kon inbox niet ophalen' })
    }
})

// Create message (log a conversation)
router.post('/', async (req, res) => {
    try {
        const { clientId, platform, content, direction } = req.body

        if (!clientId || !platform || !content || !direction) {
            return res.status(400).json({ message: 'Alle velden zijn verplicht' })
        }

        const [newMessage] = await db.insert(unifiedMessages).values({
            clientId,
            platform,
            content,
            direction,
        }).returning()

        res.status(201).json(newMessage)
    } catch (error) {
        console.error('Create message error:', error)
        res.status(500).json({ message: 'Kon bericht niet opslaan' })
    }
})

// Delete message
router.delete('/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id)

        const [deleted] = await db.delete(unifiedMessages).where(eq(unifiedMessages.id, id)).returning()

        if (!deleted) {
            return res.status(404).json({ message: 'Bericht niet gevonden' })
        }

        res.status(204).send()
    } catch (error) {
        console.error('Delete message error:', error)
        res.status(500).json({ message: 'Kon bericht niet verwijderen' })
    }
})

export default router
