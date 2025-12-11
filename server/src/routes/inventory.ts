import { Router } from 'express'
import { db, inventory } from '../db/index.js'
import { eq, and, gte, lte, sql } from 'drizzle-orm'
import { authMiddleware } from '../middleware/auth.js'
import { projects, projectItems } from '../db/schema.js'

const router = Router()

// Apply auth to all routes
router.use(authMiddleware)

// Get all inventory items
router.get('/', async (req, res) => {
    try {
        const { category } = req.query

        let query = db.select().from(inventory)

        if (category && typeof category === 'string') {
            query = query.where(eq(inventory.category, category as any))
        }

        const items = await query.orderBy(inventory.name)
        res.json(items)
    } catch (error) {
        console.error('Get inventory error:', error)
        res.status(500).json({ message: 'Kon inventaris niet ophalen' })
    }
})

// Get single inventory item
router.get('/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id)
        const [item] = await db.select().from(inventory).where(eq(inventory.id, id)).limit(1)

        if (!item) {
            return res.status(404).json({ message: 'Item niet gevonden' })
        }

        res.json(item)
    } catch (error) {
        console.error('Get inventory item error:', error)
        res.status(500).json({ message: 'Kon item niet ophalen' })
    }
})

// Get availability for an item in a date range
router.get('/:id/availability', async (req, res) => {
    try {
        const id = parseInt(req.params.id)
        const { start, end } = req.query

        if (!start || !end) {
            return res.status(400).json({ message: 'Start en einddatum zijn verplicht' })
        }

        const startDate = new Date(start as string)
        const endDate = new Date(end as string)

        // Get item
        const [item] = await db.select().from(inventory).where(eq(inventory.id, id)).limit(1)
        if (!item) {
            return res.status(404).json({ message: 'Item niet gevonden' })
        }

        // Get sum of booked quantities for confirmed projects that overlap with date range
        const bookedResult = await db
            .select({
                totalBooked: sql<number>`COALESCE(SUM(${projectItems.quantityBooked}), 0)`,
            })
            .from(projectItems)
            .innerJoin(projects, eq(projectItems.projectId, projects.id))
            .where(
                and(
                    eq(projectItems.inventoryId, id),
                    eq(projects.status, 'confirmed'),
                    // Date overlap: project starts before our end AND project ends after our start
                    lte(projects.eventDateStart, endDate),
                    gte(projects.eventDateEnd, startDate)
                )
            )

        const booked = Number(bookedResult[0]?.totalBooked || 0)
        const total = item.totalQuantity
        const available = Math.max(0, total - booked)

        res.json({
            inventoryId: id,
            total,
            booked,
            available,
            dateRange: { start: startDate.toISOString(), end: endDate.toISOString() },
        })
    } catch (error) {
        console.error('Get availability error:', error)
        res.status(500).json({ message: 'Kon beschikbaarheid niet berekenen' })
    }
})

// Create inventory item
router.post('/', async (req, res) => {
    try {
        const { name, category, totalQuantity, replacementPrice, rentalPrice, imageUrl, locationInWarehouse, notes } = req.body

        if (!name || !category) {
            return res.status(400).json({ message: 'Naam en categorie zijn verplicht' })
        }

        const [newItem] = await db.insert(inventory).values({
            name,
            category,
            totalQuantity: totalQuantity || 1,
            replacementPrice,
            rentalPrice,
            imageUrl,
            locationInWarehouse,
            notes,
        }).returning()

        res.status(201).json(newItem)
    } catch (error) {
        console.error('Create inventory error:', error)
        res.status(500).json({ message: 'Kon item niet aanmaken' })
    }
})

// Update inventory item
router.put('/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id)
        const { name, category, totalQuantity, replacementPrice, rentalPrice, imageUrl, locationInWarehouse, notes } = req.body

        const [updated] = await db.update(inventory)
            .set({
                name,
                category,
                totalQuantity,
                replacementPrice,
                rentalPrice,
                imageUrl,
                locationInWarehouse,
                notes,
                updatedAt: new Date(),
            })
            .where(eq(inventory.id, id))
            .returning()

        if (!updated) {
            return res.status(404).json({ message: 'Item niet gevonden' })
        }

        res.json(updated)
    } catch (error) {
        console.error('Update inventory error:', error)
        res.status(500).json({ message: 'Kon item niet bijwerken' })
    }
})

// Delete inventory item
router.delete('/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id)

        const [deleted] = await db.delete(inventory).where(eq(inventory.id, id)).returning()

        if (!deleted) {
            return res.status(404).json({ message: 'Item niet gevonden' })
        }

        res.status(204).send()
    } catch (error) {
        console.error('Delete inventory error:', error)
        res.status(500).json({ message: 'Kon item niet verwijderen' })
    }
})

export default router
