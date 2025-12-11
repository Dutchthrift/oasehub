import { Router } from 'express'
import { db, appointments, clients } from '../db/index.js'
import { eq, and, gte, lte, desc } from 'drizzle-orm'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)

// Get all appointments (with optional date range)
router.get('/', async (req, res) => {
    try {
        const { start, end } = req.query

        let whereConditions = undefined
        if (start && end) {
            const startDate = new Date(start as string)
            const endDate = new Date(end as string)
            whereConditions = and(
                gte(appointments.endTime, startDate),
                lte(appointments.startTime, endDate)
            )
        }

        const allAppointments = await db.query.appointments.findMany({
            with: { client: true },
            where: whereConditions,
            orderBy: [desc(appointments.startTime)],
        })

        res.json(allAppointments)
    } catch (error) {
        console.error('Get appointments error:', error)
        res.status(500).json({ message: 'Kon afspraken niet ophalen' })
    }
})

// Get single appointment
router.get('/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id)

        const appointment = await db.query.appointments.findFirst({
            where: eq(appointments.id, id),
            with: { client: true },
        })

        if (!appointment) {
            return res.status(404).json({ message: 'Afspraak niet gevonden' })
        }

        res.json(appointment)
    } catch (error) {
        console.error('Get appointment error:', error)
        res.status(500).json({ message: 'Kon afspraak niet ophalen' })
    }
})

// Create appointment
router.post('/', async (req, res) => {
    try {
        const { title, description, startTime, endTime, location, clientId, isAllDay } = req.body

        if (!title || !startTime || !endTime) {
            return res.status(400).json({ message: 'Titel, starttijd en eindtijd zijn verplicht' })
        }

        const [newAppointment] = await db.insert(appointments).values({
            title,
            description,
            startTime: new Date(startTime),
            endTime: new Date(endTime),
            location,
            clientId: clientId || null,
            isAllDay: isAllDay || false,
        }).returning()

        res.status(201).json(newAppointment)
    } catch (error) {
        console.error('Create appointment error:', error)
        res.status(500).json({ message: 'Kon afspraak niet aanmaken' })
    }
})

// Update appointment
router.patch('/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id)
        const { title, description, startTime, endTime, location, clientId, isAllDay } = req.body

        const updateData: Record<string, any> = { updatedAt: new Date() }
        if (title !== undefined) updateData.title = title
        if (description !== undefined) updateData.description = description
        if (startTime !== undefined) updateData.startTime = new Date(startTime)
        if (endTime !== undefined) updateData.endTime = new Date(endTime)
        if (location !== undefined) updateData.location = location
        if (clientId !== undefined) updateData.clientId = clientId
        if (isAllDay !== undefined) updateData.isAllDay = isAllDay

        const [updated] = await db.update(appointments)
            .set(updateData)
            .where(eq(appointments.id, id))
            .returning()

        if (!updated) {
            return res.status(404).json({ message: 'Afspraak niet gevonden' })
        }

        res.json(updated)
    } catch (error) {
        console.error('Update appointment error:', error)
        res.status(500).json({ message: 'Kon afspraak niet bijwerken' })
    }
})

// Delete appointment
router.delete('/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id)

        const [deleted] = await db.delete(appointments).where(eq(appointments.id, id)).returning()

        if (!deleted) {
            return res.status(404).json({ message: 'Afspraak niet gevonden' })
        }

        res.status(204).send()
    } catch (error) {
        console.error('Delete appointment error:', error)
        res.status(500).json({ message: 'Kon afspraak niet verwijderen' })
    }
})

export default router
