import { Router } from 'express'
import { db } from '../db'
import { tasks } from '../db/schema'
import { eq, desc, and, ilike } from 'drizzle-orm'
import { authenticateToken } from '../middleware/auth'

const router = Router()

// Get all tasks (with filters)
router.get('/', authenticateToken, async (req, res) => {
    try {
        const { status, priority, projectId } = req.query

        const conditions = []

        // Filter by completion status (default to all if not specified, or handle "open" logic on frontend)
        if (status === 'open') {
            conditions.push(eq(tasks.isCompleted, false))
        } else if (status === 'completed') {
            conditions.push(eq(tasks.isCompleted, true))
        }

        if (priority) {
            conditions.push(eq(tasks.priority, priority as 'high' | 'medium' | 'low'))
        }

        if (projectId) {
            conditions.push(eq(tasks.projectId, parseInt(projectId as string)))
        }

        const result = await db.query.tasks.findMany({
            where: conditions.length > 0 ? and(...conditions) : undefined,
            orderBy: [
                // Sort by priority (high to low) then due date
                // Note: enum sorting might need explicit handling if not alphabetical, 
                // but usually frontend sorting is more flexible. 
                // For now, let's sort by CreatedAt desc as default
                desc(tasks.createdAt)
            ],
            with: {
                project: true
            }
        })

        res.json(result)
    } catch (error) {
        console.error(error)
        res.status(500).json({ message: 'Error fetching tasks' })
    }
})

// Create task
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { title, description, priority, dueDate, projectId } = req.body

        const [newTask] = await db.insert(tasks).values({
            title,
            description,
            priority: priority || 'medium',
            dueDate: dueDate ? new Date(dueDate) : null,
            projectId: projectId ? parseInt(projectId) : null,
        }).returning()

        res.status(201).json(newTask)
    } catch (error) {
        console.error(error)
        res.status(500).json({ message: 'Error creating task' })
    }
})

// Update task (status, content, etc)
router.patch('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params
        const { isCompleted, priority, title, description, dueDate } = req.body

        const updateData: any = { updatedAt: new Date() }

        if (isCompleted !== undefined) {
            updateData.isCompleted = isCompleted
            if (isCompleted) {
                updateData.completedAt = new Date()
            } else {
                updateData.completedAt = null
            }
        }
        if (priority) updateData.priority = priority
        if (title) updateData.title = title
        if (description) updateData.description = description
        if (dueDate !== undefined) updateData.dueDate = dueDate ? new Date(dueDate) : null

        const [updatedTask] = await db.update(tasks)
            .set(updateData)
            .where(eq(tasks.id, parseInt(id)))
            .returning()

        res.json(updatedTask)
    } catch (error) {
        console.error(error)
        res.status(500).json({ message: 'Error updating task' })
    }
})

// Delete task
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params
        await db.delete(tasks).where(eq(tasks.id, parseInt(id)))
        res.json({ message: 'Task deleted' })
    } catch (error) {
        console.error(error)
        res.status(500).json({ message: 'Error deleting task' })
    }
})

export default router
