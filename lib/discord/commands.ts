import type { APIChatInputApplicationCommandInteraction } from 'discord-api-types/v10'
import commands from '@/commands'

export async function handleCommand(interaction: APIChatInputApplicationCommandInteraction) {
    const handler = commands[interaction.data.name as keyof typeof commands]

    if (!handler) {
        return new Response(JSON.stringify({
            type: 4,
            data: { content: 'Unknown command', flags: 64 },
        }), { status: 400, headers: { 'Content-Type': 'application/json' } })
    }

    return new Response(JSON.stringify(await handler(interaction)), {
        headers: { 'Content-Type': 'application/json' },
    })
}