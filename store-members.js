(() => {
  const member = document.querySelector('form#profile');
  const preview = document.querySelector('.header-actions [data-info="member"]');
  const inner = !!member || /\/(shop|product|cart|checkout)\.html$/i.test(location.pathname);
  const destination = new URLSearchParams(location.search).get('view');
  if (inner) {
    const css = document.createElement('style');
    css.textContent = `
@import url('https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@600;700&family=Playfair+Display:wght@600&family=Noto+Sans+TC:wght@400;500;700&display=swap');
body{background:radial-gradient(ellipse at 8% 12%,#dbe9f4,transparent 42%),#f2f6fa;color:#102a45;font-family:"Noto Sans TC",sans-serif;min-height:100vh;margin:0}
body .announcement{background:#102a45;color:white;letter-spacing:1.3px;font-size:12px;padding:10px 14px;text-align:center}
body>header,body>header.header{background:#fffffff5;border-bottom:1px solid #d9e5ee;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:19px 5%;height:auto;box-shadow:0 5px 22px #102a4506}
body>header .logo,body>header a.aj-brand,h1,h2,h3,.footer h2{font-family:"Playfair Display","Noto Serif TC",serif;color:#102a45;font-weight:600}
body>header a.aj-brand{font-size:clamp(22px,2vw,30px);line-height:1.2;letter-spacing:0}
.aj-brand small{display:block;letter-spacing:2px;font:500 10px/1.7 "Noto Sans TC",sans-serif;letter-spacing:1.65px;color:#5b86a6}
body>header .navigation{display:flex;align-items:center;flex-wrap:wrap;gap:18px;font-size:14px}
body>header a:hover{color:#487da1}
body>header .cart-link,body>header .aj-account{background:#f2f6fa;border:1px solid #cfdfeb;border-radius:40px;font-size:14px;color:#102a45;padding:9px 15px;white-space:nowrap;text-decoration:none}
body .shop-banner,body .cart-banner,body .checkout-banner{background:linear-gradient(110deg,#e2ecf4,#f8fcff 55%,#d5e5f2);padding:clamp(30px,5vw,68px) 5%;text-align:center;color:#102a45}
body :is(.shop-banner,.cart-banner,.checkout-banner) h1{font-size:clamp(30px,5vw,56px);line-height:1.2;letter-spacing:-.02em;margin:8px 0 12px}
body :is(.shop-sidebar,.product-card,.order-summary,.checkout-section,.detail-image,.cart-item),.aj-member main>section{background:white;border:1px solid #dce8f2;border-radius:20px;box-shadow:0 12px 40px #2c4d630d}
body .product-card,body .detail-image{overflow:hidden}
body .product-info{padding:16px}
body .product-card img{transition:transform .35s}
@media(hover:hover){body .product-card:hover img{transform:scale(1.035)}}
body .primary-button,.aj-member button:not(.secondary){background:#102a45;color:white;border-radius:32px}
body .secondary-button,.aj-member button.secondary{background:#e5eff7;border-radius:32px;color:#214769}
body .footer{background:#102a45;color:#edf6fc}
body .footer h2,body .footer a,body .footer p{color:#edf6fc}
.aj-member main{max-width:560px;margin:5vh auto}
.aj-member main>section{padding:clamp(22px,5vw,38px)}
.aj-member h1{font-size:27px;letter-spacing:1px}
.aj-member input:not([type=checkbox]){background:#f9fcff;border-color:#cfdfeb}
.aj-member #aj-orders,.aj-member #aj-favorites{scroll-margin-top:110px}
.aj-member #msg:empty{display:none}
@media(max-width:860px){
body>header,body>header.header{gap:10px;padding:14px 4%;flex-direction:row;position:static}
body>header .navigation{order:3;width:100%;justify-content:center;gap:14px;font-size:13px}
body>header .cart-link,body>header .aj-account{font-size:13px;padding:7px 10px}
body>header a.aj-brand{font-size:21px}
.aj-brand small{font-size:9px}
.aj-member main{margin:16px auto}
}`;
    css.textContent += `
body [hidden]{display:none!important}
body :is(input,select,textarea,button,a):focus-visible{outline:3px solid #487ca1;outline-offset:3px}
body :is(.detail-info,.checkout-section,.cart-item,.order-summary,.product-info,.product-detail,.checkout-layout>*,.cart-layout>*){min-width:0;overflow-wrap:anywhere}
body :is(.purchase-buttons,.cart-actions,.success-buttons){display:flex;flex-wrap:wrap;gap:10px}
body .purchase-buttons button{flex:1 1 138px;min-height:46px}
body .variant-options{flex-wrap:wrap}
body .detail-image img{transition:transform .4s}
@media(hover:hover) and (prefers-reduced-motion:no-preference){body .detail-image:hover img{transform:scale(1.06)}}
@media(max-width:700px){
body :is(input:not([type=checkbox]):not([type=radio]),select,textarea){font-size:16px;max-width:100%;min-width:0}
body :is(.checkout-section,.order-summary){padding:18px}
body :is(.cart-layout,.checkout-layout,.product-detail){grid-template-columns:minmax(0,1fr);gap:20px}
body .section{width:calc(100% - 28px);padding:24px 0}
body>header .navigation{gap:6px 14px}
body>header .navigation a{display:inline-flex;align-items:center;min-height:40px}
body :is(.variant-options button,.cart-quantity button,.quantity-control button){min-height:40px;min-width:38px}
body .footer-links{flex-wrap:wrap}
body .detail-info h1{font-size:25px}
body .cart-item{padding:14px;gap:12px}
body .cart-actions a,body .cart-actions button{flex:auto;text-align:center}
body.aj-member main{padding:12px}
body.aj-member main>section{padding:20px 16px}
}
@media(max-width:370px){body>header a.aj-brand{font-size:18px}body>header .cart-link{padding:6px 9px}}
@media(prefers-reduced-motion:reduce){body *{transition:none!important;animation:none!important}html{scroll-behavior:auto!important}}
`;
    document.head.append(css);
    const header = document.querySelector('body > header');
    if (member) {
      document.body.classList.add('aj-member');
      const strip = document.createElement('div');
      strip.className = 'announcement';
      strip.textContent = 'Azure Journal ✧ 韓系冰藍海洋飾品';
      header.before(strip);
    }
    const brand = header?.querySelector('a');
    if (brand) {
      brand.classList.add('aj-brand');
      brand.innerHTML = 'Azure Journal<small>Blue Aesthetic Jewelry</small>';
    }
    for (const anchor of document.querySelectorAll('a[href]')) {
      const target = anchor.getAttribute('href');
      if (target === 'index.html') anchor.href = 'preview.html';
      if (target === 'index.html#categories') anchor.href = 'preview.html#collection';
      if (target === 'index.html#about') anchor.href = 'preview.html#brand';
      if (member && target === 'shop.html') anchor.href = 'preview.html#collection';
    }
    if (member && destination === 'orders') {
      const note = document.createElement('p');
      note.textContent = '登入後即可查看歷史訂單。';
      document.getElementById('authForm').prepend(note);
    }
  }
  if (!member && !document.getElementById('azure-member-link')) {
    const link = document.createElement('a');
    link.id = 'azure-member-link';
    link.href = 'member.html';
    if (preview) {
      link.className = 'pill';
      preview.replaceWith(link);
      const orders = document.querySelector('[data-info="orders"]');
      if (orders) {
        const a = document.createElement('a');
        a.className = 'pill';
        a.href = 'member.html?view=orders';
        a.title = '歷史訂單';
        a.setAttribute('aria-label',a.title);
        a.innerHTML = orders.innerHTML;
        orders.replaceWith(a);
      }
      const story = () => {
        if (location.hash === '#brand') {
          document.querySelector('[data-info="brand"]')?.click();
          history.replaceState(null,'',location.pathname + location.search);
        }
      };
      window.addEventListener('load',story,{once:true});
      window.addEventListener('hashchange',story);
    } else if (inner && document.querySelector('header .navigation')) {
      link.className = 'aj-account';
      document.querySelector('header .navigation').append(link);
    } else {
      link.style.cssText = 'position:fixed;right:16px;bottom:20px;z-index:900;padding:12px 18px;border-radius:40px;background:#102a45;color:white;font:14px system-ui;text-decoration:none';
      document.body.append(link);
    }
    function label(session) {
      link.textContent = session?.user ? '會員中心' : '登入 / 註冊';
    }
    label(null);
    if (typeof db !== 'undefined') db.auth.onAuthStateChange((event,session) => label(session));
  }
  const price = document.getElementById('product-price');
  const pid = new URLSearchParams(location.search).get('id');
  if ((!member && (!price || !/^\d+$/.test(pid))) || typeof db === 'undefined') return;

  function el(tag, text, css) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (css) node.style.cssText = css;
    if (tag === 'button') node.type = 'button';
    return node;
  }
  const box = el('div', '', 'margin:18px 0');
  const list = el('div');
  const status = el('div','','font-size:14px;margin:8px 0;color:#395b78');
  status.setAttribute('role','status');
  const style = 'background:#edf5fc;border:1px solid #bfd5e7;border-radius:24px;padding:9px 15px;color:#153f65;font:15px system-ui;width:auto;cursor:pointer';
  const button = el('button','♡ 收藏商品',style);
  if (member) {
    box.id = 'aj-favorites';
    box.hidden = true;
    box.append(el('h2','我的收藏','font-size:21px;border-top:1px solid #d7e5ee;padding-top:20px'),list);
    member.parentElement.append(box);
  } else {
    price.after(box);
    box.append(button);
    button.disabled = true;
  }
  box.append(status);
  let uid, rev = 0, saved = false;
  function paint() {
    button.textContent = !uid ? '♡ 登入後收藏' : saved ? '♥ 已收藏 · 取消收藏' : '♡ 收藏商品';
    button.setAttribute('aria-pressed',String(saved));
    button.style.background = saved ? '#d4e9fa' : '#edf5fc';
    button.disabled = false;
  }
  function row(item, token) {
    const p = item.products;
    const line = el('div','','display:flex;align-items:center;gap:10px;padding:14px 0;border-top:1px solid #e2ecf3;flex-wrap:wrap');
    const link = el(p ? 'a':'span','','display:flex;gap:10px;align-items:center;flex:1;min-width:125px;overflow-wrap:anywhere');
    if (p) {
      link.href = 'product.html?id=' + encodeURIComponent(item.product_id);
      if (p.image_url && /^https:\/\//i.test(p.image_url)) {
        const img = el('img','','width:54px;height:62px;object-fit:cover;border-radius:8px');
        img.alt = '';
        img.src = p.image_url;
        img.onerror = () => img.remove();
        link.append(img);
      }
      const label = el('span',p.name);
      label.append(el('small','NT$ ' + Number(p.price).toLocaleString('zh-TW'),'display:block;color:#4c6a85'));
      link.append(label);
    } else link.textContent = '商品已下架';
    const remove = el('button','移除',style);
    remove.onclick = () => {
      if (token === rev) change(item.product_id,true,remove);
    };
    line.append(link,remove);
    return line;
  }
  async function refresh(user) {
    const token = ++rev;
    uid = user;
    saved = false;
    list.replaceChildren();
    status.replaceChildren();
    if (member) box.hidden = !uid;
    if (!uid) return paint();
    button.disabled = true;
    status.textContent = '讀取收藏中…';
    try {
      let q = db.from('favorites').select(member ?
        'product_id,products(name,price,image_url,is_active)' : 'product_id').eq('user_id',uid);
      q = member ? q.eq('products.is_active',true).order('created_at',{ascending:false}) : q.eq('product_id',pid);
      const {data,error} = await q;
      if (token !== rev) return;
      if (error) throw error;
      status.textContent = '';
      if (member) {
        if (!data.length) status.textContent = '還沒有收藏，去商品頁按一下 ♡ 吧！';
        for (const item of data) list.append(row(item,token));
      } else {
        saved = data.length > 0;
        paint();
      }
    } catch(e) {
      if (token !== rev) return;
      status.textContent = '收藏讀取失敗，請確認資料表與權限。 ';
      const retry = el('button','重試',style);
      retry.onclick = () => refresh(uid);
      status.append(retry);
    }
  }
  async function change(id,del,control) {
    const token = rev;
    if (!uid || control.disabled) return;
    control.disabled = true;
    status.textContent = '儲存中…';
    try {
      const table = db.from('favorites');
      const op = del ? table.delete().eq('user_id',uid).eq('product_id',id) :
        table.insert({user_id:uid,product_id:id});
      const {error} = await op;
      if (token !== rev) return;
      if (error && error.code !== '23505') throw error;
      await refresh(uid);
    } catch(e) {
      if (token !== rev) return;
      status.textContent = '儲存失敗，請重新整理後再試。';
      control.disabled = false;
    }
  }
  button.onclick = () => {
    if (!uid) location.href = 'member.html?fromProduct=' + encodeURIComponent(pid);
    else change(pid,saved,button);
  };
  const back = new URLSearchParams(location.search).get('fromProduct');
  if (member && /^\d+$/.test(back)) {
    const a = el('a','← 回到原商品，按 ♡ 收藏','display:block;margin:12px 0;text-decoration:underline');
    a.href = 'product.html?id=' + back;
    box.prepend(a);
  }
  db.auth.onAuthStateChange((event,session) => {
    const next = session?.user?.id || null;
    if (next !== uid) setTimeout(() => refresh(next),0);
  });
  window.addEventListener('pageshow',e => { if (e.persisted) location.reload(); });
})();


// Azure Journal — 會員訂單、結帳聯絡資料
(() => {
  const profileForm = document.getElementById('profile');
  const checkout = document.getElementById('checkout-form');
  if ((!checkout && !profileForm) || typeof db === 'undefined') return;
  const node = (tag, text='', css='') => {
    const n = document.createElement(tag);
    n.textContent = text;
    n.style.cssText = css;
    return n;
  };
  const cash = value => 'NT$ ' + Number(value).toLocaleString('zh-TW');
  const panel = node('section','','margin-top:18px');
  panel.id = 'aj-orders';
  panel.hidden = true;
  if (profileForm) profileForm.parentElement.after(panel);
  const filled = new Map(), edited = new Set();
  if (checkout) {
    for (const id of ['customer-name','phone','email']) {
      const input = document.getElementById(id);
      input?.addEventListener('input', () => edited.add(input));
    }
  }
  let active, generation = 0, request = 0;
  async function autofill(user, token) {
    const put = (id, value) => {
      const field = document.getElementById(id);
      if (!field || edited.has(field) || field.value || !value || token !== generation) return;
      field.value = value;
      filled.set(field,field.value);
    };
    put('email',user.email);
    try {
      const {data,error} = await db.from('profiles').select('full_name,phone').eq('id',user.id).maybeSingle();
      if (!error && data) {
        put('customer-name',data.full_name);
        put('phone',data.phone);
      }
    } catch { /* 讀取失敗時仍保留手動結帳 */ }
  }
  function orderCard(o) {
    const card = node('details','','border-top:1px solid #d9e7f2;padding:14px 0;overflow-wrap:anywhere');
    const date = new Date(o.created_at).toLocaleDateString('zh-TW',{timeZone:'Asia/Taipei'});
    const summary = node('summary','AJ-' + o.id + ' · ' + o.status,'cursor:pointer;color:#153e66;font-weight:600');
    summary.append(node('span',date + '　' + cash(o.total),'display:block;font-size:14px;font-weight:400;color:#486783'));
    card.append(summary,node('p',o.delivery || '','font-size:14px;margin:10px 0'));
    for (const i of o.items || []) {
      const name = [i.name,i.color,i.size].filter(Boolean).join(' · ');
      card.append(node('div',name,'font-size:15px;margin-top:10px'),
        node('small',cash(i.price) + ' × ' + i.qty,'color:#486783'));
    }
    return card;
  }
  async function showPage(page) {
    const seq = ++request;
    const title = node('h2','我的訂單','font-size:21px;margin:0 0 14px');
    const msg = node('div','讀取中…','font-size:14px;color:#486783');
    msg.setAttribute('role','status');
    panel.replaceChildren(title,msg);
    panel.hidden = false;
    if (new URLSearchParams(location.search).get('view') === 'orders') {
      history.replaceState(null,'',location.pathname + '#aj-orders');
      requestAnimationFrame(() => panel.scrollIntoView({block:'start'}));
    }
    const nav = node('div','','display:flex;gap:8px;margin-top:12px');
    function add(label, target) {
      const btn = node('button',label,'width:auto;padding:8px 16px;font-size:14px');
      btn.type = 'button';
      btn.onclick = () => showPage(target);
      nav.append(btn);
    }
    try {
      const {data,error} = await db.rpc('azure_my_orders_v1',{page_number:page});
      if (seq !== request) return;
      if (error || !Array.isArray(data)) throw Error();
      msg.textContent = data.length ? '點選訂單查看明細' : '目前沒有訂單。登入後成立的新訂單會顯示在這裡。';
      for (const order of data.slice(0,10)) panel.append(orderCard(order));
      if (page) add('上一頁',page-1);
      if (data.length > 10) add('下一頁',page+1);
    } catch {
      if (seq !== request) return;
      msg.textContent = '暫時無法讀取訂單，請稍後重試。';
      add('重新讀取',page);
    }
    panel.append(nav);
  }
  db.auth.onAuthStateChange((event, session) => {
    const user = session?.user, id = user?.id || null;
    if (id === active) return;
    active = id;
    const token = ++generation;
    ++request;
    panel.hidden = true;
    panel.replaceChildren();
    for (const [field,value] of filled) {
      if (!edited.has(field) && field.value === value) field.value = '';
    }
    filled.clear();
    if (!id) return;
    setTimeout(() => {
      if (token !== generation) return;
      if (checkout) autofill(user,token);
      if (profileForm) showPage(0);
    },0);
  });
  window.addEventListener('pageshow',e => { if (e.persisted) location.reload(); });
})();

