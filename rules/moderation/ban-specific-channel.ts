import type { Rule } from '../types'

const CHANNEL_ID = '1537819683980447836'

const rule: Rule = {
    event: 'message.create',

    async run(event, ctx) {
        if (event.channelId !== CHANNEL_ID) return
        if (event.author?.bot) return
        if (!event.guildId || !event.author?.id) return

        await ctx.discord.banMember(
            event.guildId,
            event.author.id,
            'Posted in a restricted channel.'
        )
    },
}

export default rule