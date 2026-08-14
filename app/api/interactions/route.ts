import { NextRequest, NextResponse } from 'next/server'
import { verifyKey } from 'discord-interactions'
import { handleCommand } from '@/lib/discord/commands'
import { handleInteraction } from '@/lib/discord/interactions'

export const runtime = 'edge'

const PUBLIC_KEY = process.env.DISCORD_PUBLIC_KEY ?? process.env.NEXT_PUBLIC_DISCORD_PUBLIC_KEY

export async function GET() {
    return new NextResponse('OK')
}

export async function POST(req: NextRequest) {
    try {
        if (!PUBLIC_KEY) return new NextResponse('Missing Discord public key', { status: 500 })

        const signature = req.headers.get('x-signature-ed25519')
        const timestamp = req.headers.get('x-signature-timestamp')
        const rawBody = await req.text()

        if (!signature || !timestamp) return new NextResponse('Missing signature headers', { status: 401 })

        const isValid = await verifyKey(rawBody, signature, timestamp, PUBLIC_KEY)
        if (!isValid) return new NextResponse('Invalid signature', { status: 401 })

        const interaction = JSON.parse(rawBody)
        if (interaction.type === 1) return NextResponse.json({ type: 1 })
        if (interaction.type === 2) return handleCommand(interaction)
        if (interaction.type === 3) return handleInteraction(interaction)

        return NextResponse.json({ error: 'Unsupported interaction type' }, { status: 400 })
    } catch (err) {
        console.error('Discord interaction error:', err)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}