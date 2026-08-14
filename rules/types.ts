export type RuleEvent = {
    type: string
    guildId?: string
    channelId?: string
    messageId?: string
    author?: {
        id: string
        username: string
        bot?: boolean
    }
    content?: string
    [key: string]: unknown
}

export type RuleContext = {
    discord: typeof import('@/lib/discord/actions')
}

export type Rule = {
    event: string
    run: (event: RuleEvent, ctx: RuleContext) => Promise<void> | void
}