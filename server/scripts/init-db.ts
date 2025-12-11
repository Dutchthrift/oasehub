import postgres from 'postgres'
import 'dotenv/config'

const createDb = async () => {
    // Connect to default 'postgres' database to create new db
    const sql = postgres('postgresql://postgres:root@localhost:5433/postgres')

    try {
        console.log('Checking if database oasehubdb exists...')
        const databases = await sql`SELECT datname FROM pg_database WHERE datname = 'oasehubdb'`

        if (databases.length === 0) {
            console.log('Creating database oasehubdb...')
            await sql`CREATE DATABASE oasehubdb`
            console.log('Database created successfully!')
        } else {
            console.log('Database oasehubdb already exists.')
        }
    } catch (error) {
        console.error('Error creating database:', error)
    } finally {
        await sql.end()
    }
}

createDb()
