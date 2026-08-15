import 'dotenv/config'
import express from 'express'
import { connectDiscord, disconnectDiscord } from './discord'

const app = express()
const PORT = Number(process.env.LISTENER_PORT ?? 3001)

app.get('/', (_, res) => res.send('Listener OK'))

const server = app.listen(PORT, () => {
    console.log(`Listener running on port ${PORT}`)
})

connectDiscord()

function shutdown(signal: string) {
    console.log(`[Listener] ${signal} received. Shutting down...`)
    disconnectDiscord()

    server.close(() => {
        process.exit(0)
    })
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))