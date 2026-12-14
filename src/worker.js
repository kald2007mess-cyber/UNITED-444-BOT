const api = (env, method) => "https://api.telegram.org/bot" + env.BOT_TOKEN + "/" + method;
async function tg(env, method, payload) {
  const r = await fetch(api(env, method), { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify(payload || {}) });
  const j = await r.json();
  if (!j.ok) throw new Error(j.description || "Telegram API error");
  return j.result;
}
const schema = [
"CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, username TEXT, first_name TEXT, language TEXT NOT NULL DEFAULT 'ar', balance REAL NOT NULL DEFAULT 0, referred_by INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP)",
"CREATE TABLE IF NOT EXISTS categories (id INTEGER PRIMARY KEY AUTOINCREMENT, name_ar TEXT NOT NULL UNIQUE)",
"CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY AUTOINCREMENT, category_id INTEGER, name TEXT NOT NULL, description TEXT DEFAULT '', price REAL NOT NULL, delivery_text TEXT DEFAULT '', active INTEGER DEFAULT 1, created_at TEXT DEFAULT CURRENT_TIMESTAMP)",
"CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, product_id INTEGER NOT NULL, quantity INTEGER NOT NULL DEFAULT 1, total REAL NOT NULL, status TEXT NOT NULL DEFAULT 'pending_payment', created_at TEXT DEFAULT CURRENT_TIMESTAMP, paid_at TEXT, delivered_at TEXT)",
"CREATE TABLE IF NOT EXISTS transactions (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, amount REAL NOT NULL, kind TEXT NOT NULL, note TEXT DEFAULT '', created_at TEXT DEFAULT CURRENT_TIMESTAMP)",
"CREATE TABLE IF NOT EXISTS chat_messages (chat_id INTEGER PRIMARY KEY, message_id INTEGER NOT NULL)"
];
async function init(db) { for (const sql of schema) await db.prepare(sql).run(); }
const run = (db, sql, ...a) => db.prepare(sql).bind(...a).run();
const first = (db, sql, ...a) => db.prepare(sql).bind(...a).first();
const all = (db, sql, ...a) => db.prepare(sql).bind(...a).all();
const T = {
ar:{shop:"🛍️ التسوق",wallet:"👛 المحفظة",orders:"📦 طلباتي",verify:"🔎 التحقق",ref:"👥 برنامج الإحالة",support:"💬 الدعم",language:"🌐 اللغة",welcome:"💜 مرحباً بك في UNITED 444\nمتجر المنتجات الرقمية. يتم التسليم بعد تأكيد الدفع.\n\nاختر اللغة:",gate:"📣 انضم إلى قناتنا ومجموعتنا ثم اضغط «تحققت من الاشتراك».",home:"💜 مرحباً بك في UNITED 444\nرصيدك: BAL USD\nاختر ما تريد:",empty:"لا توجد منتجات متاحة حالياً.",none:"ليس لديك طلبات حتى الآن.",wallet:"👛 رصيدك الحالي: BAL USD",orders:"📦 طلباتك:",paid:"تم تأكيد الدفع للطلب #",support:"للدعم، تواصل مع إدارة المتجر أو الوسيط.",lang:"اختر اللغة:",mediator:"الوسيط غير محدد حالياً. تواصل مع الدعم."},
en:{shop:"🛍️ Shop",wallet:"👛 Wallet",orders:"📦 My orders",verify:"🔎 Verify",ref:"👥 Referral",support:"💬 Support",language:"🌐 Language",welcome:"💜 Welcome to UNITED 444\nDigital products. Delivery follows payment confirmation.\n\nChoose your language:",gate:"📣 Join our channel and group, then tap “I joined”.",home:"💜 Welcome to UNITED 444\nBalance: BAL USD\nChoose an action:",empty:"No products available yet.",none:"You have no orders yet.",wallet:"👛 Your balance: BAL USD",orders:"📦 Your orders:",paid:"Payment confirmed for order #",support:"Contact store support or the mediator.",lang:"Choose your language:",mediator:"Mediator is not configured. Contact support."},
ru:{shop:"🛍️ Магазин",wallet:"👛 Кошелёк",orders:"📦 Заказы",verify:"🔎 Проверка",ref:"👥 Приглашения",support:"💬 Поддержка",language:"🌐 Язык",welcome:"💜 Добро пожаловать в UNITED 444\nЦифровые товары. Выдача после подтверждения оплаты.\n\nВыберите язык:",gate:"📣 Вступите в канал и группу, затем нажмите «Я вступил».",home:"💜 Добро пожаловать в UNITED 444\nБаланс: BAL USD\nВыберите действие:",empty:"Товаров пока нет.",none:"У вас пока нет заказов.",wallet:"👛 Ваш баланс: BAL USD",orders:"📦 Ваши заказы:",paid:"Оплата заказа #",support:"Обратитесь в поддержку магазина или к посреднику.",lang:"Выберите язык:",mediator:"Посредник не настроен. Свяжитесь с поддержкой."}
};
async function send(env, chat, text, markup) {
 const previous = await first(env.DB,"SELECT message_id FROM chat_messages WHERE chat_id=?",chat).catch(()=>null);
 if(previous?.message_id) await tg(env,"deleteMessage",{chat_id:chat,message_id:previous.message_id}).catch(()=>{});
 const sent = await tg(env,"sendMessage",{chat_id:chat,text:text,reply_markup:markup});
 await run(env.DB,"INSERT INTO chat_messages(chat_id,message_id) VALUES(?,?) ON CONFLICT(chat_id) DO UPDATE SET message_id=excluded.message_id",chat,sent.message_id);
 return sent;
}
async function member(env, chat, uid) {
 if(!chat) return false;
 try { const x=await tg(env,"getChatMember",{chat_id:chat,user_id:uid}); return ["creator","administrator","member"].includes(x.status); } catch { return false; }
}
async function gate(env,uid) { return !!(env.CHANNEL_ID && env.GROUP_ID && await member(env,env.CHANNEL_ID,uid) && await member(env,env.GROUP_ID,uid)); }
function kb(L) { const x=T[L]||T.ar; return {keyboard:[[x.shop,x.wallet],[x.orders,x.verify],[x.ref,x.support],[x.language]],resize_keyboard:true}; }
async function home(env,db,chat,uid) {
 const u=await first(db,"SELECT balance,language FROM users WHERE id=?",uid); const L=u?.language||"ar";
 await send(env,chat,(T[L]||T.ar).home.replace("BAL",Number(u?.balance||0).toFixed(2)),kb(L));
}
async function update(u,env,db) {
 const m=u.message, c=u.callback_query, from=m?.from||c?.from, chat=m?.chat?.id||c?.message?.chat?.id;
 if(!from) return;
 const text=m?.text||"", data=c?.data||"";
 if(c) await tg(env,"answerCallbackQuery",{callback_query_id:c.id}).catch(()=>{});
 const start=text.match(/^\/start(?:\s+ref_(\d+))?/);
 await run(db,"INSERT INTO users(id,username,first_name,referred_by) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET username=excluded.username,first_name=excluded.first_name",from.id,from.username||null,from.first_name||"",start?.[1]&&Number(start[1])!==from.id?Number(start[1]):null);
 let user=await first(db,"SELECT language,balance FROM users WHERE id=?",from.id), L=user?.language||"ar", t=T[L]||T.ar;
 if(start) {
  await send(env,chat,T.ar.welcome,{inline_keyboard:[[{text:"العربية 🇩🇿",callback_data:"lang_ar"},{text:"English 🇬🇧",callback_data:"lang_en"},{text:"Русский 🇷🇺",callback_data:"lang_ru"}]]}); return;
 }
 if(/^lang_(ar|en|ru)$/.test(data)) {
  L=data.slice(5); await run(db,"UPDATE users SET language=? WHERE id=?",L,from.id); t=T[L];
  if(!(await gate(env,from.id))) {
   const rows=[]; if(env.CHANNEL_URL) rows.push([{text:"اشترك في القناة 🌐",url:env.CHANNEL_URL}]);
   if(env.GROUP_URL) rows.push([{text:"انضم إلى المجموعة 💬",url:env.GROUP_URL}]);
   rows.push([{text:"تحققت من الاشتراك ✔️",callback_data:"check"}]); await send(env,chat,t.gate,{inline_keyboard:rows}); return;
  }
  await home(env,db,chat,from.id); return;
 }
 if(data==="check") { if(await gate(env,from.id)) await home(env,db,chat,from.id); else await send(env,chat,t.gate); return; }
 if(data.startsWith("cat_")) {
  const ps=await all(db,"SELECT id,name,description,price FROM products WHERE category_id=? AND active=1 ORDER BY id",Number(data.slice(4)));
  if(!ps.results?.length) return send(env,chat,t.empty);
  for(const p of ps.results) await send(env,chat,"💎 "+p.name+"\n"+(p.description||"")+"\n\n💰 "+Number(p.price).toFixed(2)+" USD",{inline_keyboard:[[{text:"🟣 اطلب الآن",callback_data:"buy_"+p.id}]]});
  return;
 }
 if(data.startsWith("buy_")) {
  const p=await first(db,"SELECT * FROM products WHERE id=? AND active=1",Number(data.slice(4)));
  if(!p) return send(env,chat,t.empty);
  const r=await run(db,"INSERT INTO orders(user_id,product_id,quantity,total) VALUES(?,?,1,?)",from.id,p.id,p.price), id=r.meta.last_row_id;
  await send(env,chat,"✅ تم إنشاء الطلب #"+id+"\nالمنتج: "+p.name+"\nالكمية: 1\nالإجمالي: "+Number(p.price).toFixed(2)+" USD\n\nأرسل رقم الطلب إلى الوسيط لإتمام الدفع. لن يتم التسليم قبل تأكيد الدفع.");
  if(env.MEDIATOR_USERNAME) await send(env,chat,"🤝 الوسيط: @"+env.MEDIATOR_USERNAME,{inline_keyboard:[[{text:"التواصل مع الوسيط",url:"https://t.me/"+env.MEDIATOR_USERNAME}]]});
  else await send(env,chat,t.mediator);
  if(env.ADMIN_ID) await send(env,env.ADMIN_ID,"🆕 طلب جديد #"+id+"\nالمستخدم: "+from.id+"\nالمنتج: "+p.name+"\nالمبلغ: "+p.price+" USD\nبعد التحقق استخدم /confirm "+id).catch(()=>{});
  return;
 }
 if(String(from.id)===String(env.ADMIN_ID)) {
  if(text.startsWith("/confirm ")) {
   const id=Number(text.split(/\s+/)[1]), o=await first(db,"SELECT * FROM orders WHERE id=?",id);
   if(!o) return send(env,chat,"الطلب غير موجود.");
   if(o.status!=="pending_payment") return send(env,chat,"حالة الطلب الحالية: "+o.status);
   await run(db,"UPDATE orders SET status='paid',paid_at=CURRENT_TIMESTAMP WHERE id=?",id);
   const ul=await first(db,"SELECT language FROM users WHERE id=?",o.user_id);
   await send(env,o.user_id,(T[ul?.language||"ar"]||T.ar).paid+id).catch(()=>{});
   return send(env,chat,"✅ تم تأكيد الدفع للطلب #"+id+". استخدم /deliver "+id+" | محتوى التسليم");
  }
  if(text.startsWith("/deliver ")) {
   const parts=text.slice(9).split("|"), id=Number(parts.shift().trim()), body=parts.join("|").trim(), o=await first(db,"SELECT * FROM orders WHERE id=?",id);
   if(!o||!body) return send(env,chat,"استخدم: /deliver رقم_الطلب | محتوى التسليم");
   if(o.status!=="paid") return send(env,chat,"يجب تأكيد الدفع أولاً.");
   await run(db,"UPDATE orders SET status='delivered',delivered_at=CURRENT_TIMESTAMP WHERE id=?",id);
   await send(env,o.user_id,"🎉 تم تسليم طلبك #"+id+":\n\n"+body); return send(env,chat,"📦 تم إرسال التسليم إلى العميل.");
  }
  if(text.startsWith("/addproduct ")) {
   const a=text.slice(12).split("|").map(x=>x.trim()); if(a.length<5) return send(env,chat,"الاستخدام: /addproduct الفئة | الاسم | السعر | الوصف | نص التسليم");
   const price=Number(a[2]); if(!a[0]||!a[1]||!Number.isFinite(price)||price<0) return send(env,chat,"بيانات غير صحيحة.");
   await run(db,"INSERT OR IGNORE INTO categories(name_ar) VALUES(?)",a[0]); const cat=await first(db,"SELECT id FROM categories WHERE name_ar=?",a[0]);
   const r=await run(db,"INSERT INTO products(category_id,name,price,description,delivery_text) VALUES(?,?,?,?,?)",cat.id,a[1],price,a[3],a[4]);
   return send(env,chat,"✅ تمت إضافة المنتج #"+r.meta.last_row_id);
  }
  if(text==="/products") { const r=await db.prepare("SELECT p.id,p.name,p.price,p.active,c.name_ar category FROM products p LEFT JOIN categories c ON c.id=p.category_id ORDER BY p.id DESC").all(); return send(env,chat,r.results?.length?r.results.map(p=>"#"+p.id+" "+p.name+" · "+p.category+" · "+p.price+" USD · "+(p.active?"نشط":"متوقف")).join("\n"):"لا توجد منتجات."); }
  if(text.startsWith("/hideproduct ")) { const r=await run(db,"UPDATE products SET active=0 WHERE id=?",Number(text.split(/\s+/)[1])); return send(env,chat,r.meta.changes?"تم إخفاء المنتج.":"لم يتم العثور على المنتج."); }
  if(text==="/orders") { const r=await db.prepare("SELECT o.id,o.user_id,o.total,o.status,p.name FROM orders o JOIN products p ON p.id=o.product_id ORDER BY o.id DESC LIMIT 30").all(); return send(env,chat,r.results?.length?r.results.map(o=>"#"+o.id+" · "+o.name+" · "+o.total+" USD · "+o.status+" · user "+o.user_id).join("\n"):"لا توجد طلبات."); }
  if(text.startsWith("/balance ")) { const a=text.split(/\s+/),uid=Number(a[1]),amount=Number(a[2]),note=a.slice(3).join(" ")||"تعديل من الإدارة"; if(!uid||!Number.isFinite(amount)||amount===0) return send(env,chat,"الاستخدام: /balance USER_ID AMOUNT السبب"); await run(db,"UPDATE users SET balance=balance+? WHERE id=?",amount,uid); await run(db,"INSERT INTO transactions(user_id,amount,kind,note) VALUES(?,?,?,?)",uid,Math.abs(amount),amount>0?"credit":"debit",note); await send(env,chat,"تم تحديث رصيد المستخدم "+uid); return send(env,uid,"تم تحديث رصيد محفظتك بمقدار "+amount+" USD. السبب: "+note).catch(()=>{}); }
  if(text==="/help") return send(env,chat,"أوامر الإدارة:\n/addproduct فئة | اسم | سعر | وصف | نص التسليم\n/products\n/hideproduct ID\n/orders\n/confirm ID\n/deliver ID | المحتوى\n/balance USER_ID AMOUNT السبب");
 }
 if(!(await gate(env,from.id))) {
  const rows=[]; if(env.CHANNEL_URL) rows.push([{text:"اشترك في القناة 🌐",url:env.CHANNEL_URL}]); if(env.GROUP_URL) rows.push([{text:"انضم إلى المجموعة 💬",url:env.GROUP_URL}]); rows.push([{text:"تحققت من الاشتراك ✔️",callback_data:"check"}]);
  return send(env,chat,t.gate,{inline_keyboard:rows});
 }
 if(text===t.shop) { const r=await db.prepare("SELECT c.id,c.name_ar,COUNT(p.id) n FROM categories c JOIN products p ON p.category_id=c.id WHERE p.active=1 GROUP BY c.id ORDER BY c.id").all(); if(!r.results?.length) return send(env,chat,t.empty); return send(env,chat,"🛍️ اختر فئة المنتجات:",{inline_keyboard:r.results.map(c=>[{text:"🟢 "+c.name_ar+" ("+c.n+")",callback_data:"cat_"+c.id}])}); }
 if(text===t.wallet) { const x=await first(db,"SELECT balance FROM users WHERE id=?",from.id); await send(env,chat,t.wallet.replace("BAL",Number(x?.balance||0).toFixed(2))); const r=await all(db,"SELECT amount,kind,note,created_at FROM transactions WHERE user_id=? ORDER BY id DESC LIMIT 8",from.id); if(r.results?.length) await send(env,chat,r.results.map(x=>(x.kind==="credit"?"➕":"➖")+" "+x.amount+" USD — "+x.note+" ("+x.created_at+")").join("\n")); return; }
 if(text===t.orders||text===t.verify) { const r=await db.prepare("SELECT o.id,o.total,o.status,p.name FROM orders o JOIN products p ON p.id=o.product_id WHERE o.user_id=? ORDER BY o.id DESC LIMIT 15").bind(from.id).all(); return send(env,chat,r.results?.length?r.results.map(o=>"#"+o.id+" · "+o.name+"\n"+o.total+" USD · "+o.status).join("\n"):t.none); }
 if(text===t.ref) { const n=await first(db,"SELECT COUNT(*) n FROM users WHERE referred_by=?",from.id); return send(env,chat,"🔗 رابط دعوتك:\nhttps://t.me/"+env.BOT_USERNAME+"?start=ref_"+from.id+"\n\nعدد المدعوين: "+(n?.n||0)); }
 if(text===t.support) return send(env,chat,t.support);
 if(text===t.language) return send(env,chat,t.lang,{inline_keyboard:[[{text:"العربية 🇩🇿",callback_data:"lang_ar"},{text:"English 🇬🇧",callback_data:"lang_en"},{text:"Русский 🇷🇺",callback_data:"lang_ru"}]]});
}
export default {
 async fetch(request,env) {
  if(request.method==="GET") {
   if(!env.BOT_TOKEN) return new Response("Missing BOT_TOKEN", {status:500});
   try {
    const webhookUrl = new URL(request.url);
    webhookUrl.search = "";
    webhookUrl.hash = "";
    await tg(env,"setWebhook",{url:webhookUrl.toString()});
    return new Response("UNITED 444 webhook connected to Telegram successfully.");
   } catch(e) {
    console.error("Webhook setup failed",e);
    return new Response("Webhook setup failed. Check Worker logs.",{status:500});
   }
  }
  if(request.method!=="POST") return new Response("Method Not Allowed",{status:405});
  if(!env.BOT_TOKEN||!env.DB) return new Response("Missing BOT_TOKEN or DB binding",{status:500});
  if(env.WEBHOOK_SECRET&&request.headers.get("X-Telegram-Bot-Api-Secret-Token")!==env.WEBHOOK_SECRET) return new Response("Unauthorized",{status:401});
  try { await init(env.DB); await update(await request.json(),env,env.DB); return new Response("ok"); }
  catch(e) { console.error("UNITED 444 update failed",e); return new Response("Internal error",{status:500}); }
 }
};