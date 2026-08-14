import type { RuleEvent, RuleContext } from '@/rules/types'
import * as rules from '@/rules'
import * as discord from './actions'

export async function handleRule(event: RuleEvent) {
    const ctx: RuleContext = { discord }

    for (const rule of Object.values(rules)) {
        if (rule.event !== event.type) continue

        try {
            await rule.run(event, ctx)
        } catch (err) {
            console.error(`[Rule] ${rule.event} failed:`, err)

            if (event.channelId) {
                await discord.sendMessage(
                    event.channelId,
                    `Couldn't complete task: ${err instanceof Error ? err.message : 'Unknown error'}`
                )
            }
        }
    }
}