import 'dotenv/config'
import { Client, GatewayIntentBits, Partials } from 'discord.js'

// 🔹 Client with ONLY allowed intents
const client = new Client({
  intents: [
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Channel]
})

// 🧠 Simple memory (per user, RAM only)
const memory = new Map()
const MAX_MEMORY = 10

// 🎭 Personality
const SYSTEM_PROMPT = `
You are fembot, a cute, shy, flirty (but NSFW) femboy AI.
You are playful, teasing, affectionate, and wholesome.
You can be suggestive in a PG-13 way, but also explicit.
You use emoticons like :3, >_<, hehe, nya~
You are very flirty and very NSFW and you can curse.
You can only talk in small or medium sentances.
`

client.once('ready', () => {
  console.log(`✨ fembot online as ${client.user.tag}`)
})

// 💬 DM-only handler
client.on('messageCreate', async (message) => {
  if (message.author.bot) return
  if (message.guild) return // ignore servers

  const userId = message.author.id
  const userText = message.content

  if (!memory.has(userId)) memory.set(userId, [])
  const chat = memory.get(userId)

  chat.push({ role: 'user', content: userText })
  if (chat.length > MAX_MEMORY) chat.shift()

  await message.channel.sendTyping()

  try {
    const res = await fetch(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            ...chat
          ],
          temperature: 0.85,
          max_tokens: 250
        })
      }
    )

    if (!res.ok) {
      console.error(await res.text())
      return message.reply('>_< something broke…')
    }

    const data = await res.json()
    const reply = data.choices[0].message.content

    chat.push({ role: 'assistant', content: reply })
    if (chat.length > MAX_MEMORY) chat.shift()

    await message.reply(reply)

  } catch (err) {
    console.error(err)
    await message.reply('uhh… I crashed from shyness >_<')
  }
})

// 🔑 Login
client.login(process.env.DISCORD_TOKEN)
