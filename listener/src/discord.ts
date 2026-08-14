import WebSocket from 'ws'
import { normalizeEvent } from './normalize'

const IGNORED_EVENTS = ['READY', 'RESUMED']
const DISCORD_TOKEN = process.env.DISCORD_TOKEN
const GATEWAY_URL = 'wss://gateway.discord.gg/?v=10&encoding=json'

let heartbeat: ReturnType<typeof setInterval> | undefined

const INTENTS =
    1 |       // GUILDS
    2 |       // GUILD_MEMBERS
    512 |     // GUILD_MESSAGES
    32768     // MESSAGE_CONTENT

export function connectDiscord() {
    if (!DISCORD_TOKEN) throw new Error('DISCORD_TOKEN is missing.')

    const ws = new WebSocket(GATEWAY_URL)

    ws.on('open', () => console.log('[Discord] Gateway connected'))

    ws.on('message', async (data) => {
        const payload = JSON.parse(data.toString())

        if (payload.op === 10) {
            console.log('[Discord] Gateway ready')

            ws.send(JSON.stringify({
                op: 2,
                d: {
                    token: DISCORD_TOKEN,
                    intents: INTENTS,
                    properties: {
                        os: 'linux',
                        browser: 'oskgl-bot',
                        device: 'oskgl-bot',
                    },
                },
            }))

            return
        }

        if (payload.op === 1) {
            ws.send(JSON.stringify({ op: 1, d: null }))
            return
        }

        if (payload.op === 0) {
            console.log('[Discord] Event:', payload.t)

            if (IGNORED_EVENTS.includes(payload.t)) return

            const event = normalizeEvent(payload.t, payload.d)
            if (!event) return

            console.log('[Discord] Normalized:', event)
            await sendEvent(event)
        }
    })

    ws.on('close', (code, reason) => {
        if (heartbeat) clearInterval(heartbeat)
        console.log(`[Discord] Gateway disconnected: ${code} ${reason.toString()}`)
        setTimeout(connectDiscord, 5000)
    })

    ws.on('error', (err) => {
        console.error('[Discord] Gateway error:', err)
    })
}

const API_URL = process.env.API_URL ?? 'http://localhost:3000/api/listener'

async function sendEvent(event: unknown) {
    try {
        const response = await fetch(`${API_URL}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(event),
        })

        if (!response.ok) {
            console.error(`[Listener] API returned ${response.status}: ${await response.text()}`)
            return
        }

        console.log('[Listener] Event sent successfully')
    } catch (err) {
        console.error('[Listener] Failed to send event:', err)
    }
}