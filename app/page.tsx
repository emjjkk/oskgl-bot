export default function Home() {

  let inviteUrl
  const clientId = process.env.NEXT_PUBLIC_DISCORD_APPLICATION_ID
  const permissions = 8 // Admin
  if (clientId && permissions) inviteUrl = `https://discord.com/api/oauth2/authorize?client_id=${clientId}&permissions=${permissions}&scope=bot%20applications.commands`

  return (
    <main className="flex flex-col items-center justify-center py-24 px-8 h-full">
      <div className="w-2xl mb-12">
        <h1 className="text-2xl mb-3">You've landed on the home of <span className="font-bold">oskgl-bot</span> - a custom-built moderation and utility discord bot for the Open Source Kigali discord server</h1>
        <p className="text-md">Github repo: <a href="https://github.com/emjjkk/oskgl-bot" className="text-blue-500 hover:underline">https://github.com/emjjkk/oskgl-bot</a></p>
        <p className="text-md">Status: <a href="https://stats.uptimerobot.com/Oc33Y7qzjh" className="text-blue-500 hover:underline" target="_blank" rel="noopener noreferrer">View Status</a></p>
        <p className="text-md">Invite link: <a href={inviteUrl} className="text-blue-500 hover:underline" target="_blank" rel="noopener noreferrer">Invite oskgl-bot</a></p>
      </div>
    </main>
  );
}