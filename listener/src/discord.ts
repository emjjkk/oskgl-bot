import WebSocket from 'ws'
import { normalizeEvent } from './normalize'

const DISCORD_TOKEN = process.env.DISCORD_TOKEN
const GATEWAY_URL = 'wss://gateway.discord.gg/?v=10&encoding=json'
const API_URL = process.env.API_URL ?? 'http://localhost:3000/api/listener'

const INTENTS = 1 | 2 | 512 | 32768

let ws: WebSocket | null = null
let heartbeatTimer: NodeJS.Timeout | undefined
let reconnectTimer: NodeJS.Timeout | undefined
let reconnectAttempts = 0
let connecting = false
let shuttingDown = false

const FATAL_CLOSE_CODES = new Set([
    4004, // Authentication failed
    4010, // Invalid shard
    4011, // Sharding required
    4012, // Invalid API version
    4013, // Invalid intent(s)
    4014, // Disallowed intent(s)
])

export function connectDiscord() {
    if (!DISCORD_TOKEN) throw new Error('DISCORD_TOKEN is missing.')
    if (connecting || ws?.readyState === WebSocket.OPEN || shuttingDown) return

    connecting = true
    clearTimeout(reconnectTimer)
    clearInterval(heartbeatTimer)

    console.log(`[Discord] Connecting to Gateway${reconnectAttempts ? ` (attempt ${reconnectAttempts + 1})` : ''}...`)

    const socket = new WebSocket(GATEWAY_URL)
    ws = socket

    socket.on('open', () => {
        connecting = false
        console.log('[Discord] Gateway connected')
    })

    socket.on('message', async (data) => {
        try {
            const payload = JSON.parse(data.toString())

            switch (payload.op) {
                case 10: {
                    const interval = payload.d.heartbeat_interval

                    clearInterval(heartbeatTimer)

                    heartbeatTimer = setInterval(() => {
                        if (socket.readyState !== WebSocket.OPEN) return

                        socket.send(JSON.stringify({
                            op: 1,
                            d: null,
                        }))
                    }, interval)

                    socket.send(JSON.stringify({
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

                    socket.send(JSON.stringify({
                        op: 3,
                        d: {
                            since: null,
                            activities: [{
                                name: 'the Open Source Kigali Discord Community',
                                type: 3,
                            }],
                            status: 'online',
                            afk: false,
                        },
                    }))

                    console.log(`[Discord] Gateway identified. Heartbeat every ${interval}ms`)
                    return
                }

                case 1: {
                    if (socket.readyState !== WebSocket.OPEN) return

                    socket.send(JSON.stringify({
                        op: 1,
                        d: null,
                    }))

                    return
                }

                case 7: {
                    console.log('[Discord] Discord requested reconnect')
                    socket.close(4000, 'Discord requested reconnect')
                    return
                }

                case 9: {
                    console.error('[Discord] Invalid session')

                    clearInterval(heartbeatTimer)

                    if (payload.d === true) {
                        socket.close(4000, 'Invalid session')
                    } else {
                        socket.close(4000, 'Invalid session, not resumable')
                    }

                    return
                }

                case 11:
                    return

                case 0: {
                    console.log('[Discord] Event:', payload.t)

                    const event = normalizeEvent(payload.t, payload.d)
                    if (!event) return

                    console.log('[Discord] Normalized:', event)
                    await sendEvent(event)

                    return
                }
            }
        } catch (err) {
            console.error('[Discord] Failed to process Gateway message:', err)
        }
    })

    socket.on('close', (code, reason) => {
        if (ws === socket) ws = null

        connecting = false
        clearInterval(heartbeatTimer)
        heartbeatTimer = undefined

        console.log(`[Discord] Gateway disconnected: ${code} ${reason.toString()}`)

        if (shuttingDown) return

        if (FATAL_CLOSE_CODES.has(code)) {
            console.error(`[Discord] Fatal Gateway close code ${code}. Not reconnecting.`)
            console.error('[Discord] Check your token, intents, and Discord Developer Portal configuration.')
            return
        }

        scheduleReconnect()
    })

    socket.on('error', (err) => {
        console.error('[Discord] Gateway error:', err)
    })
}

function scheduleReconnect() {
    if (shuttingDown || reconnectTimer) return

    reconnectAttempts++

    const delay = Math.min(
        5000 * 2 ** (reconnectAttempts - 1),
        300000
    )

    console.log(`[Discord] Reconnecting in ${Math.round(delay / 1000)}s...`)

    reconnectTimer = setTimeout(() => {
        reconnectTimer = undefined
        connectDiscord()
    }, delay)
}

async function sendEvent(event: unknown) {
    try {
        const response = await fetch(API_URL, {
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

export function disconnectDiscord() {
    shuttingDown = true

    clearInterval(heartbeatTimer)
    clearTimeout(reconnectTimer)

    heartbeatTimer = undefined
    reconnectTimer = undefined

    if (ws) {
        ws.close(1000, 'Listener shutting down')
        ws = null
    }
}