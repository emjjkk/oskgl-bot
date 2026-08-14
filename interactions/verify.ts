import type { APIMessageComponentInteraction } from 'discord-api-types/v10'

const DISCORD_API_BASE = 'https://discord.com/api/v10'
const BOT_TOKEN = process.env.DISCORD_TOKEN

export default async function verify(interaction: APIMessageComponentInteraction, roleId: string) {
    if (!BOT_TOKEN) throw new Error('DISCORD_TOKEN is missing.')

    const guildId = interaction.guild_id
    const userId = interaction.member?.user?.id ?? interaction.user?.id

    if (!guildId || !userId) {  return { type: 4, data: { content: 'This verification button can only be used inside a server.', flags: 64 }}}

    const response = await fetch(
        `${DISCORD_API_BASE}/guilds/${guildId}/members/${userId}/roles/${roleId}`,
        {
            method: 'PUT',
            headers: { Authorization: `Bot ${BOT_TOKEN}` },
        }
    )

    if (!response.ok && response.status !== 204) { throw new Error(`Failed to add verification role: ${response.status} ${await response.text()}`)}

    return { type: 4, data: { content: 'You are now verified.', flags: 64}}
}