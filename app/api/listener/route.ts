import { NextRequest, NextResponse } from 'next/server'
import { handleRule } from '@/lib/discord/rules'

export async function GET() {
    return new NextResponse('Listener API OK')
}

export async function POST(req: NextRequest) {
    try {
        const event = await req.json()
        console.log('[Listener API] Received event:', event)
        await handleRule(event)
        return NextResponse.json({ ok: true })
    } catch (err) {
        console.error('[Listener API] Error:', err)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}