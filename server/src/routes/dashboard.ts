import { Router } from 'express'
import { db, inventory, clients, projects } from '../db/index.js'
import { eq, count, and, gte, lte } from 'drizzle-orm'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)

// Get dashboard stats
router.get('/stats', async (req, res) => {
    try {
        const [inventoryCount] = await db.select({ count: count() }).from(inventory)
        const [clientsCount] = await db.select({ count: count() }).from(clients)

        // Count active (confirmed) projects
        const [activeCount] = await db.select({ count: count() })
            .from(projects)
            .where(eq(projects.status, 'confirmed'))

        // Count draft projects
        const [draftCount] = await db.select({ count: count() })
            .from(projects)
            .where(eq(projects.status, 'draft'))

        res.json({
            totalInventory: inventoryCount.count,
            totalClients: clientsCount.count,
            activeProjects: activeCount.count,
            draftProjects: draftCount.count,
        })
    } catch (error) {
        console.error('Get stats error:', error)
        res.status(500).json({ message: 'Kon statistieken niet ophalen' })
    }
})

// Get upcoming projects (next 7 days)
router.get('/upcoming', async (req, res) => {
    try {
        const now = new Date()
        const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

        const upcoming = await db.query.projects.findMany({
            with: { client: true },
            where: and(
                eq(projects.status, 'confirmed'),
                gte(projects.eventDateStart, now),
                lte(projects.eventDateStart, nextWeek)
            ),
            limit: 5,
        })

        res.json(upcoming)
    } catch (error) {
        console.error('Get upcoming error:', error)
        res.status(500).json({ message: 'Kon aankomende projecten niet ophalen' })
    }
})

export default router
