import type { APIChatInputApplicationCommandInteraction } from 'discord-api-types/v10'

export default function ping(_interaction: APIChatInputApplicationCommandInteraction) {
    return { type: 4, data: { content: 'Pong!' }}
}

