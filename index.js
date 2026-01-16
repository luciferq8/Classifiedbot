// ====== الإعدادات الأساسية ==========================================================================================
const express = require('express');
const app = express();
app.get('/', (req, res) => res.send('Classified Bot is Online! 🚀'));
app.listen(3000, () => console.log('Web Server ready on port 3000'));

require('dotenv').config();

const {
  Client,
  GatewayIntentBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  EmbedBuilder,
  ActivityType,
  ModalBuilder,
  MessageFlags,
  PermissionsBitField,
  TextInputBuilder,
  TextInputStyle
} = require('discord.js');
const db = require('node-json-db');
const ms = require('ms');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

function initUser(guildId, userId) {
  if (!db.has(`credits_${guildId}_${userId}`)) {
    db.set(`credits_${guildId}_${userId}`, 0);
  }
}

const prefix   = "";                        // بادئة أوامرك
const ownerID  = "777125629308698636";      // ايدي الأونر
const botID    = "1399492863305187408";     // ايدي البوت
const BANK_CHANNEL_ID = '1401658645028012192'; // ← غيّره لآيدي الروم


client.once('ready', () => {
  console.log(`${client.user.tag} ready ✅`);

  client.user.setPresence({
    activities: [{ name: 'Classified Community', type: ActivityType.Watching }],
    status: 'idle', // اختياري: 'online' | 'idle' | 'dnd' | 'invisible'
  });
});

// ضَعها مرة واحدة أعلى الملف (قبل الاستخدام)
function formatHM(millis) {
  const h = Math.floor(millis / 3600000);
  const m = Math.ceil((millis % 3600000) / 60000);
  if (h > 0) return `${h} ساعة و ${m} دقيقة`;
  return `${m} دقيقة`;
}

// =============================  الدوال  ==========================================
async function showMoneySection(interaction) {
  // 1) صف الأزرار لأوامر المال
  const row1 = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('cmd_فلوسي')
      .setLabel('رصيدي')
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId('cmd_تحويل')
      .setLabel('تحويل')
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId('cmd_راتب')
      .setLabel('راتب')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId('cmd_سرقة')
      .setLabel('سرقة')
      .setStyle(ButtonStyle.Danger),
  );
    const row2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('cmd_حماية')
      .setLabel('حماية')
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId('cmd_بخشيش')
      .setLabel('بخشيش')
      .setStyle(ButtonStyle.Primary)
  );

  const embed = new EmbedBuilder()
    .setColor('#FFD700')
    .setTitle('💰 أوامر قسم المال')
    .setDescription('اضغط على أحد الأزرار لتنفيذ الأمر أو يمكنك كتابة الأمر يدوياً');

  await interaction.reply({
    embeds: [embed],
    components: [row1, row2],
    ephemeral: true
  });
}

// ======================================================= قسم أوامر ===================================================================

// ====== القائمة الرئيسية (قسم أوامر) ======
client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;
  if (message.content.trim() !== `${prefix}اوامر`) return;

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('section_money')
      .setLabel('💰 قسم المال')
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId('section_market')
      .setLabel('📈 قسم السوق')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId('section_shop')
      .setLabel('🏪 قسم المتجر')
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId('section_leaderboard')
      .setLabel('🏆 قسم المتصدرين')
      .setStyle(ButtonStyle.Primary)
  );

  const embed = new EmbedBuilder()
    .setColor('#0099FF')
    .setTitle('📋 القائمة الرئيسية')
    .setThumbnail('https://media.discordapp.net/attachments/1268001404287582230/1400612881942315088/dddlogo1.png?ex=6891e325&is=689091a5&hm=3ab879c77778ff11893f50a9ac316ec565000d14ce987ae5ae8c3acf86fc319c&=&format=webp&quality=lossless')
    .setImage('https://media.discordapp.net/attachments/1268001404287582230/1401966635484450948/homebanner.png?ex=689232ad&is=6890e12d&hm=fb987e245f1b0183a9d82a2e6a49809601a22b4ee5c2d720553621542b07863f&=&format=webp&quality=lossless&width=1872&height=749')
    .setDescription('**الأوامر المدعومة كتابيا : استثمار , تحويل , سرقة , راتب , بخشيش , استعلامات**')
    .addFields({ name: '\u200B', value: '**اضغط على أحد الأزرار لاختيار القسم الذي تريد استكشافه**', inline: false })

  await message.reply({ embeds: [embed], components: [row] });
});

// ====== التعامل مع ضغط أزرار القائمة الرئيسية ======
client.on('interactionCreate', async (interaction) => {
  if (!interaction.isButton()) return;

  switch (interaction.customId) {
    case 'section_money':
      return showMoneySection(interaction);
    case 'section_market':
      return showMarketSection(interaction);
    case 'section_shop':
      return showShopSection(interaction);
  }
});


// ===============================================  رصيد الحساب  ==============================================================
client.on('interactionCreate', async interaction => {
  if (interaction.isButton()) {
    // 2) تنفيذ أوامر المال مباشرة
    switch (interaction.customId) {
      case 'cmd_فلوسي': {
        initUser(interaction.guild.id, interaction.user.id);
        const bal = db.get(`credits_${interaction.guild.id}_${interaction.user.id}`);
        return interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor('#FFD700')
              .setTitle('💰〢Classified Bank')
              .setDescription(`رصيد حسابك الحالي: **${bal} د.ك**`)
              .setThumbnail('https://cdn.discordapp.com/attachments/1267873589265174588/1401700828829712515/18209269.png?ex=68913b1f&is=688fe99f&hm=530b6182af5083029608132798184a15c53d51134de85ecb1e81f118604c30ab&')
          ],
          ephemeral: true
        });
      }
            
// ===============================================  استلام الراتب   ==============================================================

case 'cmd_راتب': {
  const last = db.get(`salaryCd_${interaction.user.id}`) || 0;
  const CD_MS = 12 * 60 * 60 * 1000; // 12 ساعة بالمللي ثانية
  const elapsed = Date.now() - last;

  if (elapsed < CD_MS) {
    const remain = CD_MS - elapsed;
    const h = Math.floor(remain / 3600000);
    const m = Math.floor((remain % 3600000) / 60000);

    return interaction.reply({
      content: `⏳ يمكنك استلام راتبك بعد **${h} ساعة و ${m} دقيقة**`,
      ephemeral: true
    });
  }

  const salary = Math.floor(Math.random() * (5000 - 750 + 1)) + 750;
  initUser(interaction.guild.id, interaction.user.id);
  db.add(`credits_${interaction.guild.id}_${interaction.user.id}`, salary);
  db.set(`salaryCd_${interaction.user.id}`, Date.now());

  return interaction.reply({
    embeds: [
      new EmbedBuilder()
        .setColor('#FFD700')
        .setTitle('📄 راتبك وصل')
        .setDescription(`لقد استلمت **${salary} د.ك**`)
    ],
    ephemeral: true
  });
}
// ===============================================  استلام بخشيش   ==============================================================
case 'cmd_بخشيش': {
  const last = db.get(`tipCd_${interaction.user.id}`) || 0;
  const CD_MS = 60 * 60 * 1000; // 1 ساعة بالمللي ثانية
  const elapsed = Date.now() - last;

  if (elapsed < CD_MS) {
    const remain = CD_MS - elapsed;
    const minutesLeft = Math.ceil(remain / 60000); // المتبقي بالدقائق

    return interaction.reply({
      content: `⏳ يمكنك أخذ بخشيش بعد **${minutesLeft} دقيقة**`,
      ephemeral: true
    });
  }

  const tip = Math.floor(Math.random() * (750 - 250 + 1)) + 250;
  initUser(interaction.guild.id, interaction.user.id);
  db.add(`credits_${interaction.guild.id}_${interaction.user.id}`, tip);
  db.set(`tipCd_${interaction.user.id}`, Date.now());

  return interaction.reply({
    content: `💵 حصلت على **${tip} د.ك** بخشيش!`,
    ephemeral: true
  });
}
// =============================================== حمايه  ==============================================================
      case 'cmd_حماية': {
        initUser(interaction.guild.id, interaction.user.id);
        const bal = db.get(`credits_${interaction.guild.id}_${interaction.user.id}`);
        if (bal < 1000) {
          return interaction.reply({ content: '❌ تحتاج 1000 د.ك للحماية', ephemeral: true });
        }
        const cd = db.get(`protectCd_${interaction.user.id}`) || 0;
        if (Date.now() - cd < ms('12h')) {
          const left = ms(ms('12h') - (Date.now() - cd), { long: true });
          return interaction.reply({ content: `⏳ الحماية متاحة بعد **${left}**`, ephemeral: true });
        }
        db.subtract(`credits_${interaction.guild.id}_${interaction.user.id}`, 1000);
        db.set(`protectCd_${interaction.user.id}`, Date.now());
        db.set(`protectExpire_${interaction.user.id}`, Date.now() + ms('6h'));
        return interaction.reply({ content: '🛡 تم تفعيل الحماية لـ 6 ساعات', ephemeral: true });
      }

// =============================================== حمايه  ==============================================================
            
      case 'cmd_تحويل': {
        const modal = new ModalBuilder()
          .setCustomId('modal_تحويل')
          .setTitle('💸 تحويل أموال');

        const userInput = new TextInputBuilder()
          .setCustomId('modalTo')
          .setLabel('منشن أو ايدي الهدف')
          .setStyle(TextInputStyle.Short)
          .setPlaceholder('@user أو ايدي');

        const amountInput = new TextInputBuilder()
          .setCustomId('modalAmt')
          .setLabel('المبلغ')
          .setStyle(TextInputStyle.Short)
          .setPlaceholder('رقم المبلغ');

        modal.addComponents(
          new ActionRowBuilder().addComponents(userInput),
          new ActionRowBuilder().addComponents(amountInput)
        );

        return interaction.showModal(modal);
      }
// ----------------------------------------------
      case 'cmd_سرقة': {
        const modal = new ModalBuilder()
          .setCustomId('modal_سرقة')
          .setTitle('🗡️ سرقة أموال');

        const targetInput = new TextInputBuilder()
          .setCustomId('modalTarget')
          .setLabel('منشن أو ايدي الضحية')
          .setStyle(TextInputStyle.Short)
          .setPlaceholder('@user أو ايدي');

        modal.addComponents(new ActionRowBuilder().addComponents(targetInput));
        return interaction.showModal(modal);
      }
    }
  }
});

// ====== التعامل مع بيانات المودالات ======
// ====== التعامل مع بيانات المودالات ======
client.on('interactionCreate', async (interaction) => {
  if (!interaction.isModalSubmit()) return;

  if (interaction.customId === 'modal_تحويل') {
    const raw = interaction.fields.getTextInputValue('modalTo');
    const targetId = raw.replace(/\D/g, '');
    const amount = parseInt(interaction.fields.getTextInputValue('modalAmt'), 10);
    if (!targetId || isNaN(amount) || amount <= 0) {
      return interaction.reply({ content: '❌ بيانات غير صحيحة', ephemeral: true });
    }

    initUser(interaction.guild.id, interaction.user.id);
    initUser(interaction.guild.id, targetId);

    const bal = db.get(`credits_${interaction.guild.id}_${interaction.user.id}`);
    if (bal < amount) {
      return interaction.reply({ content: '❌ رصيدك غير كافي', ephemeral: true });
    }

    db.subtract(`credits_${interaction.guild.id}_${interaction.user.id}`, amount);
    db.add(`credits_${interaction.guild.id}_${targetId}`, amount);
    return interaction.reply({ content: `✅ تم تحويل **${amount} د.ك** إلى <@${targetId}>`, ephemeral: true });
  }

  if (interaction.customId === 'modal_سرقة') {
    const raw = interaction.fields.getTextInputValue('modalTarget');
    const victimId = raw.replace(/\D/g, '');
    if (!victimId) {
      return interaction.reply({ content: '❌ منشن أو ايدي غير صالح', ephemeral: true });
    }

    // 1) كول داون السارق
    const COOLDOWN_MS = 6 * 60 * 60 * 1000; // 6 ساعات
    const lastSteal = db.get(`stealCd_${interaction.user.id}`) || 0;
    const elapsed = Date.now() - lastSteal;
    if (elapsed < COOLDOWN_MS) {
      const remain = COOLDOWN_MS - elapsed;
      return interaction.reply({
        content: `⏳ لا يمكنك السرقة الآن. المتبقي لانتهاء فترة الانتظار: **${formatHM(remain)}**`,
        ephemeral: true
      });
    }

    // 2) تهيئة الحسابات
    initUser(interaction.guild.id, interaction.user.id);
    initUser(interaction.guild.id, victimId);

    // 3) حماية الضحية
    const protectUntil = db.get(`protectExpire_${victimId}`) || 0;
    if (protectUntil > Date.now()) {
      const remain = protectUntil - Date.now();
      return interaction.reply({
        content: `🛡 لا يمكنك سرقته، لديه حماية نشطة. المتبقي لانتهاء الحماية: **${formatHM(remain)}**`,
        ephemeral: true
      });
    }

    // 4) رصيد الضحية
    const victimBal = db.get(`credits_${interaction.guild.id}_${victimId}`) || 0;
    if (victimBal < 1) {
      return interaction.reply({
        content: `💸 لا يمكنك سرقته، لا يملك رصيدًا كافيًا (رصيده الحالي: **${victimBal} د.ك**).`,
        ephemeral: true
      });
    }

    // ====== تنفيذ السرقة ======
    const pct = Math.floor(Math.random() * 11) + 5;
    let stolen = Math.floor(victimBal * (pct / 100));
    if (stolen < 1) stolen = 1;

    db.subtract(`credits_${interaction.guild.id}_${victimId}`, stolen);
    db.add(`credits_${interaction.guild.id}_${interaction.user.id}`, stolen);
    db.set(`stealCd_${interaction.user.id}`, Date.now());

    // تبليغ الضحية بالخاص
    try {
      const victimUser = await interaction.client.users.fetch(victimId);
      if (!victimUser.bot && victimUser.id !== interaction.user.id) {
        await victimUser.send({
          content:
            `⚠️ تنبيه سرقة\n` +
            `الخادم: ${interaction.guild.name}\n` +
            `السارق: ${interaction.user.tag} (<@${interaction.user.id}>)\n` +
            `المبلغ: ${stolen} د.ك (~${pct}%)\n` +
            `نصيحة: فعِّل حماية السرقة إن كانت متاحة لديك.`
        });
      }
    } catch (err) {
      console.error('Failed to DM victim about theft:', err);
    }

    return interaction.reply({
      content: `💀 سرقت **${stolen} د.ك** (~${pct}%) من <@${victimId}>`,
      ephemeral: true
    });
  }
});
// ======================================================== دعم الكتابة اليدوية لنفس الأوامر ==========================================================
// ====== أوامر كتابية: تحويل / سرقة / راتب / بخشيش ======
client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;

  // تطبيع عربي بسيط
  const raw  = message.content.trim();
  const norm = raw
    .replace(/\u0640/g, '')        // حذف التطويل
    .replace(/[أإآ]/g, 'ا')        // توحيد الألف
    .replace(/ة/g, 'ه')         // مهم: "سرقة" -> "سرقه"  
    .replace(/\s+/g, ' ')
    .trim();

  const guildId = message.guild.id;
  const userId  = message.author.id;

// ================== تحويل ==================
// صيغ: "تحويل @منشن 500" أو "تحويل 123456789 500"
const transMatch = norm.match(/^\s*تحويل\s+(.+)\s+(\d+)$/i);
if (transMatch) {
  const targetRaw = transMatch[1];
  const amount    = parseInt(transMatch[2], 10);

  const targetId  = (message.mentions.users.first()?.id) || targetRaw.replace(/\D/g, '');
  if (!targetId || !Number.isFinite(amount) || amount <= 0) {
    return message.reply('❌ الصيغة الصحيحة: **تحويل @منشن المبلغ**');
  }

  // منع التحويل لنفسك أو إلى بوت
  if (targetId === userId) return message.reply('❌ لا يمكنك التحويل إلى نفسك.');
  const tUser = await message.client.users.fetch(targetId).catch(() => null);
  if (!tUser) return message.reply('❌ العضو غير موجود.');
  if (tUser.bot) return message.reply('❌ لا يمكن التحويل إلى بوت.');

  initUser(guildId, userId);
  initUser(guildId, targetId);

  const bal = db.get(`credits_${guildId}_${userId}`) || 0;
  if (bal < amount) return message.reply('❌ رصيدك غير كافٍ.');

  db.subtract(`credits_${guildId}_${userId}`, amount);
  db.add(`credits_${guildId}_${targetId}`, amount);

  return message.reply(`✅ تم تحويل **${amount} د.ك** إلى <@${targetId}>.`);
}
  // ==================================================================================================
// ================== سرقة (يدعم "سرقة @منشن" و "@منشن سرقة" + يطابق "سرقة/سرقه") ==================
const stealMatch = norm.match(/^سرقه?\s+(.+)$/i) || norm.match(/^(.+)\s+سرقه?$/i);

if (stealMatch) {
  const victimRaw = stealMatch[1];
  const victimId  = (message.mentions.users.first()?.id) || victimRaw.replace(/\D/g, '');
  if (!victimId) return message.reply('❌ منشن أو آيدي غير صالح');

  const COOLDOWN_MS = 6 * 60 * 60 * 1000;
  const lastSteal   = db.get(`stealCd_${userId}`) || 0;
  const elapsed     = Date.now() - lastSteal;
  if (elapsed < COOLDOWN_MS) {
    const remain = COOLDOWN_MS - elapsed;
    return message.reply(`⏳ لا يمكنك السرقة الآن. المتبقي: **${formatHM(remain)}**`);
  }

  initUser(guildId, userId);
  initUser(guildId, victimId);

  const protectUntil = db.get(`protectExpire_${victimId}`) || 0;
  if (protectUntil > Date.now()) {
    const remain = protectUntil - Date.now();
    return message.reply(`🛡 لديه حماية نشطة. المتبقي: **${formatHM(remain)}**`);
  }

  const victimBal = db.get(`credits_${guildId}_${victimId}`) || 0;
  if (victimBal < 1) return message.reply('💸 لا يملك رصيدًا كافيًا');

  const pct = Math.floor(Math.random() * 11) + 5; // 5%..15%
  let stolen = Math.floor(victimBal * (pct / 100));
  if (stolen < 1) stolen = 1;

  db.subtract(`credits_${guildId}_${victimId}`, stolen);
  db.add(`credits_${guildId}_${userId}`, stolen);
  db.set(`stealCd_${userId}`, Date.now());

  try {
    const victimUser = await message.client.users.fetch(victimId);
    if (!victimUser.bot && victimUser.id !== userId) {
      await victimUser.send(
        `⚠️ تنبيه سرقة\nالخادم: ${message.guild.name}\nالسارق: ${message.author.tag} (<@${userId}>)\nالمبلغ: ${stolen} د.ك (~${pct}%)\nنصيحة: فعِّل حماية السرقة إن كانت متاحة لديك.`
      );
    }
  } catch {}

  return message.reply(`💀 سرقت **${stolen} د.ك** (~${pct}%) من <@${victimId}>`);
}

  // ================== راتب ==================
  if (/^راتب$/i.test(norm)) {
    const last = db.get(`salaryCd_${userId}`) || 0;
    const CD_MS = 12 * 60 * 60 * 1000; // 12 ساعة
    const elapsed = Date.now() - last;

    if (elapsed < CD_MS) {
      const remain = CD_MS - elapsed;
      const h = Math.floor(remain / 3600000);
      const mLeft = Math.floor((remain % 3600000) / 60000);
      return message.reply(`⏳ يمكنك استلام راتبك بعد **${h} ساعة و ${mLeft} دقيقة**`);
    }

    const salary = Math.floor(Math.random() * (5000 - 750 + 1)) + 750;
    initUser(guildId, userId);
    db.add(`credits_${guildId}_${userId}`, salary);
    db.set(`salaryCd_${userId}`, Date.now());
    return message.reply(`📄 راتبك وصل: **${salary} د.ك**`);
  }
    
 //====================== استثمار (كتابياً) ==================
// الصيغة: "استثمار 2500"
const investMatch = norm.match(/^\s*استثمار\s+(\d+)$/i);
if (investMatch) {
  const amount = parseInt(investMatch[1], 10);

  // تحقق من صحة المبلغ
  if (!Number.isFinite(amount) || amount <= 0) {
    return message.reply('❌ اكتب مبلغًا صحيحًا. مثال: **استثمار 2500**');
  }

  // تحقق الرصيد
  const bal = getBalance(guildId, userId);
  if (bal < amount) {
    return message.reply('❌ رصيدك غير كافٍ لهذا الاستثمار.');
  }

  // خصم المبلغ المستثمر
  subBalance(guildId, userId, amount);

  // نتيجة عشوائية: ربح/خسارة
  const isProfit = Math.random() < 0.5; // 50/50
  const pct   = Math.floor(isProfit ? (2 + Math.random() * 54) : (2 + Math.random() * 73)); // ربح 2..55% أو خسارة 2..75%
  const delta = Math.round(amount * (pct / 100));
  const result = isProfit ? delta : -delta;

  // إعادة الأصل + الربح/الخسارة
  addBalance(guildId, userId, amount + result);

  // تجهيز الإمبد
  const embed = new EmbedBuilder()
    .setColor(isProfit ? 0x22c55e : 0xef4444)
    .setTitle(isProfit ? '💼 استثمار ناجح' : '💼 استثمار خاسر')
    .setThumbnail(
      isProfit
        ? 'https://cdn.discordapp.com/attachments/1268001404287582230/1401968938245689424/succinv.jpg?ex=689234d2&is=6890e352&hm=44c4602c2bcb8d6671982eccd58c1763f9712ff59e3e15f440805592c887e292&' // ناجح
        : 'https://media.discordapp.net/attachments/1268001404287582230/1401967005975974030/2763949-200.png?ex=68923305&is=6890e185&hm=02263fe998596587600cbe0b3f48a9aa6f5f75acae4c685f20c73a38cbcad24e&=&format=webp&quality=lossless' // خاسر
    )
    .setImage(
      isProfit
        ? 'https://media.discordapp.net/attachments/1268001404287582230/1401966635484450948/homebanner.png?ex=689232ad&is=6890e12d&hm=fb987e245f1b0183a9d82a2e6a49809601a22b4ee5c2d720553621542b07863f&=&format=webp&quality=lossless&width=1872&height=749' // ناجح
        : 'https://media.discordapp.net/attachments/1268001404287582230/1401966635484450948/homebanner.png?ex=689232ad&is=6890e12d&hm=fb987e245f1b0183a9d82a2e6a49809601a22b4ee5c2d720553621542b07863f&=&format=webp&quality=lossless&width=1872&height=749' // خاسر
    )
    .setDescription(
      `المبلغ المستثمر: **${amount} د.ك**\n` +
      `النسبة: **${pct}%**\n` +
      `${isProfit ? 'الربح' : 'الخسارة'}: **${Math.abs(result)} د.ك**\n` +
      `رصيدك الحالي: **${getBalance(guildId, userId)} د.ك**`
    );

  return message.reply({ embeds: [embed] });
}
    
  // ================== بخشيش ==================
  if (/^بخشيش$/i.test(norm)) {
    const last = db.get(`tipCd_${userId}`) || 0;
    const CD_MS = 60 * 60 * 1000; // 1 ساعة
    const elapsed = Date.now() - last;

    if (elapsed < CD_MS) {
      const remain = CD_MS - elapsed;
      const minutesLeft = Math.ceil(remain / 60000); // بالدقائق
      return message.reply(`⏳ يمكنك أخذ بخشيش بعد **${minutesLeft} دقيقة**`);
    }

    const tip = Math.floor(Math.random() * (750 - 250 + 1)) + 250;
    initUser(guildId, userId);
    db.add(`credits_${guildId}_${userId}`, tip);
    db.set(`tipCd_${userId}`, Date.now());
    return message.reply(`💵 حصلت على **${tip} د.ك** بخشيش!`);
  }
});

// ===== استعلام الرصيد كتابياً =====
client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;

  // تطبيع النص العربي
  const raw  = message.content.trim();
  const norm = raw
    .replace(/\u0640/g, '')     // حذف التطويل
    .replace(/[أإآ]/g, 'ا')     // توحيد الألف
    .replace(/\s+/g, ' ')
    .trim();

  // حالات بدون هدف: فلوسي / رصيدي
  if (/^(فلوسي|رصيدي)$/i.test(norm)) {
    const bal = getBalance(message.guild.id, message.author.id);
    return message.reply({
      embeds: [
        new EmbedBuilder()
          .setColor('#FFD700')
          .setTitle('💰 رصيدك')
          .setDescription(`رصيدك الحالي: **${bal} د.ك**`)
          .setThumbnail('https://cdn.discordapp.com/attachments/1267873589265174588/1401700828829712515/18209269.png')
      ]
    });
  }

  // حالات مع هدف: فلوس @منشن | رصيد @منشن | فلوس <id> | رصيد <id>
  const m = norm.match(/^(?:فلوس|رصيد)\s+(.+)$/i);
  if (!m) return; // ليس أمراً يخص الرصيد

  // استخراج الهدف (منشن أو آيدي)
  const mentioned = message.mentions.users.first();
  const targetId  = mentioned ? mentioned.id : m[1].replace(/\D/g, '');
  if (!targetId) {
    return message.reply('❌ منشن أو آيدي غير صالح.');
  }

  // تحقق وجوده بالسيرفر
  const member = await message.guild.members.fetch(targetId).catch(() => null);
  if (!member) return message.reply('❌ العضو غير موجود في السيرفر.');

  const bal = getBalance(message.guild.id, targetId);
  return message.reply({
    embeds: [
      new EmbedBuilder()
        .setColor('#FFD700')
        .setTitle(`💰 رصيد ${member.user.username}`)
        .setDescription(`رصيده الحالي: **${bal} د.ك**`)
        .setThumbnail(member.displayAvatarURL({ extension: 'png', size: 128 }))
    ]
  });
});

// ===== استعلام: أملاك (عقارات + أسهم) + قائمة استعلامات =====
client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;

  // تطبيع عربي
  const raw  = message.content.trim();
  const norm = raw.replace(/\u0640/g, '').replace(/[أإآ]/g,'ا').replace(/\s+/g,' ').trim();

  // ── قائمة الاستعلامات (مساعدة نصية) ─────────────────────────────
  if (/^(استعلامات|اوامر كتابيه|اوامر كتابية)$/i.test(norm)) {
    const embed = new EmbedBuilder()
      .setColor('#0ea5e9')
      .setTitle('🧾الاستعلامات')
      .setThumbnail('https://cdn.discordapp.com/attachments/1267873589265174588/1401714825402388673/9412919.png?ex=68914828&is=688ff6a8&hm=d668e444ef6601f4fbb7ca5dc38de1bbfc69af4515752b8a8a9e02a450c8f529&')
      .setDescription(
        [
          '• **فلوسي** / **رصيدي**',
          '• **فلوس @منشن**  أو  **رصيد @منشن**',
          '• **املاك**  (لعرض أملاكك)',
          '• **املاك @منشن**  (لعرض أملاك شخص)',
          '• **توب (لعرض اغنى الاشخاص)**',
        ].join('\n')
      )
    .setImage('https://cdn.discordapp.com/attachments/1267873589265174588/1401716417702658160/icon-of-all-banking-services-cash-operations-payment-cards-icon-set-and-web-header-banner-illustration-vector.jpg?ex=689149a4&is=688ff824&hm=29e0a16a3b8b9de5b235e615d91f5d878ba085c5e3266b6f19c3ce6d2a2d079c&');
    return message.reply({ embeds: [embed] });
  }

  // ── أملاك: لي أو لعضو محدد ──────────────────────────────────────
  const m = norm.match(/^املاك(?:\s+(.+))?$/i);
  if (!m) return; // مو أمر أملاك

  // الهدف (منشن/آيدي أو نفسي)
  const mentioned = message.mentions.users.first();
  const targetId  = mentioned ? mentioned.id : (m[1]?.replace(/\D/g,'') || message.author.id);

  const member = await message.guild.members.fetch(targetId).catch(() => null);
  if (!member) return message.reply('❌ العضو غير موجود في السيرفر.');

  const guildId = message.guild.id;
  const userId  = targetId;

  // ===== العقارات =====
  let totalHourly = 0;
  const ownedProps = [];
  for (const p of PROPERTIES) {
    const has = db.get(propertyKey(guildId, userId, p.id));
    if (has) {
      ownedProps.push(`• **${p.name}** — ربح/ساعة: **${p.hourly}** د.ك`);
      totalHourly += p.hourly;
    }
  }

  // أرباح متراكمة (إن وُجد آخر تحصيل)
  let pendingTxt = '';
  if (totalHourly > 0) {
    const last = db.get(propertyClaimKey(guildId, userId)) || Date.now();
    const hours = Math.floor((Date.now() - last) / (60*60*1000));
    if (hours > 0) {
      const pending = totalHourly * hours;
      pendingTxt = `\n> أرباح متراكمة قابلة للتحصيل: **${pending} د.ك** عن **${hours}** ساعة.`;
    }
  }
  const propsSection = ownedProps.length
    ? ownedProps.join('\n') + `\n**الإجمالي/ساعة:** ${totalHourly} د.ك${pendingTxt}`
    : 'لا يملك عقارات.';

  // ===== الأسهم =====
  const holds = db.get(holdingKey(guildId, userId)) || {};
  const stocks = db.get('stocks_market') || {};
  let lines = [];
  let totalValue = 0, totalCost = 0;

  for (const c of COMPANIES) {
    const h = holds[c.id];
    if (!h || !h.shares) continue;
    const price = stocks[c.id]?.price ?? 0;
    const value = price * h.shares;
    const cost  = h.avg * h.shares;
    const pnl   = value - cost;
    totalValue += value;
    totalCost  += cost;
    lines.push(`• **${c.name}** — ${h.shares} سهم | سعر: ${price} | ${pnl>=0?'ربح':'خسارة'}: **${Math.abs(pnl).toFixed(2)}**`);
  }

  const totalPnl = totalValue - totalCost;
  const stocksSection = lines.length
    ? lines.join('\n') + `\n**قيمة المحفظة:** ${totalValue.toFixed(2)} د.ك — **${totalPnl>=0?'ربح':'خسارة'} إجمالي:** ${Math.abs(totalPnl).toFixed(2)} د.ك`
    : 'لا يملك أسهماً.';

  // ===== الإخراج =====
  const embed = new EmbedBuilder()
    .setColor('#6366f1')
    .setThumbnail('https://cdn.discordapp.com/attachments/1267873589265174588/1401716908973097050/160-1607808_stock-investing-insights-and-information-stocks-png-transparent.png?ex=68914a19&is=688ff899&hm=18d21d44b4921464cf707488fb0ddcda84c10110699bd48baf757f38df04b332&')
    .setAuthor({ name: `أملاك ${member.user.username}`, iconURL: member.displayAvatarURL({ extension:'png', size:128 }) })
    .addFields(
      { name: '🏢 العقارات', value: propsSection },
      { name: '📊 الأسهم',   value: stocksSection },
    );

  return message.reply({ embeds: [embed] });
});



// ======================================================قسم السوق===========================================================

// ====== سوق: بيانات مبدئية ======

// عقارات (تقدر تغيّرها لاحقاً)
const PROPERTIES = [
  { id: 'prop1', name: 'شقة الديرة',   price: 5000,  hourly: 120 },  // ربح بالساعة
  { id: 'prop2', name: 'استوديو السالمية', price: 8500,  hourly: 230 },
  { id: 'prop3', name: 'شاليه الخيران',  price: 15000, hourly: 420 },
];

// شركات الأسهم (8 شركات)
const COMPANIES = [
  { id: 'C1', name: 'Falcon Tech'  },
  { id: 'C2', name: 'Kuwait Motors'},
  { id: 'C3', name: 'Gulf Media'   },
  { id: 'C4', name: 'Desert Foods' },
  { id: 'C5', name: 'Pearl Bank'   },
  { id: 'C6', name: 'Oasis Energy' },
  { id: 'C7', name: 'Marina Lines' },
  { id: 'C8', name: 'Safat Pharma' },
];

// إعداد أسعار مبدئية للأسهم إن ما كانت محفوظة
function ensureStocksInit() {
  let stocks = db.get('stocks_market');
  if (!stocks) {
    stocks = {};
    for (const c of COMPANIES) {
      // سعر مبدئي معقول
      stocks[c.id] = { price: Math.floor(100 + Math.random()*150), last: Date.now() };
    }
    db.set('stocks_market', stocks);
  }
}
ensureStocksInit();

// محدد حركة الأسعار: كل 10 دقائق ±0.5% إلى ±2% (مع حدود عامة)
const STOCK_TICK_MS = 10 * 60 * 1000;
const PRICE_MIN = 20;
const PRICE_MAX = 5000;

// تحديث دوري لأسعار الأسهم (ما يخلّي الناس مليونيرية بسرعة)
setInterval(() => {
  const stocks = db.get('stocks_market') || {};
  for (const id of Object.keys(stocks)) {
    const cur = stocks[id].price;
    const pct = (Math.random() * 1.5 + 0.5) * (Math.random() < 0.5 ? -1 : 1); // ±0.5..±2.0 تقريباً
    let next = Math.max(PRICE_MIN, Math.min(PRICE_MAX, Math.round(cur * (1 + pct/100))));
    stocks[id] = { price: next, last: Date.now() };
  }
  db.set('stocks_market', stocks);
}, STOCK_TICK_MS);

// مساعدات
function getBalance(guildId, userId) {
  initUser(guildId, userId);
  return db.get(`credits_${guildId}_${userId}`);
}
function addBalance(guildId, userId, amt) {
  db.add(`credits_${guildId}_${userId}`, amt);
}
function subBalance(guildId, userId, amt) {
  db.subtract(`credits_${guildId}_${userId}`, amt);
}

// واجهة قسم السوق
async function showMarketSection(interaction) {
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('mk_invest').setLabel('استثمار').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('mk_props').setLabel('عقارات').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('mk_stocks').setLabel('أسهم').setStyle(ButtonStyle.Secondary),
  );

  const embed = new EmbedBuilder()
    .setColor('#0ea5e9')
    .setTitle('📈 قسم السوق')
    .setDescription('اختر استثمار/عقارات/أسهم.');

  await interaction.reply({ embeds:[embed], components:[row], ephemeral:true });
}

// ================================================    الاستثمار    =============================================================

// زر الاستثمار يفتح مودال
async function openInvestModal(interaction) {
  const modal = new ModalBuilder()
    .setCustomId('modal_invest')
    .setTitle('💼 استثمار');

  const amt = new TextInputBuilder()
    .setCustomId('invest_amount')
    .setLabel('المبلغ (د.ك)')
    .setStyle(TextInputStyle.Short)
    .setPlaceholder('مثال: 2500');

  modal.addComponents(new ActionRowBuilder().addComponents(amt));
  await interaction.showModal(modal);
}

// معالجة المودال
async function handleInvestSubmit(interaction) {
  const amtStr = interaction.fields.getTextInputValue('invest_amount').replace(/\s+/g,'');
  const amount = parseInt(amtStr,10);
  if (!amount || amount <= 0) {
    return interaction.reply({ content:'❌ مبلغ غير صالح.', ephemeral:true });
  }

  const bal = getBalance(interaction.guild.id, interaction.user.id);
  if (bal < amount) {
    return interaction.reply({ content:'❌ رصيدك غير كافٍ.', ephemeral:true });
  }

  // خصم المبلغ أولاً
  subBalance(interaction.guild.id, interaction.user.id, amount);

  // اختيار ربح/خسارة
  const isProfit = Math.random() < 0.5; // 50/50 (تقدر تغيّرها)
  let pct;
  if (isProfit) {
    pct = Math.floor(2 + Math.random()*54);         // 2%..55%
  } else {
    pct = Math.floor(2 + Math.random()*73);         // 2%..75%
  }
  const delta = Math.round(amount * (pct/100));
  const result = isProfit ? delta : -delta;

  // إعادة المبلغ الأساسي + الربح/الخسارة (أو فقط الربح/الخسارة – حسب سياستك)
  addBalance(interaction.guild.id, interaction.user.id, amount + result);

  const color = isProfit ? 0x22c55e : 0xef4444;
  const txt   = isProfit ? 'ربحت' : 'خسرت';
  const embed = new EmbedBuilder()
    .setColor(color)
    .setTitle('💼 نتيجة الاستثمار')
    .setDescription(`${txt} **${Math.abs(result)} د.ك** (${pct}%)\nرصيدك الحالي: **${getBalance(interaction.guild.id, interaction.user.id)} د.ك**`);

  return interaction.reply({ embeds:[embed], ephemeral:true });
}

function propertyKey(guildId, userId, pid) {
  return `prop_${guildId}_${userId}_${pid}`;           // امتلاك
}
function propertyClaimKey(guildId, userId) {
  return `prop_claim_${guildId}_${userId}`;            // آخر تحصيل
}

async function showProperties(interaction) {
  // بناء قائمة
  const lines = PROPERTIES.map(p => `• **${p.name}** — السعر: **${p.price}** د.ك — الربح/ساعة: **${p.hourly}** د.ك`).join('\n');
  const embed = new EmbedBuilder()
    .setColor('#10b981')
    .setTitle('🏢 العقارات')
    .setDescription(lines + '\n\nيمكنك شراء كل عقار مرة واحدة فقط.');

  // صف أزرار شراء + زر تحصيل الأرباح
  const row1 = new ActionRowBuilder().addComponents(
    ...PROPERTIES.map(p =>
      new ButtonBuilder().setCustomId(`buyprop_${p.id}`).setLabel(`شراء: ${p.name}`).setStyle(ButtonStyle.Primary)
    )
  );
  const row2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('prop_collect').setLabel('تحصيل الأرباح').setStyle(ButtonStyle.Success)
  );

  await interaction.reply({ embeds:[embed], components:[row1, row2], ephemeral:true });
}

async function handleBuyProperty(interaction, pid) {
  const prop = PROPERTIES.find(p => p.id === pid);
  if (!prop) return interaction.reply({ content:'❌ عقار غير معروف.', ephemeral:true });

  const owned = db.get(propertyKey(interaction.guild.id, interaction.user.id, pid));
  if (owned) return interaction.reply({ content:'❌ تملك هذا العقار بالفعل.', ephemeral:true });

  const bal = getBalance(interaction.guild.id, interaction.user.id);
  if (bal < prop.price) return interaction.reply({ content:'❌ رصيدك لا يكفي.', ephemeral:true });

  subBalance(interaction.guild.id, interaction.user.id, prop.price);
  db.set(propertyKey(interaction.guild.id, interaction.user.id, pid), 1);
  // أول مرة نحدد آخر تحصيل الآن
  if (!db.has(propertyClaimKey(interaction.guild.id, interaction.user.id))) {
    db.set(propertyClaimKey(interaction.guild.id, interaction.user.id), Date.now());
  }

  return interaction.reply({ content:`✅ اشتريت **${prop.name}**.`, ephemeral:true });
}

async function handleCollectProps(interaction) {
  let last = db.get(propertyClaimKey(interaction.guild.id, interaction.user.id)) || Date.now();
  const now = Date.now();
  const hours = Math.floor((now - last) / (60*60*1000));
  if (hours <= 0) {
    return interaction.reply({ content:'⏳ لا توجد أرباح متراكمة بعد.', ephemeral:true });
  }

  // احسب الربح الإجمالي حسب العقارات المملوكة
  let totalHourly = 0;
  for (const p of PROPERTIES) {
    if (db.get(propertyKey(interaction.guild.id, interaction.user.id, p.id))) {
      totalHourly += p.hourly;
    }
  }
  if (totalHourly === 0) {
    return interaction.reply({ content:'❌ لا تملك أي عقار.', ephemeral:true });
  }

  const gain = totalHourly * hours;
  addBalance(interaction.guild.id, interaction.user.id, gain);
  db.set(propertyClaimKey(interaction.guild.id, interaction.user.id), last + hours*60*60*1000);

  return interaction.reply({ content:`💰 تم تحصيل **${gain} د.ك** عن ${hours} ساعة.`, ephemeral:true });
}

function holdingKey(guildId, userId) {
  return `stocks_hold_${guildId}_${userId}`; // تخزين: { C1:{shares, avg}, ... }
}

async function openStocks(interaction) {
  ensureStocksInit();
  const options = COMPANIES.map(c => ({ label: c.name, value: c.id }));
  const menu = new StringSelectMenuBuilder()
    .setCustomId('stock_select')
    .setPlaceholder('اختر الشركة')
    .addOptions(options);
  const row = new ActionRowBuilder().addComponents(menu);

  const embed = new EmbedBuilder()
    .setColor('#6366f1')
    .setTitle('📊 سوق الأسهم')
    .setDescription('اختر شركة من القائمة لمراجعة السعر والشراء/البيع.');

  await interaction.reply({ embeds:[embed], components:[row], ephemeral:true });
}

async function showCompanyCard(interaction, cid) {
  const c = COMPANIES.find(x => x.id === cid);
  if (!c) return interaction.reply({ content:'❌ شركة غير معروفة.', ephemeral:true });

  const stocks = db.get('stocks_market') || {};
  const price  = stocks[cid]?.price ?? 0;

  const holds = db.get(holdingKey(interaction.guild.id, interaction.user.id)) || {};
  const my    = holds[cid] || { shares:0, avg:0 };
  const cost  = my.avg * my.shares;
  const value = price * my.shares;
  const pnl   = value - cost;

  const embed = new EmbedBuilder()
    .setColor('#6366f1')
    .setTitle(`📈 ${c.name}`)
    .setDescription(
      `السعر الحالي للسهم: **${price}** د.ك\n` +
      `ممتلكاتك: **${my.shares}** سهم${my.shares?` (متوسطك: ${my.avg.toFixed(2)})`:''}\n` +
      `${my.shares?`النتيجة الحالية: **${pnl>=0?'ربح':'خسارة'} ${Math.abs(pnl).toFixed(2)} د.ك**`:''}`
    );

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`stock_buy_${cid}`).setLabel('شراء').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId(`stock_sell_${cid}`).setLabel('بيع').setStyle(ButtonStyle.Danger),
  );

  if (interaction.isStringSelectMenu()) {
    await interaction.reply({ embeds:[embed], components:[row], ephemeral:true });
  } else {
    await interaction.editReply({ embeds:[embed], components:[row] });
  }
}

async function openStockAmountModal(interaction, action, cid) {
  const modal = new ModalBuilder()
    .setCustomId(`modal_stock_${action}_${cid}`)
    .setTitle(`${action === 'buy' ? 'شراء' : 'بيع'} أسهم (${cid})`);

  const qty = new TextInputBuilder()
    .setCustomId('qty')
    .setLabel('الكمية')
    .setStyle(TextInputStyle.Short)
    .setPlaceholder('مثال: 10');

  modal.addComponents(new ActionRowBuilder().addComponents(qty));
  await interaction.showModal(modal);
}

async function handleStockModal(interaction, action, cid) {
  ensureStocksInit();
  const qty = parseInt(interaction.fields.getTextInputValue('qty'),10);
  if (!qty || qty <= 0) return interaction.reply({ content:'❌ كمية غير صالحة.', ephemeral:true });

  const stocks = db.get('stocks_market');
  const price  = stocks[cid]?.price ?? 0;

  const key = holdingKey(interaction.guild.id, interaction.user.id);
  const holds = db.get(key) || {};
  const my    = holds[cid] || { shares:0, avg:0 };

  if (action === 'buy') {
    const cost = price * qty;
    const bal  = getBalance(interaction.guild.id, interaction.user.id);
    if (bal < cost) return interaction.reply({ content:'❌ رصيد غير كافٍ.', ephemeral:true });

    // متوسط تكلفة جديد
    const newShares = my.shares + qty;
    const newAvg = newShares === 0 ? 0 : ((my.avg * my.shares) + cost) / newShares;

    subBalance(interaction.guild.id, interaction.user.id, cost);
    holds[cid] = { shares:newShares, avg:newAvg };
    db.set(key, holds);

    return interaction.reply({ content:`✅ تم شراء **${qty}** سهم من **${cid}** بسعر **${price}**.`, ephemeral:true });

  } else {
    if (qty > my.shares) return interaction.reply({ content:'❌ لا تملك هذه الكمية.', ephemeral:true });

    const proceeds = price * qty;
    const newShares = my.shares - qty;
    const newAvg = newShares === 0 ? 0 : my.avg; // نبقي المتوسط لما يتبقى أسهم

    addBalance(interaction.guild.id, interaction.user.id, proceeds);
    holds[cid] = { shares:newShares, avg:newAvg };
    db.set(key, holds);

    return interaction.reply({ content:`✅ تم بيع **${qty}** سهم من **${cid}** بسعر **${price}**.`, ephemeral:true });
  }
}

client.on('interactionCreate', async (interaction) => {
  try {
    // أزرار قسم السوق
    if (interaction.isButton()) {
      const id = interaction.customId;

      if (id === 'mk_invest') return openInvestModal(interaction);
      if (id === 'mk_props')  return showProperties(interaction);
      if (id === 'mk_stocks') return openStocks(interaction);

      // شراء عقار
      if (id.startsWith('buyprop_')) {
        const pid = id.split('_')[1];
        return handleBuyProperty(interaction, pid);
      }

      // تحصيل أرباح العقارات
      if (id === 'prop_collect') {
        return handleCollectProps(interaction);
      }

      // أسهم: شراء/بيع
      if (id.startsWith('stock_buy_')) {
        const cid = id.split('_')[2];
        return openStockAmountModal(interaction, 'buy', cid);
      }
      if (id.startsWith('stock_sell_')) {
        const cid = id.split('_')[2];
        return openStockAmountModal(interaction, 'sell', cid);
      }
    }

    // سيلكت الشركات
    if (interaction.isStringSelectMenu() && interaction.customId === 'stock_select') {
      const cid = interaction.values[0];
      return showCompanyCard(interaction, cid);
    }

    // مودالات
    if (interaction.isModalSubmit()) {
      if (interaction.customId === 'modal_invest') {
        return handleInvestSubmit(interaction);
      }
      if (interaction.customId.startsWith('modal_stock_')) {
        const [, , action, cid] = interaction.customId.split('_'); // modal_stock_buy_C1
        return handleStockModal(interaction, action, cid);
      }
    }
  } catch (e) {
    console.error(e);
    if (!interaction.replied) {
      await interaction.reply({ content:'حدث خطأ غير متوقع.', ephemeral:true });
    }
  }
});
// =====================================================     اوامر ادارية       ===================================================

// ===== أوامر الأونر: إضافة/خصم رصيد (كتابة) =====
// أمثلة الاستخدام:
// اضف @user 1000
// اضف 777125629308698636 1000
// خصم @user 500
// خصم 777125629308698636 500

client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;

  // السماح للأونر فقط
  if (message.author.id !== ownerID) return;

  const content = message.content.trim();

  // مطابقات بسيطة: "اضف <mention|id> <amount>" و "خصم <mention|id> <amount>"
  const addMatch = content.match(/^اضف\s+(.+?)\s+(\d+)$/i);
  const subMatch = content.match(/^خصم\s+(.+?)\s+(\d+)$/i);
  if (!addMatch && !subMatch) return;

  const targetRaw = (addMatch ? addMatch[1] : subMatch[1]).replace(/\s+/g, '');
  const amount = parseInt(addMatch ? addMatch[2] : subMatch[2], 10);

  // تحقق من المبلغ
  if (!Number.isFinite(amount) || amount <= 0) {
    return message.reply('❌ المبلغ غير صالح.');
  }

  // جلب الآيدي من المنشن أو من النص
  const mentioned = message.mentions.users.first();
  const targetId = mentioned ? mentioned.id : targetRaw.replace(/\D/g, '');
  if (!targetId) {
    return message.reply('❌ منشن أو آيدي غير صالح.');
  }

  // تأكيد وجود العضو في السيرفر
  const member = await message.guild.members.fetch(targetId).catch(() => null);
  if (!member) {
    return message.reply('❌ العضو غير موجود في السيرفر.');
  }

  // تجهيز حساب الرصيد
  initUser(message.guild.id, targetId);

  if (addMatch) {
    // إضافة
    addBalance(message.guild.id, targetId, amount);
    const newBal = getBalance(message.guild.id, targetId);
    return message.reply(`✅ تم إضافة **${amount} د.ك** إلى <@${targetId}>. الرصيد الحالي: **${newBal} د.ك**`);
  } else {
    // خصم
    const bal = getBalance(message.guild.id, targetId);
    if (bal < amount) {
      return message.reply(`❌ رصيد <@${targetId}> غير كافٍ. رصيده الحالي **${bal} د.ك**.`);
      // إن أردت إجباره إلى الصفر رغم عدم الكفاية، استبدل بالسطرين التاليين:
      // subBalance(message.guild.id, targetId, bal);
      // return message.reply(`⚠️ تم خصم كل الرصيد (**${bal} د.ك**) من <@${targetId}>.`);
    }

    subBalance(message.guild.id, targetId, amount);
    const newBal = getBalance(message.guild.id, targetId);
    return message.reply(`✅ تم خصم **${amount} د.ك** من <@${targetId}>. الرصيد الحالي: **${newBal} د.ك**`);
  }
});

// ===========================================================  فسم المتجر  =========================================================
// ===== المتجر: رتب قابلة للشراء =====
// ===== المتجر: رتب قابلة للشراء =====
const SHOP_ROLES = [
  { id: '234567890123456789', name: 'Elite',   price: 6000 },
  { id: '345678901234567890', name: 'Diamond', price: 12000 },
  { id: '345678905234567890', name: 'Lucifer', price: 19000 },
];

// تقسيم مصفوفة إلى أجزاء (لاستخدامها لتجميع الأزرار كل 5 في صف)
function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

// عرض المتجر
async function showShopSection(interaction) {
  const list = SHOP_ROLES
    .map(r => `• **${r.name}** — السعر: **${r.price} د.ك**`)
    .join('\n');

  const embed = new EmbedBuilder()
    .setColor('#f59e0b')
    .setTitle('🏪 المتجر (الرتب)')
    .setDescription(list + '\n\nاضغط لشراء الرتبة.');

  // بناء الأزرار وتقسيمها إلى صفوف (حد أقصى 5 زراير لكل صف)
  const rows = chunk(
    SHOP_ROLES.map(r =>
      new ButtonBuilder()
        .setCustomId(`buyrole_${r.id}`)
        .setLabel(`شراء: ${r.name}`)
        .setStyle(ButtonStyle.Primary)
    ),
    5
  ).map(btns => new ActionRowBuilder().addComponents(...btns));

  const payload = { embeds: [embed], components: rows, flags: MessageFlags.Ephemeral };

  if (interaction.replied || interaction.deferred) {
    try { await interaction.editReply(payload); }
    catch { await interaction.followUp(payload); }
  } else {
    await interaction.reply(payload);
  }
}

// شراء رتبة
async function handleBuyRole(interaction, roleId) {
  const g = interaction.guild;
  const member = await g.members.fetch(interaction.user.id);

  const item = SHOP_ROLES.find(r => r.id === roleId);
  if (!item) return interaction.reply({ content: '❌ رتبة غير معروفة.', flags: MessageFlags.Ephemeral });

  const role = g.roles.cache.get(roleId);
  if (!role) return interaction.reply({ content: '❌ لم أجد هذه الرتبة داخل السيرفر.', flags: MessageFlags.Ephemeral });

  if (member.roles.cache.has(roleId)) {
    return interaction.reply({ content: 'ℹ️ لديك هذه الرتبة بالفعل.', flags: MessageFlags.Ephemeral });
  }

  const botMember = await g.members.fetchMe();
  if (!g.members.me.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
    return interaction.reply({ content: '❌ أحتاج صلاحية **Manage Roles**.', flags: MessageFlags.Ephemeral });
  }
  if (role.position >= botMember.roles.highest.position) {
    return interaction.reply({ content: '❌ رتبة البوت يجب أن تكون أعلى من الرتبة المطلوبة.', flags: MessageFlags.Ephemeral });
  }

  const bal = getBalance(g.id, member.id); // موجودة عندك مسبقًا
  if (bal < item.price) {
    return interaction.reply({ content: `❌ رصيدك لا يكفي. تحتاج **${item.price} د.ك** (رصيدك: ${bal}).`, flags: MessageFlags.Ephemeral });
  }

  try {
    subBalance(g.id, member.id, item.price); // موجودة عندك مسبقًا
    await member.roles.add(roleId);

    return interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor('#22c55e')
          .setTitle('✅ تمت عملية الشراء')
          .setDescription(`تم شراء رتبة **${item.name}**.\nتم خصم **${item.price} د.ك** من رصيدك.`)
      ],
      flags: MessageFlags.Ephemeral
    });
  } catch (err) {
    console.error(err);
    addBalance(g.id, member.id, item.price); // استرجاع عند الفشل — موجودة عندك مسبقًا
    return interaction.reply({ content: '⚠️ فشلت عملية إعطاء الرتبة. تم استرجاع المبلغ.', flags: MessageFlags.Ephemeral });
  }
}

// ربط الأزرار
client.on('interactionCreate', async (interaction) => {
  if (!interaction.isButton()) return;
  const id = interaction.customId;

  try {
    if (id === 'section_shop') { await showShopSection(interaction); return; }
    if (id.startsWith('buyrole_')) {
      const roleId = id.split('_')[1];
      await handleBuyRole(interaction, roleId);
      return;
    }
  } catch (e) {
    console.error(e);
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({ content: 'حدث خطأ غير متوقع.', flags: MessageFlags.Ephemeral });
    }
  }
});
// ====================================================   المتصدرين   ===============================================================

// =============== المتصدرون (أغنى 10) ===============

// يرجّع [{ userId, value }] مرتّبة تنازلياً
function getTopRich(guildId, limit = 10) {
  const rows = (db.all?.() || db.fetchAll?.() || [])
    .map(e => ({ id: (e.ID ?? e.id), val: (e.data ?? e.value) }))
    .filter(e => typeof e.id === 'string' && e.id.startsWith(`credits_${guildId}_`))
    .map(e => {
      const parts = e.id.split('_'); // credits_guild_user
      const userId = parts.slice(2).join('_');
      return { userId, value: Number(e.val) || 0 };
    });

  rows.sort((a, b) => b.value - a.value);
  return rows.slice(0, limit);
}

// اسم العرض لعضو
async function displayName(guild, userId) {
  try {
    const m = await guild.members.fetch(userId);
    return m.user.username;
  } catch {
    return `Unknown (${userId})`;
  }
}

// يبني الإمبد ويُجهّز المرفقات نفسها للزر والكتابة
async function makeTopCard(guild) {
  const top = getTopRich(guild.id, 10);
  const embed = new EmbedBuilder().setColor('#10b981');

  if (!top.length) {
    embed.setTitle('🏆 المتصدرون').setDescription('لا توجد بيانات أرصدة بعد.');
    return { embed, files: [] };
  }

  const lines = [];
  for (let i = 0; i < top.length; i++) {
    const row = top[i];
    const name = await displayName(guild, row.userId);
    lines.push(`**${i + 1}.** ${name} — **${row.value} د.ك**`);
  }

  embed
    .setTitle('💰 أغنى 10 في السيرفر')
    .setThumbnail('attachment://money.png')
    .setImage('attachment://rich.png')
    .setDescription(lines.join('\n'));

  const files = [
    { attachment: 'money.png', name: 'money.png' },
    { attachment: 'rich.png',  name: 'rich.png'  },
  ];

  return { embed, files };
}

// زر: section_leaderboard  (لا تكرر المعالجة في مستمع آخر)
async function showLeaderboardSection(interaction) {
  const { embed, files } = await makeTopCard(interaction.guild);

  if (!interaction.replied && !interaction.deferred) {
    await interaction.reply({ embeds: [embed], files, flags: MessageFlags.Ephemeral });
  } else {
    await interaction.followUp({ embeds: [embed], files, flags: MessageFlags.Ephemeral });
  }
}

// اربطه في مستمع الأزرار الخاص بك (تأكد أنه الوحيد الذي يعالج هذا الزر)
client.on('interactionCreate', async (interaction) => {
  if (!interaction.isButton()) return;
  if (interaction.customId !== 'section_leaderboard') return;

  try {
    await showLeaderboardSection(interaction);
  } catch (e) {
    console.error(e);
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({ content: 'حدث خطأ غير متوقع.', flags: MessageFlags.Ephemeral });
    }
  }
});

// أمر كتابي: "توب" — نفس الإمبد ونفس الصور
client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;

  const norm = message.content.trim().replace(/\u0640/g, '').replace(/[أإآ]/g, 'ا');
  if (!/^توب$/i.test(norm)) return;

  try {
    const { embed, files } = await makeTopCard(message.guild);
    await message.reply({ embeds: [embed], files });
  } catch (e) {
    console.error(e);
    await message.reply('حدث خطأ غير متوقع.');
  }
});


// ===========================
client.login(process.env.DISCORD_TOKEN);
