require("dotenv").config();
const { Telegraf, Markup } = require("telegraf");
const db = require("./db");

const token = process.env.BOT_TOKEN;
const adminId = Number(process.env.ADMIN_ID || 0);
if (!token) throw new Error("BOT_TOKEN is missing. Copy .env.example to .env and configure it.");
if (!adminId) console.warn("ADMIN_ID is not configured: admin commands are disabled.");
const bot = new Telegraf(token);
const sessions = new Map();

const TXT = {
  ar: {
    welcome: "💜 مرحباً بك في UNITED 444\nمتجر المنتجات الرقمية المميزة بأسعار مناسبة وتسليم بعد تأكيد الدفع.\n\nاختر اللغة للمتابعة:",
    joined: "📣 خطوة واحدة قبل المتابعة\nانضم إلى قناتنا ومجموعتنا لتصلك إعلانات الإصدارات الجديدة وإعادة التخزين والدعم.\n\nبعد الانضمام اضغط «تحققت من الاشتراك».",
    notJoined: "⚠️ لم أتمكن من التحقق من اشتراكك بعد. انضم إلى القناة والمجموعة ثم أعد المحاولة.",
    home: "💜 مرحباً بك في UNITED 444\nمنتجات رقمية مميزة بأفضل الأسعار.\n\n💰 رصيدك: {balance} USD\nاختر ما تريد:",
    shop: "🛍️ اختر فئة المنتجات:",
    empty: "لا توجد منتجات متاحة حالياً في هذه الفئة.",
    wallet: "👛 محفظتك\nالرصيد: {balance} USD\n\nيتم تحديث الرصيد بعد تأكيد الإدارة للمعاملات.",
    orders: "📦 طلباتك:",
    noOrders: "ليس لديك طلبات حتى الآن.",
    orderCreated: "✅ تم إنشاء طلبك رقم #{id}\nالمنتج: {name}\nالكمية: {qty}\nالإجمالي: {total} USD\n\nلإتمام الدفع اليدوي عبر الوسيط، تواصل مع الوسيط وأرسل رقم الطلب. لن يتم التسليم إلا بعد تأكيد الدفع.",
    mediatorMissing: "الوسيط غير محدد حالياً. تواصل مع الدعم.",
    paid: "✅ تم تأكيد الدفع للطلب #{id}. سيقوم فريق المتجر بتجهيز التسليم.",
    delivered: "🎉 تم تجهيز طلبك #{id}:\n\n{delivery}",
    referral: "🔗 رابط دعوتك:\n{link}\n\nعدد الأشخاص الذين دعوتهم: {count}",
    support: "💬 للدعم والاستفسارات استخدم مجموعة المتجر أو تواصل مع الوسيط بخصوص طلبك.",
    chooseLang: "اختر اللغة:",
    unavailable: "هذا الخيار غير متاح حالياً.",
    back: "⬅️ رجوع",
    status: "حالة الطلب #{id}: {status}"
  },
  en: {
    welcome: "💜 Welcome to UNITED 444\nPremium digital products at great prices. Delivery follows payment confirmation.\n\nChoose your language:",
    joined: "📣 One step before continuing\nJoin our channel and group for launches, restocks and support. Then tap “I joined”.",
    notJoined: "⚠️ Membership could not be verified. Join both spaces and try again.",
    home: "💜 Welcome to UNITED 444\nPremium digital products at great prices.\n\n💰 Balance: {balance} USD\nChoose an action:",
    shop: "🛍️ Choose a product category:",
    empty: "No products are available in this category yet.",
    wallet: "👛 Wallet\nBalance: {balance} USD",
    orders: "📦 Your orders:",
    noOrders: "You have no orders yet.",
    orderCreated: "✅ Order #{id} created\nProduct: {name}\nQuantity: {qty}\nTotal: {total} USD\n\nFor manual payment through the mediator, contact them and send the order ID. Delivery is held until payment is confirmed.",
    mediatorMissing: "The mediator is not configured yet. Contact support.",
    paid: "✅ Payment confirmed for order #{id}. The store team will prepare delivery.",
    delivered: "🎉 Your order #{id} is ready:\n\n{delivery}",
    referral: "🔗 Your referral link:\n{link}\n\nInvited users: {count}",
    support: "💬 For help, use the store group or contact the mediator about your order.",
    chooseLang: "Choose your language:",
    unavailable: "This option is not available yet.",
    back: "⬅️ Back",
    status: "Order #{id} status: {status}"
  },
  ru: {
    welcome: "💜 Добро пожаловать в UNITED 444\nЦифровые товары по хорошим ценам. Выдача после подтверждения оплаты.\n\nВыберите язык:",
    joined: "📣 Один шаг перед продолжением\nВступите в канал и группу для новостей, пополнений и поддержки. Затем нажмите «Я подписался».",
    notJoined: "⚠️ Не удалось подтвердить подписку. Вступите в оба сообщества и попробуйте снова.",
    home: "💜 Добро пожаловать в UNITED 444\nЦифровые товары по хорошим ценам.\n\n💰 Баланс: {balance} USD\nВыберите действие:",
    shop: "🛍️ Выберите категорию:",
    empty: "В этой категории пока нет товаров.",
    wallet: "👛 Кошелёк\nБаланс: {balance} USD",
    orders: "📦 Ваши заказы:",
    noOrders: "У вас пока нет заказов.",
    orderCreated: "✅ Заказ #{id} создан\nТовар: {name}\nКоличество: {qty}\nИтого: {total} USD\n\nДля ручной оплаты через посредника свяжитесь с ним и отправьте номер заказа. Выдача только после подтверждения оплаты.",
    mediatorMissing: "Посредник пока не настроен. Свяжитесь с поддержкой.",
    paid: "✅ Оплата заказа #{id} подтверждена. Магазин подготовит выдачу.",
    delivered: "🎉 Ваш заказ #{id} готов:\n\n{delivery}",
    referral: "🔗 Ваша ссылка:\n{link}\n\nПриглашено пользователей: {count}",
    support: "💬 Для помощи используйте группу магазина или свяжитесь с посредником по заказу.",
    chooseLang: "Выберите язык:",
    unavailable: "Эта функция пока недоступна.",
    back: "⬅️ Назад",
    status: "Статус заказа #{id}: {status}"
  }
};

function lang(ctx) {
  return db.prepare("SELECT language FROM users WHERE id=?").get(ctx.from.id)?.language || "ar";
}
function t(ctx, key, vars={}) {
  let s = TXT[lang(ctx)]?.[key] || TXT.ar[key] || key;
  for (const [k,v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}
function upsertUser(ctx, ref) {
  const id = ctx.from.id;
  const existing = db.prepare("SELECT id FROM users WHERE id=?").get(id);
  let referredBy = null;
  if (!existing && ref && /^\d+$/.test(ref) && Number(ref) !== id) referredBy = Number(ref);
  db.prepare(`INSERT INTO users(id,username,first_name,referred_by) VALUES(?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET username=excluded.username, first_name=excluded.first_name`)
    .run(id, ctx.from.username || null, ctx.from.first_name || "", referredBy);
}
function isAdmin(ctx) { return adminId && ctx.from?.id === adminId; }
function homeKeyboard(ctx) {
  const L = lang(ctx);
  const rows = L === "en" ? [
    ["🛍️ Shop", "👛 Wallet"], ["📦 My orders", "🔎 Verify"], ["👥 Referral", "💬 Support"], ["🌐 Language", "📱 Mini App (soon)"]
  ] : L === "ru" ? [
    ["🛍️ Магазин", "👛 Кошелёк"], ["📦 Заказы", "🔎 Проверка"], ["👥 Приглашения", "💬 Поддержка"], ["🌐 Язык", "📱 Mini App (скоро)"]
  ] : [
    ["🛍️ التسوق", "👛 المحفظة"], ["📦 طلباتي", "🔎 التحقق"], ["👥 برنامج الإحالة", "💬 الدعم"], ["🌐 اللغة", "📱 التطبيق المصغر (قريباً)"]
  ];
  return Markup.keyboard(rows).resize();
}
async function membershipOK(ctx) {
  for (const id of [process.env.CHANNEL_ID, process.env.GROUP_ID].filter(Boolean)) {
    try {
      const m = await ctx.telegram.getChatMember(id, ctx.from.id);
      if (!["creator","administrator","member"].includes(m.status)) return false;
    } catch { return false; }
  }
  return Boolean(process.env.CHANNEL_ID && process.env.GROUP_ID);
}
async function gate(ctx) {
  if (await membershipOK(ctx)) return true;
  const buttons = [];
  if (process.env.CHANNEL_URL) buttons.push([Markup.button.url("اشترك في القناة 🌐", process.env.CHANNEL_URL)]);
  if (process.env.GROUP_URL) buttons.push([Markup.button.url("انضم إلى المجموعة 💬", process.env.GROUP_URL)]);
  buttons.push([Markup.button.callback("لقد اشتركت ✔️", "check_membership")]);
  await ctx.reply(t(ctx,"joined"), Markup.inlineKeyboard(buttons));
  return false;
}
function langKeyboard() {
  return Markup.inlineKeyboard([[Markup.button.callback("العربية 🇩🇿","lang_ar"),Markup.button.callback("English 🇬🇧","lang_en"),Markup.button.callback("Русский 🇷🇺","lang_ru")]]);
}
async function showHome(ctx) {
  const u = db.prepare("SELECT balance FROM users WHERE id=?").get(ctx.from.id);
  await ctx.reply(t(ctx,"home",{balance:Number(u?.balance||0).toFixed(2)}),homeKeyboard(ctx));
}
async function showShop(ctx) {
  const cats = db.prepare("SELECT c.id,c.name_ar,COUNT(p.id) n FROM categories c JOIN products p ON p.category_id=c.id WHERE p.active=1 GROUP BY c.id ORDER BY c.id").all();
  if (!cats.length) return ctx.reply(t(ctx,"empty"));
  await ctx.reply(t(ctx,"shop"),Markup.inlineKeyboard(cats.map(c=>[Markup.button.callback(`🟢 ${c.name_ar} (${c.n})`,`cat_${c.id}`)])));
}
bot.start(async ctx => {
  const payload = ctx.startPayload || "";
  upsertUser(ctx,payload.startsWith("ref_") ? payload.slice(4) : null);
  await ctx.reply(t(ctx,"welcome"),langKeyboard());
});
bot.action(/^lang_(ar|en|ru)$/, async ctx => {
  db.prepare("UPDATE users SET language=? WHERE id=?").run(ctx.match[1],ctx.from.id);
  await ctx.answerCbQuery();
  if (await gate(ctx)) return showHome(ctx);
});
bot.action("check_membership", async ctx => {
  await ctx.answerCbQuery();
  if (await membershipOK(ctx)) return showHome(ctx);
  return ctx.reply(t(ctx,"notJoined"));
});
bot.action(/^cat_(\d+)$/, async ctx => {
  await ctx.answerCbQuery();
  const products = db.prepare("SELECT id,name,description,price FROM products WHERE category_id=? AND active=1 ORDER BY id").all(Number(ctx.match[1]));
  if (!products.length) return ctx.reply(t(ctx,"empty"));
  for (const p of products) {
    await ctx.reply(`💎 ${p.name}\n${p.description}\n\n💰 ${Number(p.price).toFixed(2)} USD`,
      Markup.inlineKeyboard([[Markup.button.callback("🟣 اطلب الآن","buy_"+p.id)]]));
  }
});
bot.action(/^buy_(\d+)$/, async ctx => {
  await ctx.answerCbQuery();
  const p = db.prepare("SELECT * FROM products WHERE id=? AND active=1").get(Number(ctx.match[1]));
  if (!p) return ctx.reply(t(ctx,"empty"));
  const info = db.prepare("INSERT INTO orders(user_id,product_id,quantity,total) VALUES(?,?,1,?)").run(ctx.from.id,p.id,p.price);
  const orderId = Number(info.lastInsertRowid);
  const mediator = process.env.MEDIATOR_USERNAME;
  await ctx.reply(t(ctx,"orderCreated",{id:orderId,name:p.name,qty:1,total:Number(p.price).toFixed(2)}));
  if (mediator) await ctx.reply("🤝 الوسيط: @"+mediator,Markup.inlineKeyboard([[Markup.button.url("التواصل مع الوسيط", "https://t.me/"+mediator)]]));
  else await ctx.reply(t(ctx,"mediatorMissing"));
  if (adminId) ctx.telegram.sendMessage(adminId,`🆕 طلب جديد #${orderId}\nالمستخدم: ${ctx.from.id}\nالمنتج: ${p.name}\nالمبلغ: ${p.price} USD\n\nبعد التحقق من الدفع استخدم /confirm ${orderId}`).catch(()=>{});
});
bot.action(/^order_(\d+)$/, async ctx => {
  await ctx.answerCbQuery();
  const o=db.prepare("SELECT * FROM orders WHERE id=? AND user_id=?").get(Number(ctx.match[1]),ctx.from.id);
  if (!o) return ctx.reply(t(ctx,"noOrders"));
  await ctx.reply(t(ctx,"status",{id:o.id,status:o.status}));
});
bot.hears(/^(🛍️ التسوق|🛍️ Shop|🛍️ Магазин)$/, async ctx => { if(await gate(ctx)) return showShop(ctx); });
bot.hears(/^(👛 المحفظة|👛 Wallet|👛 Кошелёк)$/, async ctx => {
  if(!(await gate(ctx))) return;
  const u=db.prepare("SELECT balance FROM users WHERE id=?").get(ctx.from.id);
  await ctx.reply(t(ctx,"wallet",{balance:Number(u.balance).toFixed(2)}));
  const tx=db.prepare("SELECT amount,kind,note,created_at FROM transactions WHERE user_id=? ORDER BY id DESC LIMIT 8").all(ctx.from.id);
  if(tx.length) await ctx.reply(tx.map(x=>`${x.kind==="credit"?"➕":"➖"} ${x.amount} USD — ${x.note} (${x.created_at})`).join("\n"));
});
bot.hears(/^(📦 طلباتي|📦 My orders|📦 Заказы)$/, async ctx => {
  if(!(await gate(ctx))) return;
  const rows=db.prepare("SELECT o.id,o.total,o.status,p.name FROM orders o JOIN products p ON p.id=o.product_id WHERE o.user_id=? ORDER BY o.id DESC LIMIT 15").all(ctx.from.id);
  if(!rows.length) return ctx.reply(t(ctx,"noOrders"));
  await ctx.reply(t(ctx,"orders"));
  for(const o of rows) await ctx.reply(`#${o.id} · ${o.name}\n${o.total} USD · ${o.status}`,Markup.inlineKeyboard([[Markup.button.callback("🔎 تحقق","order_"+o.id)]]));
});
bot.hears(/^(🔎 التحقق|🔎 Verify|🔎 Проверка)$/, async ctx => {
  if(!(await gate(ctx))) return;
  const rows=db.prepare("SELECT id,status,total FROM orders WHERE user_id=? ORDER BY id DESC LIMIT 10").all(ctx.from.id);
  if(!rows.length) return ctx.reply(t(ctx,"noOrders"));
  await ctx.reply(rows.map(o=>`#${o.id} — ${o.status} — ${o.total} USD`).join("\n"));
});
bot.hears(/^(👥 برنامج الإحالة|👥 Referral|👥 Приглашения)$/, async ctx => {
  if(!(await gate(ctx))) return;
  const username=process.env.BOT_USERNAME;
  if(!username) return ctx.reply("اضبط BOT_USERNAME في إعدادات التشغيل لتفعيل رابط الإحالة.");
  const count=db.prepare("SELECT COUNT(*) n FROM users WHERE referred_by=?").get(ctx.from.id).n;
  await ctx.reply(t(ctx,"referral",{link:`https://t.me/${username}?start=ref_${ctx.from.id}`,count}));
});
bot.hears(/^(💬 الدعم|💬 Support|💬 Поддержка)$/, async ctx => { if(await gate(ctx)) await ctx.reply(t(ctx,"support")); });
bot.hears(/^(🌐 اللغة|🌐 Language|🌐 Язык)$/, async ctx => ctx.reply(t(ctx,"chooseLang"),langKeyboard()));
bot.hears(/^(📱 التطبيق المصغر \(قريباً\)|📱 Mini App \(soon\)|📱 Mini App \(скоро\))$/, async ctx => ctx.reply(t(ctx,"unavailable")));

bot.command("addproduct", async ctx => {
  if(!isAdmin(ctx)) return;
  const raw=ctx.message.text.replace(/^\/addproduct\s*/,"");
  const parts=raw.split("|").map(x=>x.trim());
  if(parts.length<5) return ctx.reply("الاستخدام:\n/addproduct الفئة | اسم المنتج | السعر | الوصف | نص التسليم");
  const [category,name,priceText,description,delivery]=parts;
  const price=Number(priceText);
  if(!category||!name||!Number.isFinite(price)||price<0) return ctx.reply("بيانات غير صحيحة. تحقق من الفئة والاسم والسعر.");
  const cat=db.prepare("INSERT INTO categories(name_ar) VALUES(?) ON CONFLICT(name_ar) DO UPDATE SET name_ar=excluded.name_ar RETURNING id").get(category);
  const result=db.prepare("INSERT INTO products(category_id,name,price,description,delivery_text) VALUES(?,?,?,?,?)").run(cat.id,name,price,description,delivery);
  await ctx.reply(`✅ تمت إضافة المنتج #${result.lastInsertRowid}`);
});
bot.command("products", async ctx => {
  if(!isAdmin(ctx)) return;
  const rows=db.prepare("SELECT p.id,p.name,p.price,p.active,c.name_ar category FROM products p LEFT JOIN categories c ON c.id=p.category_id ORDER BY p.id DESC").all();
  await ctx.reply(rows.length?rows.map(p=>`#${p.id} ${p.name} · ${p.category} · ${p.price} USD · ${p.active?"نشط":"متوقف"}`).join("\n"):"لا توجد منتجات.");
});
bot.command("hideproduct", async ctx => {
  if(!isAdmin(ctx)) return;
  const id=Number(ctx.message.text.split(/\s+/)[1]);
  const r=db.prepare("UPDATE products SET active=0 WHERE id=?").run(id);
  await ctx.reply(r.changes?"تم إخفاء المنتج.":"لم يتم العثور على المنتج.");
});
bot.command("orders", async ctx => {
  if(!isAdmin(ctx)) return;
  const rows=db.prepare("SELECT o.id,o.user_id,o.total,o.status,p.name FROM orders o JOIN products p ON p.id=o.product_id ORDER BY o.id DESC LIMIT 30").all();
  await ctx.reply(rows.length?rows.map(o=>`#${o.id} · ${o.name} · ${o.total} USD · ${o.status} · user ${o.user_id}`).join("\n"):"لا توجد طلبات.");
});
bot.command("confirm", async ctx => {
  if(!isAdmin(ctx)) return;
  const id=Number(ctx.message.text.split(/\s+/)[1]);
  const o=db.prepare("SELECT * FROM orders WHERE id=?").get(id);
  if(!o) return ctx.reply("الطلب غير موجود.");
  if(o.status!=="pending_payment") return ctx.reply("حالة الطلب الحالية: "+o.status);
  db.prepare("UPDATE orders SET status='paid',paid_at=CURRENT_TIMESTAMP WHERE id=?").run(id);
  await ctx.telegram.sendMessage(o.user_id,t({from:{id:o.user_id}},"paid",{id})).catch(()=>{});
  await ctx.reply("✅ تم تأكيد الدفع للطلب #"+id+". استخدم /deliver "+id+" | محتوى التسليم");
});
bot.command("deliver", async ctx => {
  if(!isAdmin(ctx)) return;
  const raw=ctx.message.text.replace(/^\/deliver\s*/,"");
  const [idText,...body]=raw.split("|");
  const id=Number(idText.trim()), delivery=body.join("|").trim();
  if(!id||!delivery) return ctx.reply("الاستخدام: /deliver رقم_الطلب | محتوى التسليم");
  const o=db.prepare("SELECT * FROM orders WHERE id=?").get(id);
  if(!o) return ctx.reply("الطلب غير موجود.");
  if(o.status!=="paid") return ctx.reply("يجب تأكيد الدفع أولاً باستخدام /confirm.");
  db.prepare("UPDATE orders SET status='delivered',delivered_at=CURRENT_TIMESTAMP WHERE id=?").run(id);
  await ctx.telegram.sendMessage(o.user_id,`🎉 تم تسليم طلبك #${id}:\n\n${delivery}`);
  await ctx.reply("📦 تم إرسال التسليم إلى العميل.");
});
bot.command("balance", async ctx => {
  if(!isAdmin(ctx)) return;
  const [idText,amountText,...noteParts]=ctx.message.text.split(/\s+/).slice(1);
  const uid=Number(idText), amount=Number(amountText), note=noteParts.join(" ")||"تعديل من الإدارة";
  if(!uid||!Number.isFinite(amount)||amount===0) return ctx.reply("الاستخدام: /balance user_id المبلغ_الموجب_أو_السالب السبب");
  const u=db.prepare("SELECT id,balance FROM users WHERE id=?").get(uid);
  if(!u) return ctx.reply("المستخدم غير موجود.");
  const update=db.transaction(()=>{
    db.prepare("UPDATE users SET balance=balance+? WHERE id=?").run(amount,uid);
    db.prepare("INSERT INTO transactions(user_id,amount,kind,note) VALUES(?,?,?,?)").run(uid,Math.abs(amount),amount>0?"credit":"debit",note);
  });
  update();
  await ctx.reply(`تم تحديث رصيد المستخدم ${uid} بمقدار ${amount} USD.`);
  await ctx.telegram.sendMessage(uid,`تم تحديث رصيد محفظتك بمقدار ${amount} USD. السبب: ${note}`).catch(()=>{});
});
bot.command("help", async ctx => {
  if(!isAdmin(ctx)) return ctx.reply("للمساعدة: استخدم أزرار المتجر لشراء المنتجات وتتبع الطلبات.");
  await ctx.reply("أوامر الإدارة:\n/addproduct فئة | اسم | سعر | وصف | نص التسليم\n/products\n/hideproduct ID\n/orders\n/confirm ID\n/deliver ID | المحتوى\n/balance USER_ID AMOUNT السبب");
});

bot.catch(err => console.error("Bot error:",err));
bot.launch().then(()=>console.log("UNITED 444 bot is running."));
process.once("SIGINT",()=>bot.stop("SIGINT"));
process.once("SIGTERM",()=>bot.stop("SIGTERM"));
