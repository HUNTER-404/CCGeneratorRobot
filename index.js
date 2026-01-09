// THBD ELITE Telegram Bot (Node.js)
// BY THBD

const { Telegraf } = require("telegraf");
const axios = require("axios");

// ===================== CONFIG =====================
const BOT_TOKEN = "8202711945:AAES7fyV9vphhWmfh-ZMQGRR1PT17MsDnFM";
const CC_GEN_API = "https://kabirhomedecor.com/bot/api.php"; 
const CC_CHK_API = "https://kabirhomedecor.com/bot/api2.php"; 
const BIN_LOOKUP_API = "https://lookup.binlist.net/";
const MAX_CARDS_CHECK = 10;
const CC_GEN_QUANTITY = 10;

const bot = new Telegraf(BOT_TOKEN);

// ===================== HELPERS =====================

// escape all markdown characters
function escapeMD(text) {
  return text.replace(/[_*[\]()~`>#+\-=|{}.!]/g, "\\$&");
}

// random generators
function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function randMonth() { return String(rand(1, 12)).padStart(2, "0"); }
function randYear() { return String(rand(2025, 2030)); }
function randCVV() { return String(rand(100, 999)); }

// Extract 6‑digit BIN from any garbage text
function extractBin(input) {
  const match = input.match(/\d{6}/);
  return match ? match[0] : null;
}

// ===================== /start =====================
bot.start((ctx) => {
  const txt = escapeMD(`
💳 *WASIM 360 Demo CARDING BOT* 💳

Welcome, Elite User\!

Commands:

1️⃣ /cc \`BIN|MM|YYYY|CVV\`
   Generate 10 cards \(auto random if missing\)

2️⃣ /cc_chk \`CC|MM|YYYY|CVV\`
   Check up to 10 cards

3️⃣ /bin \`BIN\`
   BIN Lookup

4️⃣ /status
5️⃣ /settings
`);
  ctx.reply(txt, { parse_mode: "MarkdownV2" });
});

// ===================== /cc =====================
bot.command("cc", async (ctx) => {
  try {
    const raw = ctx.message.text.split(" ").slice(1).join(" ").trim();
    if (!raw) return ctx.reply(escapeMD("❌ Format → /cc BIN|MM|YYYY|CVV"), { parse_mode: "MarkdownV2" });

    const parts = raw.split("|");

    let bin = extractBin(parts[0] || "");
    if (!bin) return ctx.reply(escapeMD("❌ Invalid BIN. Must contain 6 digits."), { parse_mode: "MarkdownV2" });

    let month = parts[1]?.trim() || randMonth();
    if (!/^\d{1,2}$/.test(month)) month = randMonth();
    month = month.padStart(2, "0");

    let year = parts[2]?.trim() || randYear();
    if (!/^\d{4}$/.test(year)) year = randYear();

    let cvv = parts[3]?.trim() || randCVV();
    if (!/^\d{3,4}$/.test(cvv)) cvv = randCVV();

    const api_url = `${CC_GEN_API}?bin=${bin}&quantity=${CC_GEN_QUANTITY}&month=${month}&year=${year}`;

    ctx.reply(escapeMD(`⏳ Generating cards for BIN: ${bin} ...`), { parse_mode: "MarkdownV2" });

    const response = await axios.get(api_url);
    const data = response.data;

    if (data.status === 200 && Array.isArray(data.cards)) {
      let out = `*CC Generator Robot*\n\nGenerated ${data.count} Cards for BIN: \`${bin}\`\n\n`;

      const card_list = data.cards.map(card =>
        `• \`${card.number}|${card.month}|${card.year}|${card.cvv}\``
      ).join("\n");

      ctx.replyWithMarkdownV2(escapeMD(out) + card_list);
    } else {
      ctx.replyWithMarkdownV2(escapeMD("⚠️ API returned no cards."));
    }

  } catch (err) {
    ctx.replyWithMarkdownV2(escapeMD("⚠️ Error: " + err.message));
  }
});

// ===================== /cc_chk =====================
bot.command("cc_chk", async (ctx) => {
  try {
    const raw = ctx.message.text.split(" ").slice(1).join(" ").trim();
    if (!raw) {
      return ctx.replyWithMarkdownV2(
        escapeMD("❌ Format → /cc_chk CC|MM|YYYY|CVV, CC|MM|YYYY|CVV")
      );
    }

    let cards = raw.replace(/\r/g, "").split(/[\n,]+/).map(a => a.trim());
    cards = cards.slice(0, MAX_CARDS_CHECK);

    const api_format = cards.join("%0A");
    const api_url = `${CC_CHK_API}?cards=${api_format}`;

    ctx.replyWithMarkdownV2(escapeMD(`⏳ Checking ${cards.length} card(s)...`));

    const res = await axios.get(api_url);
    const data = res.data;

    if (!data || !Array.isArray(data)) {
      return ctx.replyWithMarkdownV2(escapeMD("⚠️ Invalid response from API."));
    }

    const live = [];
    const dead = [];

    data.forEach(r => {
      const line = `\`${r.card_data}\` → ${r.reason}`;
      if (r.valid === true && r.status_simulated === "LIVE") {
        live.push("✅ " + line);
      } else {
        dead.push("❌ " + line);
      }
    });

    let out = `*WASIM 360 CHECKER RESULTS*\n\n`;

    out += live.length ? `💚 *LIVE* (${live.length})\n${live.join("\n")}\n\n`
                       : "💔 *NO LIVE CARDS*\n\n";

    out += dead.length ? `🚫 *DEAD* (${dead.length})\n${dead.join("\n")}` : "";

    ctx.replyWithMarkdownV2(escapeMD(out));

  } catch (err) {
    ctx.replyWithMarkdownV2(escapeMD("⚠️ Error: " + err.message));
  }
});

// ===================== /bin =====================
bot.command("bin", async (ctx) => {
  try {
    const bin = ctx.message.text.split(" ")[1];
    if (!bin || !/^\d{6}$/.test(bin)) {
      return ctx.replyWithMarkdownV2(escapeMD("❌ BIN must be 6 digits"));
    }

    ctx.replyWithMarkdownV2(escapeMD(`⏳ Checking BIN: ${bin} ...`));

    const res = await axios.get(`${BIN_LOOKUP_API}${bin}`);
    const d = res.data;

    if (!d.scheme) return ctx.replyWithMarkdownV2(escapeMD("⚠️ No data found"));

    const out = `
*BIN LOOKUP RESULT: \`${bin}\`*

💳 *Scheme:* ${d.scheme.toUpperCase()}
🧬 *Type:* ${d.type || "N/A"}
⭐ *Brand:* ${d.brand || "N/A"}
🏦 *Bank:* ${d.bank?.name || "N/A"}
🌎 *Country:* ${d.country?.emoji || ""} ${d.country?.name} (\`${d.country?.currency}\`)
`;

    ctx.replyWithMarkdownV2(escapeMD(out));

  } catch (err) {
    ctx.replyWithMarkdownV2(escapeMD("⚠️ Error: " + err.message));
  }
});

// ===================== OTHER COMMANDS =====================
bot.command(["status", "settings"], (ctx) => {
  ctx.replyWithMarkdownV2(escapeMD("🚧 Command under construction"));
});

// ===================== START BOT =====================
bot.launch();
console.log("🤖 WASIM 360 Bot is running...");
LITE Bot is running...");
