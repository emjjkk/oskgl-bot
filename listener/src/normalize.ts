export function normalizeEvent(type: string, data: any) {
    switch (type) {
        case 'GUILD_CREATE':
            return {
                type: 'guild.create',
                guildId: data.id,
                name: data.name,
            }

        case 'MESSAGE_CREATE':
            return {
                type: 'message.create',
                guildId: data.guild_id,
                channelId: data.channel_id,
                messageId: data.id,
                author: {
                    id: data.author.id,
                    username: data.author.username,
                    bot: data.author.bot ?? false,
                },
                content: data.content,
            }

        case 'GUILD_MEMBER_REMOVE':
            return {
                type: 'member.leave',
                guildId: data.guild_id,
                user: {
                    id: data.user.id,
                    username: data.user.username,
                },
            }

        default:
            return {
                type: type.toLowerCase(),
                data,
            }
    }
}