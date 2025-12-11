import { Router } from 'express'
import bcrypt from 'bcrypt'
import { db, users } from '../db/index.js'
import { eq } from 'drizzle-orm'
import { generateToken, authMiddleware, AuthRequest } from '../middleware/auth.js'

const router = Router()

// Register
router.post('/register', async (req, res) => {
    try {
        const { username, email, password } = req.body

        if (!username || !email || !password) {
            return res.status(400).json({ message: 'Alle velden zijn verplicht' })
        }

        // Check if user exists
        const existing = await db.select().from(users).where(eq(users.username, username)).limit(1)
        if (existing.length > 0) {
            return res.status(400).json({ message: 'Gebruikersnaam bestaat al' })
        }

        const existingEmail = await db.select().from(users).where(eq(users.email, email)).limit(1)
        if (existingEmail.length > 0) {
            return res.status(400).json({ message: 'E-mail bestaat al' })
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10)

        // Create user
        const [newUser] = await db.insert(users).values({
            username,
            email,
            passwordHash,
        }).returning()

        const token = generateToken(newUser.id)

        res.status(201).json({
            token,
            user: {
                id: newUser.id,
                username: newUser.username,
                email: newUser.email,
            },
        })
    } catch (error) {
        console.error('Register error:', error)
        res.status(500).json({ message: 'Registratie mislukt' })
    }
})

// Login
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body

        if (!username || !password) {
            return res.status(400).json({ message: 'Vul gebruikersnaam en wachtwoord in' })
        }

        // Find user
        const [user] = await db.select().from(users).where(eq(users.username, username)).limit(1)
        if (!user) {
            return res.status(401).json({ message: 'Ongeldige inloggegevens' })
        }

        // Verify password
        const validPassword = await bcrypt.compare(password, user.passwordHash)
        if (!validPassword) {
            return res.status(401).json({ message: 'Ongeldige inloggegevens' })
        }

        const token = generateToken(user.id)

        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
            },
        })
    } catch (error) {
        console.error('Login error:', error)
        res.status(500).json({ message: 'Inloggen mislukt' })
    }
})

// Get current user
router.get('/me', authMiddleware, async (req: AuthRequest, res) => {
    try {
        const [user] = await db.select({
            id: users.id,
            username: users.username,
            email: users.email,
        }).from(users).where(eq(users.id, req.userId!)).limit(1)

        if (!user) {
            return res.status(404).json({ message: 'Gebruiker niet gevonden' })
        }

        res.json(user)
    } catch (error) {
        console.error('Get user error:', error)
        res.status(500).json({ message: 'Kon gebruiker niet ophalen' })
    }
})

export default router
