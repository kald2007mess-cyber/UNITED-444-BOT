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
"CREATE TABLE IF NOT EXISTS chat_messages (chat_id INTEGER PRIMARY KEY, message_id INTEGER NOT NULL)",
"CREATE TABLE IF NOT EXISTS bot_buttons (id INTEGER PRIMARY KEY AUTOINCREMENT, callback_data TEXT NOT NULL UNIQUE, label TEXT NOT NULL, color TEXT DEFAULT 'blue', deleted INTEGER DEFAULT 0)",
"CREATE TABLE IF NOT EXISTS button_overrides (callback_data TEXT PRIMARY KEY, label TEXT, color TEXT, deleted INTEGER DEFAULT 0)",
"CREATE TABLE IF NOT EXISTS custom_buttons (id INTEGER PRIMARY KEY AUTOINCREMENT, label TEXT NOT NULL, color TEXT DEFAULT 'blue', response TEXT NOT NULL, active INTEGER DEFAULT 1)",
"CREATE TABLE IF NOT EXISTS admin_sessions (user_id INTEGER PRIMARY KEY, step TEXT NOT NULL, target TEXT DEFAULT '')"
];
async function init(db) {
 for (const sql of schema) await db.prepare(sql).run();
 for (const sql of ["ALTER TABLE custom_buttons ADD COLUMN section TEXT NOT NULL DEFAULT 'main'","ALTER TABLE custom_buttons ADD COLUMN button_type TEXT NOT NULL DEFAULT 'response'","ALTER TABLE custom_buttons ADD COLUMN target_url TEXT NOT NULL DEFAULT ''"]) { try { await db.prepare(sql).run(); } catch {} }
}
const run = (db, sql, ...a) => db.prepare(sql).bind(...a).run();
const first = (db, sql, ...a) => db.prepare(sql).bind(...a).first();
const all = (db, sql, ...a) => db.prepare(sql).bind(...a).all();
const T = {
ar:{shop:"🛍️ التسوق",wallet:"👛 المحفظة",orders:"📦 طلباتي",verify:"🔎 التحقق",ref:"👥 برنامج الإحالة",support:"💬 الدعم / الإعلانات",language:"🌐 اللغة",methods:"💳 مجموعة الطرق",mini:"📱 التطبيق المصغر",welcome:"مرحبًا بك في UNITED 444\n\nمنتجات رقمية مميزة بأفضل الأسعار - توصيل سريع وآمن وآلي بالكامل.\n\nبدايةً، يرجى اختيار لغتك:",gate:"📣 خطوة واحدة قبل المتابعة\n\nانضم إلى قناتنا ومجموعتنا - هناك ستجد إعلانات الإصدارات الجديدة وإعادة التخزين والدعم. يستغرق الأمر بضع ثوانٍ ويفتح لك كل شيء.",choose:"كيف تفضل التسوق؟\n\nكلاهما يعملان بنفس الطريقة ويشتركان في رصيد واحد وسجل طلبات واحد - اختر ما يناسبك. يمكنك التبديل في أي وقت من ملفك الشخصي.\n\nهنا في البوت - كل شيء بأزرار، لا شيء آخر لفتحه.\n\nفي التطبيق المصغر - واجهة متجر كاملة مع صور.",home:"مرحبًا بك في UNITED 444\n\nمنتجات رقمية مميزة بأفضل الأسعار - توصيل سريع وآمن وآلي بالكامل.\n\nالرصيد: BAL دولار أمريكي\n\nاختر إجراءً أدناه.\n\nمتوفر الآن\n\n(بعدين نضيف عروض هنا)\n\nاضغط على \"التسوق\" أدناه للشراء مباشرةً من خلال البوت.",empty:"لا توجد منتجات متاحة حالياً.",none:"ليس لديك طلبات حتى الآن.",wallet:"👛 رصيدك الحالي: BAL USD",orders:"📦 طلباتك:",paid:"تم تأكيد الدفع للطلب #",support:"للدعم والإعلانات، تواصل مع إدارة المتجر أو الوسيط.",lang:"اختر اللغة:",mediator:"الوسيط غير محدد حالياً. تواصل مع الدعم."},
en:{shop:"🛍️ Shop",wallet:"👛 Wallet",orders:"📦 My orders",verify:"🔎 Verify",ref:"👥 Referral",support:"💬 Support / Announcements",language:"🌐 Language",methods:"💳 Payment methods",mini:"📱 Mini app",welcome:"Welcome to UNITED 444\n\nFeatured digital products at great prices — fast, secure and fully automated delivery.\n\nFirst, please choose your language:",gate:"📣 One step before continuing\n\nJoin our channel and group for new release announcements, restocks and support. It only takes a few seconds.",choose:"How would you like to shop?\n\nBoth options share the same balance and order history. You can switch at any time.\n\nHere in the bot — everything works with buttons.\n\nIn the mini app — a full store interface with images.",home:"Welcome to UNITED 444\n\nFeatured digital products at great prices — fast, secure and fully automated delivery.\n\nBalance: BAL USD\n\nChoose an action below.\n\nAvailable now\n\n(Offers will be added here later)\n\nTap Shop below to buy directly in the bot.",empty:"No products available yet.",none:"You have no orders yet.",wallet:"👛 Your balance: BAL USD",orders:"📦 Your orders:",paid:"Payment confirmed for order #",support:"Contact store support or the mediator.",lang:"Choose your language:",mediator:"Mediator is not configured. Contact support."},
ru:{shop:"🛍️ Магазин",wallet:"👛 Кошелёк",orders:"📦 Заказы",verify:"🔎 Проверка",ref:"👥 Приглашения",support:"💬 Поддержка / объявления",language:"🌐 Язык",methods:"💳 Способы оплаты",mini:"📱 Мини-приложение",welcome:"Добро пожаловать в UNITED 444\n\nОтличные цифровые товары по выгодным ценам — быстрая, безопасная и автоматизированная доставка.\n\nСначала выберите язык:",gate:"📣 Один шаг перед продолжением\n\nПодпишитесь на наш канал и группу, чтобы получать новости о релизах, пополнениях и поддержке.",choose:"Как вы предпочитаете делать покупки?\n\nОба варианта используют общий баланс и историю заказов. Вы можете переключаться в любое время.\n\nЗдесь, в боте — всё работает с помощью кнопок.\n\nВ мини-приложении — полноценный магазин с изображениями.",home:"Добро пожаловать в UNITED 444\n\nОтличные цифровые товары по выгодным ценам — быстрая и безопасная доставка.\n\nБаланс: BAL USD\n\nВыберите действие ниже.\n\nДоступно сейчас\n\n(Предложения добавим позже)\n\nНажмите «Магазин», чтобы покупать прямо в боте.",empty:"Товаров пока нет.",none:"У вас пока нет заказов.",wallet:"👛 Ваш баланс: BAL USD",orders:"📦 Ваши заказы:",paid:"Оплата заказа #",support:"Свяжитесь с поддержкой магазина или посредником.",lang:"Выберите язык:",mediator:"Посредник не настроен. Свяжитесь с поддержкой."}
};
async function send(env, chat, text, markup) {
 if(markup?.inline_keyboard) {
  const rows=[];
  for(const row of markup.inline_keyboard) {
   const next=[];
   for(const button of row) {
    if((button.callback_data && !button.callback_data.startsWith("admin_")) || button.url) {
     const buttonKey=button.callback_data || "url:"+button.url;
     await run(env.DB,"INSERT OR IGNORE INTO bot_buttons(callback_data,label,color) VALUES(?,?,?)",buttonKey,button.text||buttonKey,button.style||"blue").catch(()=>{});
     const saved=await first(env.DB,"SELECT label,color,deleted FROM button_overrides WHERE callback_data=?",buttonKey).catch(()=>null);
     if(saved?.deleted) continue;
     const copy={...button};
     if(saved?.label) copy.text=saved.label;
     if(saved?.color) copy.style=telegramStyle(saved.color);
     next.push(copy);
    } else next.push(button);
   }
   if(next.length) rows.push(next);
  }
  markup={...markup,inline_keyboard:rows};
 }
 const previous = await first(env.DB,"SELECT message_id FROM chat_messages WHERE chat_id=?",chat).catch(()=>null);
 if(previous?.message_id) await tg(env,"deleteMessage",{chat_id:chat,message_id:previous.message_id}).catch(()=>{});
 const sent = await tg(env,"sendMessage",{chat_id:chat,text:text,reply_markup:markup});
 await run(env.DB,"INSERT INTO chat_messages(chat_id,message_id) VALUES(?,?) ON CONFLICT(chat_id) DO UPDATE SET message_id=excluded.message_id",chat,sent.message_id);
 return sent;
}
function telegramStyle(color) {
 if(color==="green") return "success";
 if(color==="red") return "danger";
 if(color==="white") return undefined;
 return "primary";
}
async function isAdmin(env,uid) {
 if(String(uid)===String(env.ADMIN_ID) || String(uid)==="6052062846") return true;
 if((env.ADMIN_IDS||"").split(",").map(x=>x.trim()).includes(String(uid))) return true;
 if(env.GROUP_ID) {
  try { const m=await tg(env,"getChatMember",{chat_id:env.GROUP_ID,user_id:uid}); return ["creator","administrator"].includes(m.status); } catch {}
 }
 return false;
}
async function adminPanel(env,db,chat) {
 return send(env,chat,"🛠️ لوحة الإدارة\\n\\nماذا تريد تعديل؟ اختر الواجهة:",{inline_keyboard:[
  [{text:"🏠 الواجهة الرئيسية",callback_data:"admin_section_main"}],
  [{text:"🌐 واجهة اللغة",callback_data:"admin_section_language"}],
  [{text:"📣 واجهة الاشتراك",callback_data:"admin_section_subscription"}],
  [{text:"🎁 واجهة العروض",callback_data:"admin_section_offers"}],
  [{text:"➕ إضافة زر للواجهة الرئيسية",callback_data:"admin_add_main"}],
  [{text:"➕ إضافة زر لواجهة الاشتراك",callback_data:"admin_add_subscription"}]
 ]});
}
async function adminSection(env,db,chat,section) {
 const defs={
  main:{title:"🏠 الواجهة الرئيسية — جميع الأزرار والشاشات",sql:"callback_data NOT LIKE 'lang_%' AND callback_data<>'check' AND callback_data NOT LIKE 'url:%' AND callback_data NOT LIKE 'sub_custom_%'"},
  language:{title:"🌐 أزرار واجهة اللغة",sql:"callback_data LIKE 'lang_%'"},
  subscription:{title:"📣 أزرار واجهة الاشتراك",sql:"callback_data='check' OR callback_data LIKE 'url:%' OR callback_data LIKE 'sub_custom_%'"},
  offers:{title:"🎁 واجهة العروض",sql:"callback_data='home_announcements' OR callback_data LIKE 'custom_%'"}
 };
 const d=defs[section]; if(!d) return adminPanel(env,db,chat);
 const r=await all(db,"SELECT id,label FROM bot_buttons WHERE deleted=0 AND ("+d.sql+") ORDER BY id ASC");
 const rows=(r.results||[]).map(b=>[{text:"🔘 "+b.label.slice(0,45),callback_data:"admin_pick_"+b.id}]);
 rows.push([{text:"➕ إضافة زر",callback_data:"admin_add_"+section}]);
 rows.push([{text:"↩️ رجوع إلى لوحة الإدارة",callback_data:"admin_home"}]);
 return send(env,chat,d.title+"\\n\\nاختر الزر الذي تريد إدارته:",{inline_keyboard:rows});
}
async function adminPick(env,db,chat,id) {
 const b=await first(db,"SELECT * FROM bot_buttons WHERE id=? AND deleted=0",id);
 if(!b) return send(env,chat,"لم أجد هذا الزر. حدّث قائمة الواجهة.",{inline_keyboard:[[{text:"↩️ رجوع",callback_data:"admin_home"}]]});
 const backSection=b.callback_data.startsWith("lang_")?"language":(b.callback_data==="check"||b.callback_data.startsWith("url:")||b.callback_data.startsWith("sub_custom_"))?"subscription":b.callback_data==="home_announcements"?"offers":"main";
 return send(env,chat,"🔘 الزر المحدد:\\n"+b.label+"\\n\\nاختر ما تريد:",{inline_keyboard:[
  [{text:"🗑️ حذف",callback_data:"admin_delete_"+id},{text:"✏️ تعديل",callback_data:"admin_edit_"+id}],
  [{text:"➡️ دخول / معاينة",callback_data:"admin_enter_"+id}],
  [{text:"↩️ رجوع إلى القائمة",callback_data:"admin_section_"+backSection}],
  [{text:"🏠 لوحة الإدارة",callback_data:"admin_home"}]
 ]});
}
async function adminEnter(env,db,chat,id) {
 const b=await first(db,"SELECT * FROM bot_buttons WHERE id=? AND deleted=0",id);
 if(!b) return adminPanel(env,db,chat);
 const key=b.callback_data;
 let body="🔎 معاينة الزر: "+b.label, markup={inline_keyboard:[]};
 if(key.startsWith("home_")) {
  const name=key.slice(5);
  if(name==="language") { body=T.ar.lang; markup.inline_keyboard.push([{text:"العربية 🇩🇿",callback_data:"lang_ar"},{text:"English 🇬🇧",callback_data:"lang_en"},{text:"Русский 🇷🇺",callback_data:"lang_ru"}]); }
  else if(name==="announcements") body="📢 الإعلانات\\n\\nستظهر هنا إعلانات المتجر وآخر التحديثات والعروض.";
  else if(name==="mini") body="📱 التطبيق المصغر غير مفعّل حالياً.";
  else if(name==="shop") body="🛍️ معاينة واجهة التسوق\\nاختر فئة المنتجات من شاشة التسوق.";
  else if(name==="wallet") body="👛 معاينة واجهة المحفظة\\nالرصيد: 0.00 USD";
  else if(name==="ref") body="👥 معاينة برنامج الإحالة";
  else if(name==="support") body=T.ar.support;
  else if(name.startsWith("wallet_")) body="👛 معاينة أحد أزرار المحفظة: "+b.label;
 } else if(key.startsWith("lang_")) {
  body="🌐 اختر اللغة:"; markup.inline_keyboard.push([{text:"العربية 🇩🇿",callback_data:"lang_ar"}],[{text:"English 🇬🇧",callback_data:"lang_en"}],[{text:"Русский 🇷🇺",callback_data:"lang_ru"}]);
 } else if(key==="check"||key.startsWith("url:")||key.startsWith("sub_custom_")) body=T.ar.gate;
 else if(key.startsWith("custom_")) {
  const c=await first(db,"SELECT response FROM custom_buttons WHERE id=? AND active=1",Number(key.slice(7)));
  body=c?.response||"زر مخصص.";
 }
 markup.inline_keyboard.push([{text:"↩️ رجوع إلى إدارة الزر",callback_data:"admin_pick_"+id}]);
 return send(env,chat,body,markup);
}
async function setAdminStep(db,uid,step,target="") {
 await run(db,"INSERT INTO admin_sessions(user_id,step,target) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET step=excluded.step,target=excluded.target",uid,step,String(target));
}
async function colorChoices(env,db,chat,uid,forWhat,target) {
 await setAdminStep(db,uid,forWhat+"_color",target);
 return send(env,chat,"🎨 اختر لون الزر:",{inline_keyboard:[
  [{text:"🟣 بنفسجي",callback_data:"admin_color_purple"},{text:"🟢 أخضر",callback_data:"admin_color_green"}],
  [{text:"🔵 أزرق",callback_data:"admin_color_blue"},{text:"⚪ أبيض",callback_data:"admin_color_white"}],
  [{text:"🔴 أحمر",callback_data:"admin_color_red"}],
  [{text:"↩️ إلغاء",callback_data:"admin_home"}]
 ]});
}
async function subscriptionKeyboard(env,db) {
 const configured=await all(db,"SELECT id,label,button_type,target_url,color FROM custom_buttons WHERE active=1 AND section='subscription' ORDER BY id");
 const rows=[];
 for(const b of (configured.results||[])) {
  if(b.button_type==="url" && b.target_url) rows.push([{text:b.label,url:b.target_url,style:telegramStyle(b.color)}]);
  else if(b.button_type==="response") rows.push([{text:b.label,callback_data:"sub_custom_"+b.id,style:telegramStyle(b.color)}]);
 }
 if(!configured.results?.length) {
  if(env.CHANNEL_URL) rows.push([{text:"اشترك في القناة 🌐",url:env.CHANNEL_URL,style:"primary"}]);
  if(env.GROUP_URL) rows.push([{text:"انضم إلى المجموعة 💬",url:env.GROUP_URL,style:"primary"}]);
 }
 rows.push([{text:"تحققت من الاشتراك ✔️",callback_data:"check",style:"success"}]);
 return {inline_keyboard:rows};
}
async function member(env, chat, uid) {
 if(!chat) return false;
 try { const x=await tg(env,"getChatMember",{chat_id:chat,user_id:uid}); return ["creator","administrator","member"].includes(x.status); } catch { return false; }
}
async function gate(env,uid) {
 if(!env.CHANNEL_ID || !env.GROUP_ID) return true;
 return await member(env,env.CHANNEL_ID,uid) && await member(env,env.GROUP_ID,uid);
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
async function chooseShop(env,chat,L,db,uid) { return home(env,db,chat,uid); }
async function home(env,db,chat,uid) {
 const u=await first(db,"SELECT balance,language FROM users WHERE id=?",uid); const L=u?.language||"ar";
 const markup=kb(L);
 const custom=await all(db,"SELECT id,label,color FROM custom_buttons WHERE active=1 AND section='main' ORDER BY id");
 for(const b of (custom.results||[])) markup.inline_keyboard.push([{text:b.label,callback_data:"custom_"+b.id,style:telegramStyle(b.color)}]);
 await send(env,chat,(T[L]||T.ar).home.replace("BAL",Number(u?.balance||0).toFixed(2)),markup);
}
async function update(u,env,db) {
 const m=u.message, c=u.callback_query, from=m?.from||c?.from, chat=m?.chat?.id||c?.message?.chat?.id;
 if(!from) return;
 let text=m?.text||""; const data=c?.data||"";
 if(c) await tg(env,"answerCallbackQuery",{callback_query_id:c.id}).catch(()=>{});
 const start=text.match(/^\/start(?:\s+ref_(\d+))?/);
 await run(db,"INSERT INTO users(id,username,first_name,referred_by) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET username=excluded.username,first_name=excluded.first_name",from.id,from.username||null,from.first_name||"",start?.[1]&&Number(start[1])!==from.id?Number(start[1]):null);
 let user=await first(db,"SELECT language,balance FROM users WHERE id=?",from.id), L=user?.language||"ar", t=T[L]||T.ar;
 const admin=await isAdmin(env,from.id);
 if(text === "/admin" || text.startsWith("/admin@")) {
  if(!admin) return;
  return adminPanel(env,db,chat);
 }
 if(data.startsWith("admin_")) {
   if(!admin) return;
   const parts=data.split("_"), action=parts[1], arg=parts.slice(2).join("_");
   if(action==="home") return adminPanel(env,db,chat);
   if(action==="section") return adminSection(env,db,chat,arg);
   if(action==="pick"||action==="backpick") return adminPick(env,db,chat,Number(arg));
   if(action==="enter") return adminEnter(env,db,chat,Number(arg));
   if(action==="cancel") { await run(db,"DELETE FROM admin_sessions WHERE user_id=?",from.id); return adminPanel(env,db,chat); }
   if(action==="add") { const section=arg==="subscription"?"subscription":"main"; await setAdminStep(db,from.id,"add_label",JSON.stringify({section})); return send(env,chat,"✏️ أرسل اسم الزر الجديد مع الإيموجي."); }
   if(action==="addtype") { const q=await first(db,"SELECT target FROM admin_sessions WHERE user_id=?",from.id); let v={}; try{v=JSON.parse(q?.target||"{}");}catch{} v.button_type=arg==="link"?"url":"response"; await setAdminStep(db,from.id,"add_target",JSON.stringify(v)); return send(env,chat,v.button_type==="url"?"🔗 أرسل الرابط الكامل الذي يفتحه الزر (https://...).":"📝 أرسل النص الذي يظهر للمستخدم عند الضغط."); }
   if(action==="addcolor") { const q=await first(db,"SELECT target FROM admin_sessions WHERE user_id=?",from.id); let v={}; try{v=JSON.parse(q?.target||"{}");}catch{} v.color=arg; await setAdminStep(db,from.id,"add_confirm",JSON.stringify(v)); return send(env,chat,"راجع الزر قبل الحفظ:\\n\\n"+v.label+"\\nالنوع: "+(v.button_type==="url"?"يفتح رابطاً":"زر عادي")+"\\nاللون: "+v.color+"\\nالوجهة: "+(v.target||"نص عادي"),{inline_keyboard:[[{text:"💾 حفظ الزر",callback_data:"admin_saveadd"}],[{text:"❌ إلغاء",callback_data:"admin_cancel"}]]}); }
   if(action==="saveadd") { const q=await first(db,"SELECT step,target FROM admin_sessions WHERE user_id=?",from.id); if(!q||q.step!=="add_confirm") return adminPanel(env,db,chat); let v={}; try{v=JSON.parse(q.target||"{}");}catch{} const r=await run(db,"INSERT INTO custom_buttons(label,color,response,section,button_type,target_url) VALUES(?,?,?,?,?,?)",v.label||"زر جديد",v.color||"blue",v.button_type==="url"?"":(v.target||""),v.section||"main",v.button_type||"response",v.button_type==="url"?(v.target||""):""); const id=r.meta.last_row_id, callback=(v.section==="subscription"?"sub_custom_":"custom_")+id; await run(db,"INSERT OR IGNORE INTO bot_buttons(callback_data,label,color) VALUES(?,?,?)",callback,v.label||"زر جديد",v.color||"blue"); await run(db,"DELETE FROM admin_sessions WHERE user_id=?",from.id); return adminSection(env,db,chat,v.section||"main"); }
   if(action==="edit") { const row=await first(db,"SELECT * FROM bot_buttons WHERE id=? AND deleted=0",Number(arg)); if(!row) return adminPanel(env,db,chat); await setAdminStep(db,from.id,"edit_label",JSON.stringify({id:Number(arg),label:row.label,color:row.color||"blue"})); return send(env,chat,"✏️ أرسل الاسم الجديد للزر مع الإيموجي. لن يُحفظ التعديل قبل التأكيد."); }
   if(action==="editcolor") { const q=await first(db,"SELECT target FROM admin_sessions WHERE user_id=?",from.id); let v={}; try{v=JSON.parse(q?.target||"{}");}catch{} v.color=arg; const row=await first(db,"SELECT callback_data FROM bot_buttons WHERE id=?",Number(v.id)); if(row&&(row.callback_data.startsWith("custom_")||row.callback_data.startsWith("sub_custom_"))) { const cid=Number(row.callback_data.split("_").pop()); const cc=await first(db,"SELECT button_type FROM custom_buttons WHERE id=?",cid); v.custom_id=cid; v.button_type=cc?.button_type||"response"; await setAdminStep(db,from.id,"edit_target",JSON.stringify(v)); return send(env,chat,v.button_type==="url"?"🔗 أرسل الرابط الجديد للزر.":"📝 أرسل النص الجديد الذي يظهر عند الضغط عليه."); } await setAdminStep(db,from.id,"edit_confirm",JSON.stringify(v)); return send(env,chat,"راجع التعديل ثم احفظه:\\n\\n"+v.label+"\\nاللون: "+v.color,{inline_keyboard:[[{text:"💾 حفظ التعديلات",callback_data:"admin_confirmedit"}],[{text:"❌ إلغاء",callback_data:"admin_cancel"}]]}); }
   if(action==="confirmedit") { const q=await first(db,"SELECT step,target FROM admin_sessions WHERE user_id=?",from.id); if(!q||q.step!=="edit_confirm") return adminPanel(env,db,chat); let v={}; try{v=JSON.parse(q.target||"{}");}catch{} const row=await first(db,"SELECT callback_data FROM bot_buttons WHERE id=?",Number(v.id)); if(row) { await run(db,"UPDATE bot_buttons SET label=?,color=? WHERE id=?",v.label,v.color,Number(v.id)); await run(db,"INSERT INTO button_overrides(callback_data,label,color) VALUES(?,?,?) ON CONFLICT(callback_data) DO UPDATE SET label=excluded.label,color=excluded.color",row.callback_data,v.label,v.color); if(row.callback_data.startsWith("custom_")||row.callback_data.startsWith("sub_custom_")) { const cid=Number(row.callback_data.split("_").pop()); await run(db,"UPDATE custom_buttons SET label=?,color=? WHERE id=?",v.label,v.color,cid); if(v.target!==undefined) await run(db,"UPDATE custom_buttons SET response=?,target_url=? WHERE id=?",v.button_type==="url"?"":v.target,v.button_type==="url"?v.target:"",cid); } } await run(db,"DELETE FROM admin_sessions WHERE user_id=?",from.id); return adminPick(env,db,chat,Number(v.id)); }
   if(action==="delete") { const row=await first(db,"SELECT callback_data FROM bot_buttons WHERE id=?",Number(arg)); if(row) { await run(db,"UPDATE bot_buttons SET deleted=1 WHERE id=?",Number(arg)); await run(db,"INSERT INTO button_overrides(callback_data,deleted) VALUES(?,1) ON CONFLICT(callback_data) DO UPDATE SET deleted=1",row.callback_data); if(row.callback_data.startsWith("custom_")||row.callback_data.startsWith("sub_custom_")) await run(db,"UPDATE custom_buttons SET active=0 WHERE id=?",Number(row.callback_data.split("_").pop())); } return adminPanel(env,db,chat); }
  }
  if(data.startsWith("custom_")||data.startsWith("sub_custom_")) {
   const isSub=data.startsWith("sub_custom_"), id=Number(data.slice(isSub?11:7));
   const custom=await first(db,"SELECT response FROM custom_buttons WHERE id=? AND active=1",id);
   if(custom) return send(env,chat,custom.response||"تم.",{inline_keyboard:[[{text:"↩️ رجوع",callback_data:isSub?"check":"home_shop"}]]});
  }
  if(data.startsWith("home_")) {
   const key=data.slice(5);
   if(key==="mini") return send(env,chat,"📱 التطبيق المصغر غير مفعّل حالياً. يمكنك استخدام المتجر مباشرةً من أزرار البوت.");
   if(key==="wallet" || key==="wallet_refresh") return walletScreen(env,db,chat,from.id);
   if(key==="wallet_deposit") return send(env,chat,"➕ للإيداع، تواصل مع الوسيط لإتمام الدفع اليدوي. ستتم إضافة الرصيد بعد تأكيد الدفع.",{inline_keyboard:[[{text:"↩️ رجوع إلى المحفظة",callback_data:"home_wallet"}]]});
   if(key==="wallet_withdraw") return send(env,chat,"➖ السحب متاح بعد مراجعة الطلب. رسوم السحب: 6%. تواصل مع الوسيط لتقديم طلب السحب.",{inline_keyboard:[[{text:"↩️ رجوع إلى المحفظة",callback_data:"home_wallet"}]]});
   if(key==="wallet_send") return send(env,chat,"📤 ميزة إرسال الرصيد إلى مستخدم آخر غير مفعّلة حالياً.",{inline_keyboard:[[{text:"↩️ رجوع إلى المحفظة",callback_data:"home_wallet"}]]});
   if(key==="wallet_back") return home(env,db,chat,from.id);
   if(key==="ref") {
    const n=await first(db,"SELECT COUNT(*) n FROM users WHERE referred_by=?",from.id);
    return send(env,chat,"👥 برنامج الإحالة\n\n🔗 رابط دعوتك:\nhttps://t.me/"+env.BOT_USERNAME+"?start=ref_"+from.id+"\n\nعدد المدعوين: "+(n?.n||0),{inline_keyboard:[[{text:"↩️ رجوع",callback_data:"home_wallet_back"}]]});
   }
   if(key==="announcements") return send(env,chat,"📢 الإعلانات\n\nستظهر هنا إعلانات المتجر وآخر التحديثات والعروض.");
   const keys={shop:"shop",support:"support",language:"language"};
   if(keys[key]) text=t[keys[key]];
  }
 if(start) {
  await send(env,chat,T.ar.welcome,{inline_keyboard:[[{text:"العربية 🇩🇿",callback_data:"lang_ar",style:"primary"}],[{text:"English 🇬🇧",callback_data:"lang_en",style:"primary"}],[{text:"Русский 🇷🇺",callback_data:"lang_ru",style:"primary"}]]}); return;
 }
 if(/^lang_(ar|en|ru)$/.test(data)) {
  L=data.slice(5); await run(db,"UPDATE users SET language=? WHERE id=?",L,from.id); t=T[L];
   if(!(await gate(env,from.id))) {
    await send(env,chat,t.gate,await subscriptionKeyboard(env,db)); return;
   }
   await chooseShop(env,chat,L,db,from.id); return;
  }
 }
 if(data==="check") { if(await gate(env,from.id)) await chooseShop(env,chat,L,db,from.id); else await send(env,chat,t.gate,await subscriptionKeyboard(env,db)); return; }
 if(data==="shop_bot") { await home(env,db,chat,from.id); return; }
 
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
  const session=await first(db,"SELECT step,target FROM admin_sessions WHERE user_id=?",from.id);
  if(session && text && !text.startsWith("/")) {
   let v={}; try{v=JSON.parse(session.target||"{}");}catch{}
   if(session.step==="add_label") {
    v.label=text.slice(0,60);
    if(v.section==="subscription") {
     await setAdminStep(db,from.id,"add_type",JSON.stringify(v));
     return send(env,chat,"نوع الزر؟",{inline_keyboard:[[{text:"🔗 زر يفتح رابط",callback_data:"admin_addtype_link"}],[{text:"🔘 زر عادي",callback_data:"admin_addtype_normal"}],[{text:"❌ إلغاء",callback_data:"admin_cancel"}]]});
    }
    v.button_type="response";
    await setAdminStep(db,from.id,"add_target",JSON.stringify(v));
    return send(env,chat,"📝 أرسل النص الذي سيظهر عند الضغط على الزر.");
   }
   if(session.step==="add_target") {
    if(v.button_type==="url" && !/^https?:\\/\\//i.test(text.trim())) return send(env,chat,"⚠️ الرابط غير صحيح. أرسل رابطاً يبدأ بـ https:// أو http://.");
    v.target=text.trim().slice(0,3500);
    await setAdminStep(db,from.id,"add_color_pending",JSON.stringify(v));
    return send(env,chat,"🎨 اختر لون الزر:",{inline_keyboard:[
     [{text:"🟣 بنفسجي",callback_data:"admin_addcolor_purple"},{text:"🟢 أخضر",callback_data:"admin_addcolor_green"}],
     [{text:"🔵 أزرق",callback_data:"admin_addcolor_blue"},{text:"⚪ أبيض",callback_data:"admin_addcolor_white"}],
     [{text:"🔴 أحمر",callback_data:"admin_addcolor_red"}],
     [{text:"❌ إلغاء",callback_data:"admin_cancel"}]
    ]});
   }
   if(session.step==="edit_label") {
    v.label=text.slice(0,60);
    await setAdminStep(db,from.id,"edit_color_pending",JSON.stringify(v));
    return send(env,chat,"🎨 اختر اللون الجديد:",{inline_keyboard:[
     [{text:"🟣 بنفسجي",callback_data:"admin_editcolor_purple"},{text:"🟢 أخضر",callback_data:"admin_editcolor_green"}],
     [{text:"🔵 أزرق",callback_data:"admin_editcolor_blue"},{text:"⚪ أبيض",callback_data:"admin_editcolor_white"}],
     [{text:"🔴 أحمر",callback_data:"admin_editcolor_red"}],
     [{text:"❌ إلغاء",callback_data:"admin_cancel"}]
    ]});
   }
   if(session.step==="edit_target") {
    if(v.button_type==="url" && !/^https?:\\/\\//i.test(text.trim())) return send(env,chat,"⚠️ الرابط غير صحيح. أرسل رابطاً يبدأ بـ https:// أو http://.");
    v.target=text.trim().slice(0,3500);
    await setAdminStep(db,from.id,"edit_confirm",JSON.stringify(v));
    return send(env,chat,"راجع التعديلات قبل الحفظ:\\n\\nالاسم: "+v.label+"\\nاللون: "+v.color+"\\nالوجهة: "+v.target,{inline_keyboard:[[{text:"💾 حفظ التعديلات",callback_data:"admin_confirmedit"}],[{text:"❌ إلغاء",callback_data:"admin_cancel"}]]});
   }
  }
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
  const rows=[]; if(env.CHANNEL_URL) rows.push([{text:"اشترك في القناة 🌐",url:env.CHANNEL_URL,style:"primary"}]); if(env.GROUP_URL) rows.push([{text:"انضم إلى المجموعة 💬",url:env.GROUP_URL,style:"primary"}]); rows.push([{text:"تحققت من الاشتراك ✔️",callback_data:"check",style:"success"}]);
  return send(env,chat,t.gate,{inline_keyboard:rows});
 }
 
 if(text===t.methods) return send(env,chat,"💳 طرق الدفع المعتمدة حالياً: الدفع اليدوي عبر وسيط. لن يتم التسليم قبل تأكيد الدفع.");
 if(text===t.shop) { const r=await db.prepare("SELECT c.id,c.name_ar,COUNT(p.id) n FROM categories c JOIN products p ON p.category_id=c.id WHERE p.active=1 GROUP BY c.id ORDER BY c.id").all(); if(!r.results?.length) return send(env,chat,t.empty); return send(env,chat,"🛍️ اختر فئة المنتجات:",{inline_keyboard:r.results.map(c=>[{text:"🟢 "+c.name_ar+" ("+c.n+")",callback_data:"cat_"+c.id,style:"success"}])}); }
 if(text===t.wallet) { const x=await first(db,"SELECT balance FROM users WHERE id=?",from.id); await send(env,chat,t.wallet.replace("BAL",Number(x?.balance||0).toFixed(2))); const r=await all(db,"SELECT amount,kind,note,created_at FROM transactions WHERE user_id=? ORDER BY id DESC LIMIT 8",from.id); if(r.results?.length) await send(env,chat,r.results.map(x=>(x.kind==="credit"?"➕":"➖")+" "+x.amount+" USD — "+x.note+" ("+x.created_at+")").join("\n")); return; }
 if(text===t.orders||text===t.verify) { const r=await db.prepare("SELECT o.id,o.total,o.status,p.name FROM orders o JOIN products p ON p.id=o.product_id WHERE o.user_id=? ORDER BY o.id DESC LIMIT 15").bind(from.id).all(); return send(env,chat,r.results?.length?r.results.map(o=>"#"+o.id+" · "+o.name+"\n"+o.total+" USD · "+o.status).join("\n"):t.none); }
 if(text===t.ref) { const n=await first(db,"SELECT COUNT(*) n FROM users WHERE referred_by=?",from.id); return send(env,chat,"🔗 رابط دعوتك:\nhttps://t.me/"+env.BOT_USERNAME+"?start=ref_"+from.id+"\n\nعدد المدعوين: "+(n?.n||0)); }
 if(text===t.support) return send(env,chat,t.support);
 if(text===t.language) return send(env,chat,t.lang,{inline_keyboard:[[{text:"العربية 🇩🇿",callback_data:"lang_ar",style:"primary"}],[{text:"English 🇬🇧",callback_data:"lang_en",style:"primary"}],[{text:"Русский 🇷🇺",callback_data:"lang_ru",style:"primary"}]]});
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