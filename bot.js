require('dotenv').config();
const { Client, GatewayIntentBits, Partials } = require('discord.js');

const {
  DISCORD_BOT_TOKEN,
  DISCORD_CHANNEL_ID,
  ICHIGO_USER_ID = '168954153501065217',
  SITE_REPLY_URL = 'https://ichigoat.xyz/api/reply',
  BOT_SECRET
} = process.env;

if (!DISCORD_BOT_TOKEN || DISCORD_BOT_TOKEN.startsWith('PASTE_')) {
  console.error('ERROR: Set your real DISCORD_BOT_TOKEN in .env or host Environment Variables.');
  process.exit(1);
}
if (!BOT_SECRET || BOT_SECRET.startsWith('PASTE_')) {
  console.error('ERROR: Set your real BOT_SECRET in .env or host Environment Variables.');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Message, Partials.Channel]
});

client.once('ready', () => {
  console.log(`Logged in as ${client.user.tag} — listening for replies!`);
});

client.on('messageCreate', async (message) => {
  try {
    if (message.author.bot) return;
    if (DISCORD_CHANNEL_ID && !DISCORD_CHANNEL_ID.startsWith('PASTE_') && message.channelId !== DISCORD_CHANNEL_ID) return;
    if (ICHIGO_USER_ID && message.author.id !== ICHIGO_USER_ID) return;
    if (!message.reference?.messageId) return;

    const replyText = message.content?.trim();
    if (!replyText) return;

    let fallbackCid = '';
    try {
      const repliedMsg = await message.fetchReference();
      const footerText = repliedMsg?.embeds?.[0]?.footer?.text || '';
      const match = footerText.match(/ID:([a-zA-Z0-9_-]+)/);
      if (match) fallbackCid = match[1];
    } catch (_) {}

    const res = await fetch(SITE_REPLY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${BOT_SECRET}`
      },
      body: JSON.stringify({
        discordMessageId: message.reference.messageId,
        cid: fallbackCid,
        reply: replyText
      })
    });

    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) {
      await message.react('✅');
    } else {
      console.error('Reply sync failed:', res.status, data);
      await message.react('❌');
    }
  } catch (err) {
    console.error('Bot error:', err);
    try { await message.react('❌'); } catch (_) {}
  }
});

client.login(DISCORD_BOT_TOKEN);
