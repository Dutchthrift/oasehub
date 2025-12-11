import { Router } from 'express'
import { db, projects, projectItems, clients, inventory } from '../db/index.js'
import { eq, and, gte, lte, desc, asc } from 'drizzle-orm'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)

// Get all projects (with optional date range filter)
router.get('/', async (req, res) => {
    try {
        const { start, end, status } = req.query

        const allProjects = await db.query.projects.findMany({
            with: {
                client: true,
            },
            orderBy: [desc(projects.eventDateStart)],
        })

        // Filter by date range if provided
        let filtered = allProjects
        if (start && end) {
            const startDate = new Date(start as string)
            const endDate = new Date(end as string)
            filtered = filtered.filter(p => {
                if (!p.eventDateStart || !p.eventDateEnd) return false
                return p.eventDateStart <= endDate && p.eventDateEnd >= startDate
            })
        }

        if (status && typeof status === 'string') {
            filtered = filtered.filter(p => p.status === status)
        }

        res.json(filtered)
    } catch (error) {
        console.error('Get projects error:', error)
        res.status(500).json({ message: 'Kon projecten niet ophalen' })
    }
})

// Get calendar events (optimized for react-big-calendar)
router.get('/calendar', async (req, res) => {
    try {
        const { start, end } = req.query

        const startDate = start ? new Date(start as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        const endDate = end ? new Date(end as string) : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)

        const allProjects = await db.query.projects.findMany({
            with: { client: true },
            where: and(
                gte(projects.eventDateEnd, startDate),
                lte(projects.eventDateStart, endDate)
            ),
        })

        // Map to calendar event format with resource object for styling
        const events = allProjects.map(p => ({
            id: p.id,
            title: p.title,
            start: p.eventDateStart,
            end: p.eventDateEnd,
            resource: {
                type: 'project' as const,
                status: p.status,
                projectId: p.id,
                clientId: p.clientId,
                clientName: p.client?.name,
            }
        }))

        res.json(events)
    } catch (error) {
        console.error('Get calendar events error:', error)
        res.status(500).json({ message: 'Kon agenda niet ophalen' })
    }
})

// Get single project with items
router.get('/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id)

        const project = await db.query.projects.findFirst({
            where: eq(projects.id, id),
            with: {
                client: true,
                items: {
                    with: {
                        inventory: true,
                    },
                },
            },
        })

        if (!project) {
            return res.status(404).json({ message: 'Project niet gevonden' })
        }

        res.json(project)
    } catch (error) {
        console.error('Get project error:', error)
        res.status(500).json({ message: 'Kon project niet ophalen' })
    }
})

// Create project
router.post('/', async (req, res) => {
    try {
        const { clientId, title, status, eventDateStart, eventDateEnd, setupTime, pickupTime, locationAddress, notes } = req.body

        if (!title) {
            return res.status(400).json({ message: 'Titel is verplicht' })
        }

        const [newProject] = await db.insert(projects).values({
            clientId,
            title,
            status: status || 'draft',
            eventDateStart: eventDateStart ? new Date(eventDateStart) : null,
            eventDateEnd: eventDateEnd ? new Date(eventDateEnd) : null,
            setupTime: setupTime ? new Date(setupTime) : null,
            pickupTime: pickupTime ? new Date(pickupTime) : null,
            locationAddress,
            notes,
        }).returning()

        res.status(201).json(newProject)
    } catch (error) {
        console.error('Create project error:', error)
        res.status(500).json({ message: 'Kon project niet aanmaken' })
    }
})

// Update project
router.put('/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id)
        const { clientId, title, status, eventDateStart, eventDateEnd, setupTime, pickupTime, locationAddress, notes } = req.body

        const [updated] = await db.update(projects)
            .set({
                clientId,
                title,
                status,
                eventDateStart: eventDateStart ? new Date(eventDateStart) : null,
                eventDateEnd: eventDateEnd ? new Date(eventDateEnd) : null,
                setupTime: setupTime ? new Date(setupTime) : null,
                pickupTime: pickupTime ? new Date(pickupTime) : null,
                locationAddress,
                notes,
                updatedAt: new Date(),
            })
            .where(eq(projects.id, id))
            .returning()

        if (!updated) {
            return res.status(404).json({ message: 'Project niet gevonden' })
        }

        res.json(updated)
    } catch (error) {
        console.error('Update project error:', error)
        res.status(500).json({ message: 'Kon project niet bijwerken' })
    }
})

// Delete project
router.delete('/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id)

        const [deleted] = await db.delete(projects).where(eq(projects.id, id)).returning()

        if (!deleted) {
            return res.status(404).json({ message: 'Project niet gevonden' })
        }

        res.status(204).send()
    } catch (error) {
        console.error('Delete project error:', error)
        res.status(500).json({ message: 'Kon project niet verwijderen' })
    }
})

// Add item to project
router.post('/:id/items', async (req, res) => {
    try {
        const projectId = parseInt(req.params.id)
        const { inventoryId, quantityBooked, manualOverridePrice, notes } = req.body

        if (!inventoryId || !quantityBooked) {
            return res.status(400).json({ message: 'Item en aantal zijn verplicht' })
        }

        // Check if item already exists in project
        const [existing] = await db.select()
            .from(projectItems)
            .where(and(
                eq(projectItems.projectId, projectId),
                eq(projectItems.inventoryId, inventoryId)
            ))
            .limit(1)

        if (existing) {
            // Update quantity
            const [updated] = await db.update(projectItems)
                .set({
                    quantityBooked: existing.quantityBooked + quantityBooked,
                    manualOverridePrice,
                    notes,
                })
                .where(eq(projectItems.id, existing.id))
                .returning()

            return res.json(updated)
        }

        const [newItem] = await db.insert(projectItems).values({
            projectId,
            inventoryId,
            quantityBooked,
            manualOverridePrice,
            notes,
        }).returning()

        res.status(201).json(newItem)
    } catch (error) {
        console.error('Add project item error:', error)
        res.status(500).json({ message: 'Kon item niet toevoegen' })
    }
})

// Update project item
router.put('/:id/items/:itemId', async (req, res) => {
    try {
        const itemId = parseInt(req.params.itemId)
        const { quantityBooked, manualOverridePrice, notes } = req.body

        const [updated] = await db.update(projectItems)
            .set({
                quantityBooked,
                manualOverridePrice,
                notes,
            })
            .where(eq(projectItems.id, itemId))
            .returning()

        if (!updated) {
            return res.status(404).json({ message: 'Item niet gevonden' })
        }

        res.json(updated)
    } catch (error) {
        console.error('Update project item error:', error)
        res.status(500).json({ message: 'Kon item niet bijwerken' })
    }
})

// Remove item from project
router.delete('/:id/items/:itemId', async (req, res) => {
    try {
        const itemId = parseInt(req.params.itemId)

        const [deleted] = await db.delete(projectItems).where(eq(projectItems.id, itemId)).returning()

        if (!deleted) {
            return res.status(404).json({ message: 'Item niet gevonden' })
        }

        res.status(204).send()
    } catch (error) {
        console.error('Delete project item error:', error)
        res.status(500).json({ message: 'Kon item niet verwijderen' })
    }
})

export default router
