import type { APIChatInputApplicationCommandInteraction } from 'discord-api-types/v10'

const DISCORD_API_BASE = 'https://discord.com/api/v10'
const BOT_TOKEN = process.env.DISCORD_TOKEN
const VERIFICATION_ROLE_ID = '1537817509376426014'

function getStringOption(interaction: APIChatInputApplicationCommandInteraction, name: string) {
    const option = interaction.data.options?.find((entry) => entry.name === name)
    if (!option || !('value' in option) || typeof option.value !== 'string') return null
    return option.value
}

function isAdmin(interaction: APIChatInputApplicationCommandInteraction) {
    const permissions = interaction.member?.permissions
    if (!permissions) return false
    return (BigInt(permissions) & BigInt(8)) === BigInt(8)
}

async function sendVerificationPanel(channelId: string) {
    if (!BOT_TOKEN) throw new Error('DISCORD_TOKEN is missing.')

    const response = await fetch(`${DISCORD_API_BASE}/channels/${channelId}/messages`, {
        method: 'POST',
        headers: { Authorization: `Bot ${BOT_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
            content: '## Welcome to the Open Source Kigali Discord! We\'re excited to have you here. \nPlease click the button below to get verified and access the rest of the channels. This helps us defend against raids and ensures a better experience for everyone.',
            components: [{
                type: 1,
                components: [{ type: 2, style: 3, label: '✔ Click to Verify', custom_id: `verify:${VERIFICATION_ROLE_ID}`}],
            }],
        }),
    })

    if (!response.ok) {
        throw new Error(`Failed to send verification panel: ${response.status} ${await response.text()}`)
    }
}

export default async function initVerification(interaction: APIChatInputApplicationCommandInteraction) {
    const channelId = getStringOption(interaction, 'channel_id')

    if (!isAdmin(interaction)) {  return {type: 4, data: { content: 'You need Administrator permission to use this command.', flags: 64 }}}
    if (!channelId) { return { type: 4, data: { content: 'Please provide a valid channel id.', flags: 64 }} }
    if (!VERIFICATION_ROLE_ID) { return {  type: 4,  data: { content: 'Missing verification role id.', flags: 64 }} }

    await sendVerificationPanel(channelId)
    return { type: 4, data: { content: `Verification panel posted in <#${channelId}>.`, flags: 64}}
}