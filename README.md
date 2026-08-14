# oskgl-discord-bot

A custom Discord moderation and utility bot built for the Open Source Kigali Discord server.

The bot is designed around a lightweight, modular architecture. Discord interactions are handled through a Next.js HTTP endpoint, while a separate Node.js listener maintains a persistent Discord Gateway connection and forwards normalized events to the application's rule engine.

The goal is to keep commands, interactions, and automated moderation rules separated so that new functionality can be added without turning the bot into one giant handler.

## What it is

`oskgl-discord-bot` currently provides:

* Slash commands such as `/ping` and `/init-verification`
* Interactive Discord components such as verification buttons
* Automated event-based rules
* Moderation actions including bans, kicks, timeouts, and role management
* A Discord Gateway listener for real-time server events
* A normalized event system that allows rules to work independently of Discord's raw Gateway payloads
* An HTTP API for receiving and processing Discord interactions
* A simple web page with information about the bot and an invite link

The project is split into two main parts:

```text
Next.js application
    ├── Discord interactions
    ├── Commands
    ├── Interaction handlers
    ├── Rule engine
    └── Discord REST actions

Listener
    ├── Discord Gateway connection
    ├── Gateway event handling
    ├── Event normalization
    └── Event forwarding to Next.js
```

Discord interactions such as slash commands and buttons are received by the Next.js application through `/api/interactions`. The listener receives Gateway events, normalizes them, and sends them to `/api/listener`, where the rule engine decides what should happen.

For more information about Discord's interaction model, see the [Discord Interactions & Commands documentation](https://docs.discord.com/developers/platform/interactions?utm_source=chatgpt.com). ([Documentation - Discord][1])

## Tech Stack

* **Next.js 16** - Application framework and HTTP API
* **React 19** - Web UI
* **TypeScript** - Application and listener code
* **Tailwind CSS 4** - Styling
* **Node.js** - Discord Gateway listener
* **WebSocket (`ws`)** - Discord Gateway connection
* **Discord API v10** - Commands, interactions, Gateway events, and moderation actions
* **`discord-interactions`** - Verification of Discord interaction signatures
* **`@discordjs/rest`** - Discord REST API access for command registration
* **Neon** - PostgreSQL database access
* **Biome** - Formatting and linting

The listener intentionally runs separately from Next.js because the Discord Gateway requires a persistent WebSocket connection. The Next.js application can remain focused on HTTP requests and application logic.

## Development

Clone the repository and install the dependencies:

```bash
git clone https://github.com/emjjkk/oskgl-bot.git
cd oskgl-bot
npm install
```

Create the required environment variables for the application and listener.

At minimum, the project expects values such as:

```env
# .env.local
DISCORD_TOKEN=your_bot_token
DISCORD_PUBLIC_KEY=your_discord_public_key
NEXT_PUBLIC_DISCORD_APPLICATION_ID=your_application_id
DATABASE_URL=your_database_url
API_URL=http://localhost:3000

# listener/env
DISCORD_TOKEN=your_bot_token
LISTENER_PORT=3001
API_URL=http://localhost:3000/api/listener
```

Run the Next.js application:

```bash
npm run dev
```

Then run the Discord Gateway listener separately:

```bash
npm run dev -w @oskgl-bot/listener
```

During development, the architecture is:

```text
Discord Gateway
      |
      v
listener :3001
      |
      | POST /api/listener
      v
Next.js :3000
      |
      v
Rule Engine
```

The listener needs the Next.js application running because it forwards normalized Discord events to `/api/listener`.

## Adding Slash Commands

Slash commands are defined in `commands/commands.json`.

For example:

```json
{
    "name": "ping",
    "description": "Replies with Pong!"
}
```

Then create the corresponding handler in `commands/`:

```ts
import type { APIChatInputApplicationCommandInteraction } from 'discord-api-types/v10'

export default function ping(_interaction: APIChatInputApplicationCommandInteraction) {
    return { type: 4, data: { content: 'Pong!' }}
}
```

Register the handler in `commands/index.ts`:

```ts
import ping from './ping'

export default {
    ping,
}
```

The command registration data and command handler are intentionally separate. `commands.json` tells Discord what the command looks like, while the TypeScript handler determines what happens when it is used.

After adding or changing a command, register the commands with Discord:

```bash
npx tsx scripts/register-commands.ts
```

The registration script will ask for the bot token and application ID.

Discord's official documentation for application commands is available here:

[Discord Application Commands documentation](https://docs.discord.com/developers/interactions/application-commands?utm_source=chatgpt.com) ([Documentation - Discord][2])

## Adding Interactions

Interactions are used for things such as buttons, select menus, and other interactive Discord components.

Interaction handlers live in `interactions/`.

For example, the verification button uses a custom ID:

```text
verify:1537794238933114950
```

The first part identifies the handler and the remaining values are passed to it as arguments.

Create a handler:

```ts
export default async function verify(interaction: APIMessageComponentInteraction, roleId: string) {
    // handle interaction
}
```

Then register it in `interactions/index.ts`:

```ts
import verify from './verify'

export default {
    verify,
}
```

The interaction router in `lib/discord/interactions.ts` takes care of splitting the custom ID and finding the appropriate handler.

For example:

```text
verify:ROLE_ID
  |
  +-- handler: verify
  |
  +-- argument: ROLE_ID
```

Responses can also be ephemeral. For example, the verification confirmation uses Discord's ephemeral message flag:

```ts
return {
    type: 4,
    data: {
        content: 'You are now verified.',
        flags: 64,
    },
}
```

This means the confirmation is only visible to the user who clicked the button.

Discord's documentation covers buttons, components, modals, and other interaction types in the [Interactions Overview](https://docs.discord.com/developers/interactions/overview?utm_source=chatgpt.com). ([Documentation - Discord][3])

## Adding Rules

Rules are event-driven pieces of moderation or automation logic.

Rules live under:

```text
rules/
```

A rule defines:

1. Which event it listens for
2. What should happen when that event occurs

For example:

```ts
import type { Rule } from '../types'

const rule: Rule = {
    event: 'message.create',

    async run(event, ctx) {
        if (event.channelId !== 'YOUR_CHANNEL_ID') return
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
```

Then export the rule from `rules/index.ts`:

```ts
export { default as banSpecificChannel } from './moderation/ban-specific-channel'
```

The rule engine automatically loads the exported rules and runs the ones matching the incoming event:

```text
Discord Gateway
      |
      v
MESSAGE_CREATE
      |
      v
normalizeEvent()
      |
      v
message.create
      |
      v
handleRule()
      |
      v
matching rules
      |
      v
Discord actions
```

This keeps moderation logic independent from the Discord Gateway implementation.

Rules can use the shared Discord actions in `lib/discord/actions.ts`, including:

```text
sendMessage()
banMember()
kickMember()
timeoutMember()
removeTimeout()
addRole()
removeRole()
```

Discord Gateway events and intents are documented in the [Discord Gateway documentation](https://docs.discord.com/developers/events/gateway?utm_source=chatgpt.com). ([Documentation - Discord][4])

## Contributing

Contributions are welcome.

If you want to work on an issue:

1. Open an issue describing the bug, improvement, or feature. If you would like to work on it, please mention so. Alternatively, you request for an existing issue to be assigned to you
2. Wait for the issue to be assigned to you before starting significant work.
3. Fork the repository and create a branch for your changes.
4. Make your changes and test them locally.
5. Open a pull request.
6. Reference the issue in the pull request description, for example:

```text
Closes #123
```

Please keep pull requests focused on the issue being addressed and avoid unrelated changes where possible.

For larger changes, opening an issue first is recommended so the approach can be discussed before implementation.

## Contributors

The original code for this project was written by [@emjjkk](https://github.com/emjjkk).

Contributions from the Open Source Kigali community and outside are welcome and appreciated.

## License

This project is licensed under the MIT License.

See the [LICENSE](LICENSE) file for the full license text.

[1]: https://docs.discord.com/developers/platform/interactions?utm_source=chatgpt.com "Interactions & Commands - Documentation - Discord"
[2]: https://docs.discord.com/developers/interactions/application-commands?utm_source=chatgpt.com "Application Commands - Documentation - Discord"
[3]: https://docs.discord.com/developers/interactions/overview?utm_source=chatgpt.com "Interactions Overview - Documentation - Discord"
[4]: https://docs.discord.com/developers/events/gateway?utm_source=chatgpt.com "Gateway - Documentation - Discord"
