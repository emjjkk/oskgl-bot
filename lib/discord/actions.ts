const DISCORD_API_BASE = 'https://discord.com/api/v10'
const BOT_TOKEN = process.env.DISCORD_TOKEN

async function request(path: string, options: RequestInit = {}) {
    if (!BOT_TOKEN) throw new Error('DISCORD_TOKEN is missing.')

    const url = `${DISCORD_API_BASE}${path}`

    console.log('[Discord API] Request:', options.method ?? 'GET', url)

    try {
        const response = await fetch(url, {
            ...options,
            headers: {
                Authorization: `Bot ${BOT_TOKEN}`,
                ...(options.body ? { 'Content-Type': 'application/json' } : {}),
                ...options.headers,
            },
        })

        if (!response.ok) {
            throw new Error(`Discord API error: ${response.status} ${await response.text()}`)
        }

        return response
    } catch (err) {
        console.error('[Discord API] Request failed:', err)
        throw err
    }
}

export async function sendMessage(channelId: string, content: string) {
    return request(`/channels/${channelId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content }),
    })
}

export async function banMember(guildId: string, userId: string, reason?: string) {
    return request(`/guilds/${guildId}/bans/${userId}`, {
        method: 'PUT',
        headers: reason ? { 'X-Audit-Log-Reason': reason } : {},
    })
}

export async function kickMember(guildId: string, userId: string, reason?: string) {
    return request(`/guilds/${guildId}/members/${userId}`, {
        method: 'DELETE',
        headers: reason ? { 'X-Audit-Log-Reason': reason } : {},
    })
}

export async function timeoutMember(guildId: string, userId: string, duration: number, reason?: string) {
    const until = new Date(Date.now() + duration * 1000).toISOString()

    return request(`/guilds/${guildId}/members/${userId}`, {
        method: 'PATCH',
        headers: reason ? { 'X-Audit-Log-Reason': reason } : {},
        body: JSON.stringify({ communication_disabled_until: until }),
    })
}

export async function removeTimeout(guildId: string, userId: string, reason?: string) {
    return request(`/guilds/${guildId}/members/${userId}`, {
        method: 'PATCH',
        headers: reason ? { 'X-Audit-Log-Reason': reason } : {},
        body: JSON.stringify({ communication_disabled_until: null }),
    })
}

export async function addRole(guildId: string, userId: string, roleId: string, reason?: string) {
    return request(`/guilds/${guildId}/members/${userId}/roles/${roleId}`, {
        method: 'PUT',
        headers: reason ? { 'X-Audit-Log-Reason': reason } : {},
    })
}

export async function removeRole(guildId: string, userId: string, roleId: string, reason?: string) {
    return request(`/guilds/${guildId}/members/${userId}/roles/${roleId}`, {
        method: 'DELETE',
        headers: reason ? { 'X-Audit-Log-Reason': reason } : {},
    })
}