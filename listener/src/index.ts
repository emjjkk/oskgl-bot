import 'dotenv/config'
import express from 'express'
import { connectDiscord } from './discord'

const app = express()
const PORT = Number(process.env.LISTENER_PORT ?? 3001)

app.get('/', (_, res) => res.send('Listener OK'))
app.listen(PORT, () => { console.log(`Listener running on port ${PORT}`) })

connectDiscord()