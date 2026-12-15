const api = (env, method) => "https://api.telegram.org/bot" + env.BOT_TOKEN + "/" + method;
async function tg(env, method, payload) {
  const r = await fetch(api(env, method), { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify(payload || {}) });
  const j = await r.json();
  if (!j.ok) throw new Error(j.description || "Telegram API error");
  return j.result;
}
const schema = [
"CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, username TEXT, first_name TEXT, language TEXT NOT NULL DEFAULT 'ar', language_selected INTEGER NOT NULL DEFAULT 0, balance REAL NOT NULL DEFAULT 0, referred_by INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP)",
"CREATE TABLE IF NOT EXISTS categories (id INTEGER PRIMARY KEY AUTOINCREMENT, name_ar TEXT NOT NULL UNIQUE)",
"CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY AUTOINCREMENT, category_id INTEGER, name TEXT NOT NULL, description TEXT DEFAULT '', price REAL NOT NULL, delivery_text TEXT DEFAULT '', active INTEGER DEFAULT 1, created_at TEXT DEFAULT CURRENT_TIMESTAMP)",
"CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, product_id INTEGER NOT NULL, quantity INTEGER NOT NULL DEFAULT 1, total REAL NOT NULL, status TEXT NOT NULL DEFAULT 'pending_payment', created_at TEXT DEFAULT CURRENT_TIMESTAMP, paid_at TEXT, delivered_at TEXT)",
"CREATE TABLE IF NOT EXISTS transactions (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, amount REAL NOT NULL, kind TEXT NOT NULL, note TEXT DEFAULT '', created_at TEXT DEFAULT CURRENT_TIMESTAMP)",
"CREATE TABLE IF NOT EXISTS chat_messages (chat_id INTEGER PRIMARY KEY, message_id INTEGER NOT NULL)",
"CREATE TABLE IF NOT EXISTS start_messages (chat_id INTEGER PRIMARY KEY, message_id INTEGER NOT NULL)",
"CREATE TABLE IF NOT EXISTS admin_product_drafts (admin_id INTEGER PRIMARY KEY, category TEXT NOT NULL, image_file_id TEXT, name TEXT, duration TEXT, price REAL, step TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP)",
];
async function init(db) {
 for (const sql of schema) await db.prepare(sql).run();
 await db.prepare("ALTER TABLE users ADD COLUMN language_selected INTEGER NOT NULL DEFAULT 0").run().catch(()=>{});
 await db.prepare("ALTER TABLE products ADD COLUMN delivery_text TEXT DEFAULT ''").run().catch(()=>{});
 await db.prepare("ALTER TABLE products ADD COLUMN image_url TEXT").run().catch(()=>{});
 await db.prepare("ALTER TABLE products ADD COLUMN image_file_id TEXT").run().catch(()=>{});
 await db.prepare("ALTER TABLE orders ADD COLUMN quantity INTEGER NOT NULL DEFAULT 1").run().catch(()=>{});
}
async function isAdmin(env,uid) { return Boolean(env.ADMIN_ID) && Number(env.ADMIN_ID)===Number(uid); }
const run = (db, sql, ...a) => db.prepare(sql).bind(...a).run();
const first = (db, sql, ...a) => db.prepare(sql).bind(...a).first();
const all = (db, sql, ...a) => db.prepare(sql).bind(...a).all();
const T = {
ar:{shop:"🛍️ التسوق",wallet:"👛 المحفظة",orders:"📦 طلباتي",verify:"🔎 التحقق",ref:"👥 برنامج الإحالة",support:"💬 الدعم / الإعلانات",language:"🌐 اللغة",methods:"💳 مجموعة الطرق",mini:"📱 التطبيق المصغر",welcome:"مرحبًا بك في UNITED 444\n\nمنتجات رقمية مميزة بأفضل الأسعار - توصيل سريع وآمن وآلي بالكامل.\n\nبدايةً، يرجى اختيار لغتك:",gate:"📣 خطوة واحدة قبل المتابعة\n\nانضم إلى قناتنا ومجموعتنا - هناك ستجد إعلانات الإصدارات الجديدة وإعادة التخزين والدعم. يستغرق الأمر بضع ثوانٍ ويفتح لك كل شيء.",choose:"كيف تفضل التسوق؟\n\nكلاهما يعملان بنفس الطريقة ويشتركان في رصيد واحد وسجل طلبات واحد - اختر ما يناسبك. يمكنك التبديل في أي وقت من ملفك الشخصي.\n\nهنا في البوت - كل شيء بأزرار، لا شيء آخر لفتحه.\n\nفي التطبيق المصغر - واجهة متجر كاملة مع صور.",home:"مرحبًا بك في UNITED 444\n\nمنتجات رقمية مميزة بأفضل الأسعار - توصيل سريع وآمن وآلي بالكامل.\n\nالرصيد: BAL دولار أمريكي\n\nاختر إجراءً أدناه.\n\nمتوفر الآن\n\n(بعدين نضيف عروض هنا)\n\nاضغط على \"التسوق\" أدناه للشراء مباشرةً من خلال البوت.",empty:"لا توجد منتجات متاحة حالياً.",none:"ليس لديك طلبات حتى الآن.",wallet:"👛 رصيدك الحالي: BAL USD",orders:"📦 طلباتك:",paid:"تم تأكيد الدفع للطلب #",support:"للدعم والإعلانات، تواصل مع إدارة المتجر أو الوسيط.",lang:"اختر اللغة:",mediator:"الوسيط غير محدد حالياً. تواصل مع الدعم."},
en:{shop:"🛍️ Shop",wallet:"👛 Wallet",orders:"📦 My orders",verify:"🔎 Verify",ref:"👥 Referral",support:"💬 Support / Announcements",language:"🌐 Language",methods:"💳 Payment methods",mini:"📱 Mini app",welcome:"Welcome to UNITED 444\n\nFeatured digital products at great prices — fast, secure and fully automated delivery.\n\nFirst, please choose your language:",gate:"📣 One step before continuing\n\nJoin our channel and group for new release announcements, restocks and support. It only takes a few seconds.",choose:"How would you like to shop?\n\nBoth options share the same balance and order history. You can switch at any time.\n\nHere in the bot — everything works with buttons.\n\nIn the mini app — a full store interface with images.",home:"Welcome to UNITED 444\n\nFeatured digital products at great prices — fast, secure and fully automated delivery.\n\nBalance: BAL USD\n\nChoose an action below.\n\nAvailable now\n\n(Offers will be added here later)\n\nTap Shop below to buy directly in the bot.",empty:"No products available yet.",none:"You have no orders yet.",wallet:"👛 Your balance: BAL USD",orders:"📦 Your orders:",paid:"Payment confirmed for order #",support:"Contact store support or the mediator.",lang:"Choose your language:",mediator:"Mediator is not configured. Contact support."},
ru:{shop:"🛍️ Магазин",wallet:"👛 Кошелёк",orders:"📦 Заказы",verify:"🔎 Проверка",ref:"👥 Приглашения",support:"💬 Поддержка / объявления",language:"🌐 Язык",methods:"💳 Способы оплаты",mini:"📱 Мини-приложение",welcome:"Добро пожаловать в UNITED 444\n\nОтличные цифровые товары по выгодным ценам — быстрая, безопасная и автоматизированная доставка.\n\nСначала выберите язык:",gate:"📣 Один шаг перед продолжением\n\nПодпишитесь на наш канал и группу, чтобы получать новости о релизах, пополнениях и поддержке.",choose:"Как вы предпочитаете делать покупки?\n\nОба варианта используют общий баланс и историю заказов. Вы можете переключаться в любое время.\n\nЗдесь, в боте — всё работает с помощью кнопок.\n\nВ мини-приложении — полноценный магазин с изображениями.",home:"Добро пожаловать в UNITED 444\n\nОтличные цифровые товары по выгодным ценам — быстрая и безопасная доставка.\n\nБаланс: BAL USD\n\nВыберите действие ниже.\n\nДоступно сейчас\n\n(Предложения добавим позже)\n\nНажмите «Магазин», чтобы покупать прямо в боте.",empty:"Товаров пока нет.",none:"У вас пока нет заказов.",wallet:"👛 Ваш баланс: BAL USD",orders:"📦 Ваши заказы:",paid:"Оплата заказа #",support:"Свяжитесь с поддержкой магазина или посредником.",lang:"Выберите язык:",mediator:"Посредник не настроен. Свяжитесь с поддержкой."}
};
async function send(env, chat, text, markup) {
 const previous = await first(env.DB,"SELECT message_id FROM chat_messages WHERE chat_id=?",chat).catch(()=>null);
 if(previous?.message_id) await tg(env,"deleteMessage",{chat_id:chat,message_id:previous.message_id}).catch(()=>{});
 const sent = await tg(env,"sendMessage",{chat_id:chat,text:text,reply_markup:markup});
 await run(env.DB,"INSERT INTO chat_messages(chat_id,message_id) VALUES(?,?) ON CONFLICT(chat_id) DO UPDATE SET message_id=excluded.message_id",chat,sent.message_id);
 return sent;
}
async function sendStart(env,chat,text,markup) {
 const previous=await first(env.DB,"SELECT message_id FROM start_messages WHERE chat_id=?",chat).catch(()=>null);
 if(previous?.message_id) await tg(env,"deleteMessage",{chat_id:chat,message_id:previous.message_id}).catch(()=>{});
 const sent=await send(env,chat,text,markup);
 await run(env.DB,"INSERT INTO start_messages(chat_id,message_id) VALUES(?,?) ON CONFLICT(chat_id) DO UPDATE SET message_id=excluded.message_id",chat,sent.message_id);
 return sent;
}
async function sendPhotoMessage(env,chat,photo,caption,markup) {
 const previous=await first(env.DB,"SELECT message_id FROM chat_messages WHERE chat_id=?",chat).catch(()=>null);
 if(previous?.message_id) await tg(env,"deleteMessage",{chat_id:chat,message_id:previous.message_id}).catch(()=>{});
 const sent=await tg(env,"sendPhoto",{chat_id:chat,photo,caption,reply_markup:markup});
 await run(env.DB,"INSERT INTO chat_messages(chat_id,message_id) VALUES(?,?) ON CONFLICT(chat_id) DO UPDATE SET message_id=excluded.message_id",chat,sent.message_id);
 return sent;
}

async function subscriptionKeyboard(env,db) {
 const rows=[];
 rows.push([{text:"اشترك في قناة UNITED FILES 📁",url:"https://t.me/UNITED_FILES",style:"primary"}]);
 if(env.CHANNEL_URL && env.CHANNEL_URL!=="https://t.me/UNITED_FILES") rows.push([{text:"اشترك في القناة 🌐",url:env.CHANNEL_URL,style:"primary"}]);
 if(env.GROUP_URL) rows.push([{text:"انضم إلى المجموعة 💬",url:env.GROUP_URL,style:"primary"}]);
 rows.push([{text:"تحققت من الاشتراك ✔️",callback_data:"check",style:"success"}]);
 return {inline_keyboard:rows};
}

async function member(env, chat, uid) {
 if(!chat) return false;
 try { const x=await tg(env,"getChatMember",{chat_id:chat,user_id:uid}); return ["creator","administrator","member"].includes(x.status); } catch { return false; }
}
async function gate(env,uid) {
 const checks=[member(env,"@UNITED_FILES",uid)];
 if(env.CHANNEL_ID && env.CHANNEL_ID!=="@UNITED_FILES") checks.push(member(env,env.CHANNEL_ID,uid));
 if(env.GROUP_ID) checks.push(member(env,env.GROUP_ID,uid));
 return (await Promise.all(checks)).every(Boolean);
}
function kb(L) {
 const x=T[L]||T.ar;
 const b=(key,text,style)=>({text,callback_data:"home_"+key,style});
 return {inline_keyboard:[
  [b("shop",x.shop,"success")],
  [b("mini",x.mini,"success")],
  [b("wallet",L==="ar"?"👛 المحفظة":L==="en"?"👛 Wallet":"👛 Кошелёк","primary"),b("ref",L==="ar"?"👥 برنامج الإحالة":L==="en"?"👥 Referral":"👥 Приглашения","primary")],
  [b("support",L==="ar"?"💬 الدعم":L==="en"?"💬 Support":"💬 Поддержка","primary"),b("announcements",L==="ar"?"📢 الإعلانات":L==="en"?"📢 Announcements":"📢 Объявления","primary")],
  [b("language",x.language,"primary")]
 ]};
}
async function walletScreen(env,db,chat,uid) {
 const u=await first(db,"SELECT balance FROM users WHERE id=?",uid);
 const recent=await all(db,"SELECT amount,created_at FROM transactions WHERE user_id=? AND kind IN ('topup','deposit','credit') ORDER BY id DESC LIMIT 5",uid);
 const history=recent.results?.length?recent.results.map(x=>"• "+Number(x.amount).toFixed(2)+" USDT · "+x.created_at).join("\n"):"No top-ups yet.";
 const amount=Number(u?.balance||0).toFixed(2);
 const body="👛 Wallet\n\nBalance: "+amount+" USDT\n\nThis is your shop balance - it pays for products in the shop. The escrow balance used for deals is a separate wallet.\n\nRecent top-ups\n"+history+"\n\nAvailable to withdraw: "+amount+" USDT, fee 6%";
 return send(env,chat,body,{inline_keyboard:[
  [{text:"➕ إيداع",callback_data:"home_wallet_deposit",style:"success"},{text:"➖ سحب",callback_data:"home_wallet_withdraw",style:"danger"}],
  [{text:"📤 إرسال",callback_data:"home_wallet_send",style:"danger"}],
  [{text:"🔄 تحديث",callback_data:"home_wallet_refresh"}],
  [{text:"↩️ رجوع",callback_data:"home_wallet_back"}]
 ]});
}
async function chooseShop(env,chat,L,db,uid,appUrl) { return home(env,db,chat,uid,appUrl); }
async function home(env,db,chat,uid,appUrl) {
 const u=await first(db,"SELECT balance,language FROM users WHERE id=?",uid); const L=u?.language||"ar";
 const markup=kb(L); if(appUrl) markup.inline_keyboard[1]=[{text:(T[L]||T.ar).mini,web_app:{url:appUrl}}];
 await send(env,chat,(T[L]||T.ar).home.replace("BAL",Number(u?.balance||0).toFixed(2)),markup);
}
async function update(u,env,db,origin) {
 const configured=String(env.MINI_APP_URL||"").trim();
 const base=configured||origin||"";
 let appUrl="";
 if(base) {
  try {
   const target=new URL(base);
   if(!target.pathname||target.pathname==="/") target.pathname="/app";
   else if(target.pathname.replace(/\/$/,"")!=="/app") target.pathname=target.pathname.replace(/\/$/,"")+"/app";
   target.search=""; target.hash="";
   appUrl=target.toString().replace(/\/$/,"");
  } catch { appUrl=origin?origin.replace(/\/$/,"")+"/app":""; }
 }
 const m=u.message, c=u.callback_query, from=m?.from||c?.from, chat=m?.chat?.id||c?.message?.chat?.id;
 if(!from) return;
 let text=m?.text||""; const data=c?.data||"";
 const command=(text.trim().split(/\s+/)[0]||"").split("@")[0];
 if(c) await tg(env,"answerCallbackQuery",{callback_query_id:c.id}).catch(()=>{});
 const start=command==="/start" ? text.match(/^\/start(?:@\w+)?(?:\s+ref_(\d+))?$/) : null;
 await run(db,"INSERT INTO users(id,username,first_name,referred_by) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET username=excluded.username,first_name=excluded.first_name",from.id,from.username||null,from.first_name||"",start?.[1]&&Number(start[1])!==from.id?Number(start[1]):null);
 let user=await first(db,"SELECT language,balance FROM users WHERE id=?",from.id), L=user?.language||"ar", t=T[L]||T.ar;
 const admin=await isAdmin(env,from.id);

  if(command==="/admin") {
   if(!admin) return send(env,chat,"⛔ ليس لديك صلاحية دخول لوحة الإدارة.\n\nتحقق من أن متغير ADMIN_ID في Cloudflare يحتوي على رقم حساب Telegram الخاص بالمسؤول، ثم أعد المحاولة.");
   await run(db,"DELETE FROM admin_product_drafts WHERE admin_id=?",from.id);
   return send(env,chat,"🛠️ لوحة إدارة المنتجات\nاختر اللعبة التي تريد إضافة منتج إليها:",{inline_keyboard:[
    [{text:"🔴 OXIDE أوكسيد",callback_data:"adm_game_oxide"}],
    [{text:"🔵 PUBG ببجي",callback_data:"adm_game_pubg"}],
    [{text:"🟢 Free Fire فري فاير",callback_data:"adm_game_freefire"}],
    [{text:"🔴 Blood Strike بلود سترايك",callback_data:"adm_game_bloodstrike"}],
    [{text:"🟣 8 Ball",callback_data:"adm_game_8ball"}]
   ]});
  }
  if(admin && data.startsWith("adm_")) {
   if(data.startsWith("adm_game_")) {
    const key=data.slice(9), names={oxide:"أوكسيد",pubg:"ببجي",freefire:"فري فاير",bloodstrike:"بلود سترايك","8ball":"8 Ball"};
    if(!names[key]) return send(env,chat,"اللعبة غير معروفة.");
    await run(db,"INSERT INTO admin_product_drafts(admin_id,category,step) VALUES(?,?,?) ON CONFLICT(admin_id) DO UPDATE SET category=excluded.category,image_file_id=NULL,name=NULL,duration=NULL,price=NULL,step=excluded.step,created_at=CURRENT_TIMESTAMP",from.id,names[key],"photo");
    return send(env,chat,"🎮 الفئة: "+names[key]+"\n\nأرسل الآن صورة المنتج.");
   }
   if(data==="adm_title_vip") {
    const d=await first(db,"SELECT * FROM admin_product_drafts WHERE admin_id=?",from.id);
    if(!d||d.step!=="title") return send(env,chat,"انتهت هذه الخطوة. ابدأ من /admin.");
    await run(db,"UPDATE admin_product_drafts SET name=?,step='duration' WHERE admin_id=?","VIP Starter",from.id);
    return send(env,chat,"اختر مدة المنتج:",{inline_keyboard:[
     [{text:"يوم",callback_data:"adm_duration_day"}],
     [{text:"أسبوع",callback_data:"adm_duration_week"}],
     [{text:"شهر",callback_data:"adm_duration_month"}]
    ]});
   }
   if(data.startsWith("adm_duration_")) {
    const d=await first(db,"SELECT * FROM admin_product_drafts WHERE admin_id=?",from.id);
    const durations={day:"يوم",week:"أسبوع",month:"شهر"},duration=durations[data.slice(13)];
    if(!d||d.step!=="duration"||!duration) return send(env,chat,"انتهت هذه الخطوة. ابدأ من /admin.");
    await run(db,"UPDATE admin_product_drafts SET duration=?,step='price' WHERE admin_id=?",duration,from.id);
    return send(env,chat,"أرسل سعر المنتج بالدولار، مثال: 1.00$");
   }
   if(data==="adm_publish") {
    const d=await first(db,"SELECT * FROM admin_product_drafts WHERE admin_id=?",from.id);
    if(!d||d.step!=="confirm"||!d.image_file_id||!d.price) return send(env,chat,"لا توجد معاينة جاهزة للنشر.");
    await run(db,"INSERT OR IGNORE INTO categories(name_ar) VALUES(?)",d.category);
    const cat=await first(db,"SELECT id FROM categories WHERE name_ar=?",d.category);
    const desc="المدة: "+d.duration;
    const r=await run(db,"INSERT INTO products(category_id,name,description,price,delivery_text,active,image_file_id) VALUES(?,?,?,?,?,1,?)",cat.id,d.name,desc,d.price,"",d.image_file_id);
    const productId=r.meta.last_row_id;
    await run(db,"UPDATE products SET image_url=? WHERE id=?","/product-image/"+productId,productId);
    await run(db,"DELETE FROM admin_product_drafts WHERE admin_id=?",from.id);
    return send(env,chat,"✅ تم نشر المنتج بنجاح!\nرقم المنتج: #"+productId+"\nالفئة: "+d.category+"\nسيظهر الآن في تبويب "+d.category+".");
   }
   if(data==="adm_cancel") {
    await run(db,"DELETE FROM admin_product_drafts WHERE admin_id=?",from.id);
    return send(env,chat,"تم إلغاء إضافة المنتج.");
   }
  }
  if(admin && m?.photo?.length) {
   const d=await first(db,"SELECT * FROM admin_product_drafts WHERE admin_id=?",from.id);
   if(d?.step==="photo") {
    const photo=m.photo[m.photo.length-1];
    await run(db,"UPDATE admin_product_drafts SET image_file_id=?,step='title' WHERE admin_id=?",photo.file_id,from.id);
    return send(env,chat,"تم استلام الصورة. اختر عنوان المنتج:",{inline_keyboard:[[{text:"VIP Starter",callback_data:"adm_title_vip"}]]});
   }
  }
  if(admin && text && !text.startsWith("/")) {
   const d=await first(db,"SELECT * FROM admin_product_drafts WHERE admin_id=?",from.id);
   if(d?.step==="price") {
    const normalized=text.trim().replaceAll("$","").replaceAll(" ","").replaceAll(",",".");
    if(!normalized||!Number.isFinite(Number(normalized))||Number(normalized)<=0) return send(env,chat,"السعر غير صالح. أرسل مثلاً: 1.00$");
    const price=Number(normalized);
    await run(db,"UPDATE admin_product_drafts SET price=?,step='confirm' WHERE admin_id=?",price,from.id);
    const updated=await first(db,"SELECT * FROM admin_product_drafts WHERE admin_id=?",from.id);
    const caption="معاينة المنتج\n\nالفئة: "+updated.category+"\nالعنوان: "+updated.name+"\nالمدة: "+updated.duration+"\nالسعر: "+price.toFixed(2)+"$\n\nهل تريد نشره؟";
    return sendPhotoMessage(env,chat,updated.image_file_id,caption,{inline_keyboard:[
     [{text:"🟢 نشر",callback_data:"adm_publish"},{text:"🔴 إلغاء",callback_data:"adm_cancel"}]
    ]});
   }
  }

  if(data.startsWith("home_")) {
   const key=data.slice(5);
   if(key==="mini") return send(env,chat,"📱 افتح متجر UNITED 444 من الزر التالي.",appUrl?{inline_keyboard:[[{text:"فتح المتجر",web_app:{url:appUrl}}]]}:undefined);
   if(key==="wallet" || key==="wallet_refresh") return walletScreen(env,db,chat,from.id);
   if(key==="wallet_deposit") return send(env,chat,"➕ للإيداع، تواصل مع الوسيط لإتمام الدفع اليدوي. ستتم إضافة الرصيد بعد تأكيد الدفع.",{inline_keyboard:[[{text:"↩️ رجوع إلى المحفظة",callback_data:"home_wallet"}]]});
   if(key==="wallet_withdraw") return send(env,chat,"➖ السحب متاح بعد مراجعة الطلب. رسوم السحب: 6%. تواصل مع الوسيط لتقديم طلب السحب.",{inline_keyboard:[[{text:"↩️ رجوع إلى المحفظة",callback_data:"home_wallet"}]]});
   if(key==="wallet_send") return send(env,chat,"📤 ميزة إرسال الرصيد إلى مستخدم آخر غير مفعّلة حالياً.",{inline_keyboard:[[{text:"↩️ رجوع إلى المحفظة",callback_data:"home_wallet"}]]});
   if(key==="wallet_back") return home(env,db,chat,from.id,appUrl);
   if(key==="ref") {
    const n=await first(db,"SELECT COUNT(*) n FROM users WHERE referred_by=?",from.id);
    return send(env,chat,"👥 برنامج الإحالة\n\n🔗 رابط دعوتك:\nhttps://t.me/"+env.BOT_USERNAME+"?start=ref_"+from.id+"\n\nعدد المدعوين: "+(n?.n||0),{inline_keyboard:[[{text:"↩️ رجوع",callback_data:"home_wallet_back"}]]});
   }
   if(key==="announcements") return send(env,chat,"📢 الإعلانات\n\nستظهر هنا إعلانات المتجر وآخر التحديثات والعروض.");
   const keys={shop:"shop",support:"support",language:"language"};
   if(keys[key]) text=t[keys[key]];
  }
 if(start) {
  const selected=Number((await first(db,"SELECT language_selected FROM users WHERE id=?",from.id))?.language_selected||0)===1;
  if(selected) {
   if(!(await gate(env,from.id))) return sendStart(env,chat,t.gate,await subscriptionKeyboard(env,db));
   return home(env,db,chat,from.id,appUrl);
  }
  await sendStart(env,chat,T.ar.welcome,{inline_keyboard:[[{text:"العربية 🇩🇿",callback_data:"lang_ar",style:"primary"}],[{text:"English 🇬🇧",callback_data:"lang_en",style:"primary"}],[{text:"Русский 🇷🇺",callback_data:"lang_ru",style:"primary"}]]}); return;
 }
 if(/^lang_(ar|en|ru)$/.test(data)) {
  L=data.slice(5); await run(db,"UPDATE users SET language=?,language_selected=1 WHERE id=?",L,from.id); t=T[L];
  if(!(await gate(env,from.id))) { await send(env,chat,t.gate,await subscriptionKeyboard(env,db)); return; }
  await chooseShop(env,chat,L,db,from.id,appUrl); return;
 }
 if(data==="check") { if(await gate(env,from.id)) await chooseShop(env,chat,L,db,from.id,appUrl); else await send(env,chat,t.gate,await subscriptionKeyboard(env,db)); return; }
 if(data==="shop_bot") { await home(env,db,chat,from.id,appUrl); return; }
 
 if(data.startsWith("cat_")) {
  const ps=await all(db,"SELECT id,name,description,price FROM products WHERE category_id=? AND active=1 ORDER BY id",Number(data.slice(4)));
  if(!ps.results?.length) return send(env,chat,t.empty);
  for(const p of ps.results) await send(env,chat,"💎 "+p.name+"\n"+(p.description||"")+"\n\n💰 "+Number(p.price).toFixed(2)+" USD",{inline_keyboard:[[{text:"🟣 اطلب الآن",callback_data:"buy_"+p.id,style:"success"}]]});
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
 if(admin) {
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
   const a=text.slice(12).split("|").map(x=>x.trim()); if(a.length<5) return send(env,chat,"الاستخدام: /addproduct الفئة | الاسم | السعر | الوصف | نص التسليم | رابط الصورة (اختياري)");
   const price=Number(a[2]); if(!a[0]||!a[1]||!Number.isFinite(price)||price<0) return send(env,chat,"بيانات غير صحيحة.");
   await run(db,"INSERT OR IGNORE INTO categories(name_ar) VALUES(?)",a[0]); const cat=await first(db,"SELECT id FROM categories WHERE name_ar=?",a[0]);
   const r=await run(db,"INSERT INTO products(category_id,name,price,description,delivery_text,image_url) VALUES(?,?,?,?,?,?)",cat.id,a[1],price,a[3],a[4],a[5]||null);
   return send(env,chat,"✅ تمت إضافة المنتج #"+r.meta.last_row_id);
  }
  if(text==="/products") { const r=await db.prepare("SELECT p.id,p.name,p.price,p.active,c.name_ar category FROM products p LEFT JOIN categories c ON c.id=p.category_id ORDER BY p.id DESC").all(); return send(env,chat,r.results?.length?r.results.map(p=>"#"+p.id+" "+p.name+" · "+p.category+" · "+p.price+" USD · "+(p.active?"نشط":"متوقف")).join("\n"):"لا توجد منتجات."); }
  if(text.startsWith("/hideproduct ")) { const r=await run(db,"UPDATE products SET active=0 WHERE id=?",Number(text.split(/\s+/)[1])); return send(env,chat,r.meta.changes?"تم إخفاء المنتج.":"لم يتم العثور على المنتج."); }
  if(text==="/orders") { const r=await db.prepare("SELECT o.id,o.user_id,o.total,o.status,p.name FROM orders o JOIN products p ON p.id=o.product_id ORDER BY o.id DESC LIMIT 30").all(); return send(env,chat,r.results?.length?r.results.map(o=>"#"+o.id+" · "+o.name+" · "+o.total+" USD · "+o.status+" · user "+o.user_id).join("\n"):"لا توجد طلبات."); }
  if(text.startsWith("/balance ")) { const a=text.split(/\s+/),uid=Number(a[1]),amount=Number(a[2]),note=a.slice(3).join(" ")||"تعديل من الإدارة"; if(!uid||!Number.isFinite(amount)||amount===0) return send(env,chat,"الاستخدام: /balance USER_ID AMOUNT السبب"); await run(db,"UPDATE users SET balance=balance+? WHERE id=?",amount,uid); await run(db,"INSERT INTO transactions(user_id,amount,kind,note) VALUES(?,?,?,?)",uid,Math.abs(amount),amount>0?"credit":"debit",note); await send(env,chat,"تم تحديث رصيد المستخدم "+uid); return send(env,uid,"تم تحديث رصيد محفظتك بمقدار "+amount+" USD. السبب: "+note).catch(()=>{}); }
  if(text==="/help") return send(env,chat,"أوامر الإدارة:\n/addproduct فئة | اسم | سعر | وصف | نص التسليم | رابط الصورة (اختياري)\n/products\n/hideproduct ID\n/orders\n/confirm ID\n/deliver ID | المحتوى\n/balance USER_ID AMOUNT السبب");
 }
 if(!(await gate(env,from.id))) {
  return send(env,chat,t.gate,await subscriptionKeyboard(env,db));
 }
 
 if(text===t.methods) return send(env,chat,"💳 طرق الدفع المعتمدة حالياً: الدفع اليدوي عبر وسيط. لن يتم التسليم قبل تأكيد الدفع.");
 if(text===t.shop) { const r=await db.prepare("SELECT c.id,c.name_ar,COUNT(p.id) n FROM categories c JOIN products p ON p.category_id=c.id WHERE p.active=1 GROUP BY c.id ORDER BY c.id").all(); if(!r.results?.length) return send(env,chat,t.empty); return send(env,chat,"🛍️ اختر فئة المنتجات:",{inline_keyboard:r.results.map(c=>[{text:"🟢 "+c.name_ar+" ("+c.n+")",callback_data:"cat_"+c.id,style:"success"}])}); }
 if(text===t.wallet) { const x=await first(db,"SELECT balance FROM users WHERE id=?",from.id); await send(env,chat,t.wallet.replace("BAL",Number(x?.balance||0).toFixed(2))); const r=await all(db,"SELECT amount,kind,note,created_at FROM transactions WHERE user_id=? ORDER BY id DESC LIMIT 8",from.id); if(r.results?.length) await send(env,chat,r.results.map(x=>(x.kind==="credit"?"➕":"➖")+" "+x.amount+" USD — "+x.note+" ("+x.created_at+")").join("\n")); return; }
 if(text===t.orders||text===t.verify) { const r=await db.prepare("SELECT o.id,o.total,o.status,p.name FROM orders o JOIN products p ON p.id=o.product_id WHERE o.user_id=? ORDER BY o.id DESC LIMIT 15").bind(from.id).all(); return send(env,chat,r.results?.length?r.results.map(o=>"#"+o.id+" · "+o.name+"\n"+o.total+" USD · "+o.status).join("\n"):t.none); }
 if(text===t.ref) { const n=await first(db,"SELECT COUNT(*) n FROM users WHERE referred_by=?",from.id); return send(env,chat,"🔗 رابط دعوتك:\nhttps://t.me/"+env.BOT_USERNAME+"?start=ref_"+from.id+"\n\nعدد المدعوين: "+(n?.n||0)); }
 if(text===t.support) return send(env,chat,t.support);
 if(text===t.language) return send(env,chat,t.lang,{inline_keyboard:[[{text:"العربية 🇩🇿",callback_data:"lang_ar",style:"primary"}],[{text:"English 🇬🇧",callback_data:"lang_en",style:"primary"}],[{text:"Русский 🇷🇺",callback_data:"lang_ru",style:"primary"}]]});
}

async function hmac(keyBytes, message) {
 const key=await crypto.subtle.importKey("raw",keyBytes,{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 return new Uint8Array(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(message)));
}
function hex(bytes){return [...bytes].map(b=>b.toString(16).padStart(2,"0")).join("");}
async function miniUser(request,env) {
 const raw=request.headers.get("X-Telegram-Init-Data")||"";
 if(!raw||!env.BOT_TOKEN) throw new Error("افتح التطبيق من داخل بوت UNITED 444.");
 const params=new URLSearchParams(raw), hash=params.get("hash"), authDate=Number(params.get("auth_date")||0);
 if(!hash||!authDate||Math.abs(Date.now()/1000-authDate)>86400) throw new Error("انتهت صلاحية جلسة تيليجرام. أعد فتح التطبيق.");
 const check=[...params.entries()].filter(([k])=>k!=="hash").sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+"="+v).join("\n");
 const secret=await hmac(new TextEncoder().encode("WebAppData"),env.BOT_TOKEN);
 const expected=hex(await hmac(secret,check));
 if(expected.length!==hash.length) throw new Error("تعذر التحقق من حساب تيليجرام.");
 let mismatch=0;for(let i=0;i<hash.length;i++) mismatch|=hash.charCodeAt(i)^expected.charCodeAt(i);
 if(mismatch) throw new Error("بيانات تيليجرام غير صالحة.");
 const user=JSON.parse(params.get("user")||"{}");
 if(!user.id) throw new Error("لم يتم العثور على حساب تيليجرام.");
 await run(env.DB,"INSERT INTO users(id,username,first_name) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET username=excluded.username,first_name=excluded.first_name",user.id,user.username||null,user.first_name||"");
 return user;
}
async function miniApi(request,env) {
 const url=new URL(request.url),path=url.pathname;
 try {
  const user=await miniUser(request,env),uid=user.id;
  if(request.method==="GET"&&path==="/api/bootstrap") {
   const u=await first(env.DB,"SELECT id,username,first_name,language,balance FROM users WHERE id=?",uid);
   const products=await all(env.DB,"SELECT p.id,p.name,p.description,p.delivery_text,p.price,p.image_url,c.name_ar AS category FROM products p LEFT JOIN categories c ON c.id=p.category_id WHERE p.active=1 ORDER BY p.id DESC");
   const transactions=await all(env.DB,"SELECT amount,kind,note,created_at FROM transactions WHERE user_id=? ORDER BY id DESC LIMIT 10",uid);
   return Response.json({user:u||{id:uid,username:user.username,first_name:user.first_name},balance:Number(u?.balance||0),products:products.results||[],transactions:transactions.results||[]});
  }
  if(request.method==="GET"&&path==="/api/orders") {
   const orders=await all(env.DB,"SELECT o.id,o.total,o.quantity,o.status,o.created_at,p.name FROM orders o JOIN products p ON p.id=o.product_id WHERE o.user_id=? ORDER BY o.id DESC LIMIT 50",uid);
   return Response.json({orders:orders.results||[]});
  }
  if(request.method==="POST"&&path==="/api/orders") {
   const body=await request.json(),productId=Number(body.product_id),quantity=Number(body.quantity??1);
   if(!Number.isSafeInteger(productId)||productId<1) return Response.json({error:"المنتج غير صالح."},{status:400});
   if(!Number.isSafeInteger(quantity)||quantity<1||quantity>99) return Response.json({error:"الكمية يجب أن تكون بين 1 و99."},{status:400});
   const p=await first(env.DB,"SELECT id,name,price FROM products WHERE id=? AND active=1",productId);
   if(!p) return Response.json({error:"هذا المنتج غير متاح حالياً."},{status:404});
   const total=Number((Number(p.price)*quantity).toFixed(2));
   const result=await run(env.DB,"INSERT INTO orders(user_id,product_id,quantity,total) VALUES(?,?,?,?)",uid,p.id,quantity,total);
   const orderId=result.meta.last_row_id;
   if(env.ADMIN_ID) await tg(env,"sendMessage",{chat_id:env.ADMIN_ID,text:"🆕 طلب جديد من Mini App #"+orderId+"\nالمستخدم: "+uid+"\nالمنتج: "+p.name+"\nالكمية: "+quantity+"\nالمبلغ الإجمالي: "+total+" USD\nبعد التحقق استخدم /confirm "+orderId}).catch(()=>{});
   return Response.json({ok:true,order_id:orderId,status:"pending_payment",quantity,total});
  }
  return Response.json({error:"المسار غير موجود."},{status:404});
 } catch(e) {
  return Response.json({error:e.message||"تعذر تنفيذ الطلب."},{status:401});
 }
}

export default {
 async fetch(request,env) {
  const url=new URL(request.url);
  // Serve the Mini App explicitly before the webhook fallback.
  if(request.method==="GET" && (
   url.pathname==="/app" ||
   url.pathname==="/app/" ||
   url.pathname==="/app**" ||
   url.pathname==="/index.html"
  )) {
   if(!env.ASSETS) return new Response("Mini App assets binding is missing.",{status:500});
   const assetRequest=new Request(new URL("/index.html",url.origin),{
    method:"GET",
    headers:request.headers
   });
   return env.ASSETS.fetch(assetRequest);
  }
  const productImageId=url.pathname.startsWith("/product-image/")?Number(url.pathname.slice(15)):0;
  if(request.method==="GET" && Number.isSafeInteger(productImageId) && productImageId>0) {
   if(!env.DB||!env.BOT_TOKEN) return new Response("Not found",{status:404});
   try {
    await init(env.DB);
    const p=await first(env.DB,"SELECT image_file_id FROM products WHERE id=? AND active=1",productImageId);
    if(!p?.image_file_id) return new Response("Not found",{status:404});
    const file=await tg(env,"getFile",{file_id:p.image_file_id});
    const imageResponse=await fetch("https://api.telegram.org/file/bot"+env.BOT_TOKEN+"/"+file.file_path);
    if(!imageResponse.ok) return new Response("Image unavailable",{status:502});
    return new Response(imageResponse.body,{headers:{"content-type":imageResponse.headers.get("content-type")||"image/jpeg","cache-control":"public, max-age=3600"}});
   } catch(e) { console.error("Product image error",e); return new Response("Image unavailable",{status:502}); }
  }
  if(url.pathname.startsWith("/api/")) {
   if(!env.DB||!env.BOT_TOKEN) return Response.json({error:"Missing DB or BOT_TOKEN"},{status:500});
   if(request.method!=="GET"&&request.method!=="POST") return Response.json({error:"Method not allowed"},{status:405});
   try { await init(env.DB); } catch(e) { console.error("Mini App DB init failed",e); return Response.json({error:"تعذر تجهيز قاعدة البيانات."},{status:500}); }
   return miniApi(request,env);
  }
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
  try { await init(env.DB); await update(await request.json(),env,env.DB,url.origin); return new Response("ok"); }
  catch(e) { console.error("UNITED 444 update failed",e); return new Response("Internal error",{status:500}); }
 }
};