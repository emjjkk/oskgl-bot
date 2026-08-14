import type { APIMessageComponentInteraction } from 'discord-api-types/v10'
import interactions from '@/interactions'

type InteractionHandler = (interaction: APIMessageComponentInteraction, ...args: string[]) => unknown

export async function handleInteraction(interaction: APIMessageComponentInteraction) {
    const [name, ...args] = interaction.data.custom_id.split(':')
    const handler = interactions[name as keyof typeof interactions] as InteractionHandler | undefined

    if (!handler) {
        return new Response(JSON.stringify({
            type: 4,
            data: { content: 'Unknown interaction.', flags: 64 },
        }), { status: 400, headers: { 'Content-Type': 'application/json' } })
    }

    return new Response(JSON.stringify(await handler(interaction, ...args)), {
        headers: { 'Content-Type': 'application/json' },
    })
}