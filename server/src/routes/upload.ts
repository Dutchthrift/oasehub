import { Router } from 'express'
import multer from 'multer'
import path from 'path'
import { fileURLToPath } from 'url'
import { authMiddleware } from '../middleware/auth.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const router = Router()

// Configure multer storage
const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, path.join(__dirname, '../../uploads'))
    },
    filename: (_req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
        const ext = path.extname(file.originalname)
        cb(null, uniqueSuffix + ext)
    },
})

const upload = multer({
    storage,
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB limit
    },
    fileFilter: (_req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true)
        } else {
            cb(new Error('Alleen afbeeldingen zijn toegestaan (JPG, PNG, WebP, GIF)'))
        }
    },
})

router.use(authMiddleware)

// Upload single image
router.post('/', upload.single('file'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'Geen bestand geüpload' })
        }

        const url = `/uploads/${req.file.filename}`

        res.json({
            url,
            filename: req.file.filename,
            originalName: req.file.originalname,
            size: req.file.size,
        })
    } catch (error) {
        console.error('Upload error:', error)
        res.status(500).json({ message: 'Upload mislukt' })
    }
})

export default router
