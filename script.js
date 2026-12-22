const $ = s => document.querySelector(s);
const app = $('#app');
const art = (i, bg) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 220"><rect width="300" height="220" fill="${bg}"/><text x="150" y="150" font-size="100" text-anchor="middle">${i}</text></svg>`);
// name, cuisine, rating, price level 1-3, icon, delivery minutes
const R = [['Spice Route','Indian',4.6,2,'🍛',30],['Pizza Corner','Italian',4.3,2,'🍕',25],['Dragon Wok','Chinese',4.1,1,'🥡',35],['Green Bowl','Healthy',4.7,3,'🥗',20],['Burger Barn','American',4.0,1,'🍔',25],['Sweet Tooth','Desserts',4.5,2,'🍰',20]]
  .map(([name, cuisine, rating, level, icon, mins], i) => ({ id: i + 1, name, cuisine, rating, level, icon, mins }));
// name, restaurant, price, tags, icon, calories
const D = [['Butter Chicken',1,320,['Non-Veg','Gluten-Free'],'🍗',480],['Paneer Tikka',1,240,['Veg','Gluten-Free'],'🧀',310],['Veg Biryani',1,200,['Veg','Vegan'],'🍚',420],
  ['Margherita Pizza',2,299,['Veg'],'🍕',650],['Pepperoni Pizza',2,399,['Non-Veg'],'🍕',780],['Garlic Bread',2,129,['Veg'],'🥖',290],
  ['Veg Noodles',3,160,['Veg','Vegan'],'🍜',410],['Chicken Dumplings',3,210,['Non-Veg'],'🥟',350],['Fried Rice',3,170,['Veg'],'🍚',450],
  ['Quinoa Salad',4,280,['Veg','Vegan','Gluten-Free'],'🥗',260],['Avocado Toast',4,240,['Veg','Vegan'],'🥑',330],['Fruit Bowl',4,180,['Veg','Vegan','Gluten-Free'],'🍓',150],
  ['Classic Burger',5,220,['Non-Veg'],'🍔',720],['Veggie Burger',5,190,['Veg'],'🍔',560],['Crispy Fries',5,110,['Veg','Vegan'],'🍟',380],
  ['Chocolate Cake',6,180,['Veg'],'🍰',520],['Ice Cream Sundae',6,150,['Veg','Gluten-Free'],'🍨',340],['Gulab Jamun',6,90,['Veg'],'🍮',300]]
  .map(([name, rid, price, tags, icon, kcal], i) => ({ id: i + 1, name, rid, price, tags, icon, kcal,
    img: art(icon, ['#FFE3D3', '#FFD3B8', '#FDE9C9'][i % 3]),
    desc: `Freshly prepared ${name.toLowerCase()} made to order.`,
    ing: tags.includes('Vegan') ? 'Fresh vegetables, herbs, spices, olive oil' : tags.includes('Veg') ? 'Fresh vegetables, dairy, herbs, spices' : 'Fresh meat, vegetables, herbs, spices' }));
const COUPONS = { FRESH10: '10% off your order', WELCOME50: '₹50 off orders above ₹299' };
const STAGES = ['Order placed', 'Preparing', 'Out for delivery', 'Delivered'];

let S;
try { S = JSON.parse(localStorage.getItem('fb')); } catch {}
S = Object.assign({ cart: {}, wish: [], orders: [], reviews: {}, users: [], user: null, addrs: [], coupon: '' }, S || {});
const save = () => { try { localStorage.setItem('fb', JSON.stringify(S)); } catch {} };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const money = n => '₹' + n.toFixed(0);
const stars = r => `<span class="stars">${'★'.repeat(Math.round(r))}${'☆'.repeat(5 - Math.round(r))}</span>`;
const rest = id => R.find(r => r.id == id), dish = id => D.find(d => d.id == id);
const toast = m => { const t = $('#toast'); t.textContent = m; t.className = 'show'; setTimeout(() => t.className = '', 2200); };
const dishRating = id => { const r = S.reviews[id] || []; return r.length ? r.reduce((t, x) => t + x.stars, 0) / r.length : 0; };

function totals() {
  const sub = Object.entries(S.cart).reduce((t, [id, q]) => t + dish(id).price * q, 0);
  let off = 0;
  if (S.coupon === 'FRESH10') off = sub * 0.1;
  if (S.coupon === 'WELCOME50' && sub > 299) off = 50;
  const delivery = sub === 0 || sub - off >= 499 ? 0 : 40, tax = (sub - off) * 0.05;
  return { sub, off, delivery, tax, total: sub - off + delivery + tax };
}
const dishCard = d => `<article class="card"><a href="#dish/${d.id}"><img src="${d.img}" alt="${esc(d.name)}"></a>
  <h3>${esc(d.name)}</h3><div>${d.tags.map(t => `<span class="tag">${t}</span>`).join('')}</div>
  <small>${esc(rest(d.rid).name)}</small><strong>${money(d.price)}</strong>
  <div class="row"><button class="primary" data-act="add" data-id="${d.id}">Add to cart</button><button data-act="wish" data-id="${d.id}" aria-label="Wishlist">${S.wish.includes(d.id) ? '❤️' : '🤍'}</button></div></article>`;
const restCard = r => `<a class="card" href="#menu/${r.id}"><img src="${art(r.icon, '#FFD3B8')}" alt="${esc(r.name)}"><h3>${esc(r.name)}</h3><div>${stars(r.rating)} ${r.rating}</div><small>${r.cuisine} · ${'₹'.repeat(r.level)} · ${r.mins} min</small></a>`;
const opts = (l, sel) => l.map(o => `<option ${o === sel ? 'selected' : ''}>${esc(o)}</option>`).join('');
function tracker(o) {
  const s = Math.min(3, Math.floor((Date.now() - o.at) / 30000));
  return `<div class="track">${STAGES.map((x, i) => `<span class="${i <= s ? 'on' : ''}">${x}</span>`).join('')}</div>`;
}

let F = { cuisine: 'All', rating: 0, price: 0 }, M = { diet: 'All', q: '' }, timer;
function listRests() {
  $('#rl').innerHTML = R.filter(r => (F.cuisine === 'All' || r.cuisine === F.cuisine) && r.rating >= F.rating && (!F.price || r.level <= F.price)).map(restCard).join('') || '<p>No restaurants match.</p>';
}
function listDishes(rid) {
  $('#dl').innerHTML = D.filter(d => d.rid == rid && (M.diet === 'All' || d.tags.includes(M.diet)) && d.name.toLowerCase().includes(M.q.toLowerCase())).map(dishCard).join('') || '<p>No dishes match.</p>';
}
const views = {
  home: () => `<section class="hero"><div><h1>Hungry? Fresh food, delivered fast.</h1><p>Order from the best restaurants around you.</p><a class="btn primary" href="#restaurants">Order now</a></div><img src="${art('🍔', '#FF6B35')}" alt="Burger"></section>
    <h2>Offers for you</h2><div class="row">${Object.entries(COUPONS).map(([c, t]) => `<div class="offer"><b>${c}</b>: ${t}</div>`).join('')}</div>
    <h2>Restaurant categories</h2><div class="row">${[...new Set(R.map(r => r.cuisine))].map(c => `<a class="btn" href="#restaurants/${c}">${c}</a>`).join('')}</div>
    <h2>Featured dishes</h2><div class="grid">${[1, 4, 10, 13].map(i => dishCard(dish(i))).join('')}</div>`,
  restaurants(c) {
    F = { cuisine: c || 'All', rating: 0, price: 0 };
    return `<h2>Restaurants</h2><div class="row"><select data-f="cuisine" aria-label="Cuisine">${opts(['All', ...new Set(R.map(r => r.cuisine))], F.cuisine)}</select>
    <select data-f="rating" aria-label="Rating"><option value="0">Any rating</option><option value="4">4★ and above</option><option value="4.5">4.5★ and above</option></select>
    <select data-f="price" aria-label="Price"><option value="0">Any price</option><option value="1">₹</option><option value="2">₹₹ or less</option><option value="3">₹₹₹ or less</option></select></div><div class="grid" id="rl"></div>`;
  },
  menu(id) {
    const r = rest(id); if (!r) return '<p>Restaurant not found.</p>';
    M = { diet: 'All', q: '' };
    return `<h2>${r.icon} ${esc(r.name)}</h2><p>${r.cuisine} · ${stars(r.rating)} ${r.rating} · ${r.mins} min delivery</p>
    <div class="row"><input data-m="q" placeholder="Search dishes" aria-label="Search"><select data-m="diet" aria-label="Diet">${opts(['All', 'Veg', 'Non-Veg', 'Vegan', 'Gluten-Free'])}</select></div><div class="grid" id="dl" data-rid="${r.id}"></div>`;
  },
  dish(id) {
    const d = dish(id); if (!d) return '<p>Dish not found.</p>';
    const rv = S.reviews[d.id] || [];
    return `<div class="two"><img class="big" src="${d.img}" alt="${esc(d.name)}"><div><h1>${esc(d.name)}</h1><p><a href="#menu/${d.rid}">${esc(rest(d.rid).name)}</a></p><p>${d.tags.map(t => `<span class="tag">${t}</span>`).join('')}</p><h2>${money(d.price)}</h2><p>${d.desc}</p>
    <h3>Ingredients</h3><p>${d.ing}</p><h3>Nutrition (per serving)</h3><p>${d.kcal} kcal</p>
    <div class="row"><button class="primary" data-act="add" data-id="${d.id}">Add to cart</button><button data-act="wish" data-id="${d.id}">${S.wish.includes(d.id) ? '❤️ Saved' : '🤍 Save'}</button></div></div></div>
    <h2>Reviews ${rv.length ? stars(dishRating(d.id)) : ''}</h2>${rv.map(r => `<p>${stars(r.stars)} <b>${esc(r.name)}</b>: ${esc(r.text)}</p>`).join('') || '<p>No reviews yet.</p>'}
    <form data-form="review" data-id="${d.id}"><input name="name" placeholder="Your name" required><select name="stars" aria-label="Stars"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select><textarea name="text" placeholder="Your review" required></textarea><button class="primary">Post review</button></form>`;
  },
  cart() {
    const ids = Object.keys(S.cart).filter(dish), t = totals();
    if (!ids.length) return '<h2>Your cart is empty</h2><a class="btn primary" href="#restaurants">Browse restaurants</a>';
    return `<h2>Your cart</h2><div class="scroll"><table>${ids.map(i => `<tr><td>${esc(dish(i).name)}</td><td><button data-act="dec" data-id="${i}">−</button> ${S.cart[i]} <button data-act="add" data-id="${i}">+</button></td><td>${money(dish(i).price * S.cart[i])}</td><td><button data-act="rm" data-id="${i}">Remove</button></td></tr>`).join('')}</table></div>
    <div class="row"><input id="cp" placeholder="Coupon code" value="${esc(S.coupon)}"><button data-act="coupon">Apply</button></div>
    <p>Subtotal ${money(t.sub)} · Discount −${money(t.off)} · Delivery ${money(t.delivery)} · Tax ${money(t.tax)}</p><h2>Total ${money(t.total)}</h2><a class="btn primary" href="#checkout">Checkout</a>`;
  },
  checkout() {
    if (!S.user) return '<p>Please <a href="#login"><u>log in</u></a> to place your order.</p>';
    if (!Object.keys(S.cart).filter(dish).length) return '<p>Your cart is empty.</p>';
    const t = totals();
    return `<h2>Checkout</h2><form data-form="order"><label>Delivery address<input name="address" list="addrs" placeholder="House, street, area" required></label><datalist id="addrs">${S.addrs.map(a => `<option value="${esc(a)}">`).join('')}</datalist>
    <label>Delivery time<select name="slot">${opts(['As soon as possible', 'In 1 hour', 'Today evening (7-8 PM)', 'Tomorrow lunch (12-1 PM)'])}</select></label>
    <label>Payment<select name="pay" id="pay">${opts(['Cash on delivery', 'UPI', 'Card'])}</select></label>
    <label id="cardbox" hidden>Card number (demo only, not stored)<input id="card" inputmode="numeric" maxlength="19" placeholder="4111 1111 1111 1111"></label>
    <p>${Object.keys(S.cart).filter(dish).map(i => `${esc(dish(i).name)} × ${S.cart[i]}`).join(', ')}</p><h3>Total ${money(t.total)}</h3><button class="primary">Pay and place order</button></form>`;
  },
  account() {
    if (!S.user) return views.login();
    return `<h2>Hello, ${esc(S.user.name)}</h2><p>${esc(S.user.email)} <button data-act="logout">Log out</button></p>
    <h2>Order history</h2>${S.orders.slice().reverse().map(o => `<div class="card"><b>${esc(o.id)}</b> · ${new Date(o.at).toLocaleString()} · ${money(o.total)}<br>${o.items.map(esc).join(', ')}<br><small>${esc(o.slot)} · ${esc(o.pay)} · ${esc(o.address)}</small>${tracker(o)}</div>`).join('') || '<p>No orders yet.</p>'}
    <h2>Saved addresses</h2>${S.addrs.map((a, i) => `<p>${esc(a)} <button data-act="deladdr" data-id="${i}">Delete</button></p>`).join('')}<form data-form="addr"><input name="addr" placeholder="New address" required><button>Save address</button></form>
    <h2>Wishlist</h2><div class="grid">${S.wish.map(dish).filter(Boolean).map(dishCard).join('') || '<p>Nothing saved yet.</p>'}</div>`;
  },
  login: () => `<h2>Login or register</h2><form data-form="auth"><input name="name" placeholder="Name (for registration)"><input name="email" type="email" placeholder="Email" required><input name="password" type="password" minlength="6" placeholder="Password (6+ characters)" required><button class="primary" value="login">Log in</button><button value="register">Register</button></form>`,
  about: () => `<h2>Our story</h2><p>FreshBite started in a small Chennai kitchen with one idea: great food should reach you fresh and fast.</p><h2>Team</h2><div class="grid">${[['Asha', 'Head Chef', '👩‍🍳'], ['Karthik', 'Operations', '🧑‍💼'], ['Divya', 'Customer Care', '🧑‍💻']].map(([n, r, i]) => `<div class="card"><h3>${i} ${n}</h3>${r}</div>`).join('')}</div><h2>Awards</h2><p>🏆 Best Online Food Service 2025 · 🏆 Customer Choice 2026</p>`,
  contact: () => `<h2>Contact us</h2><div class="two"><div><p>📍 12 Food Street, Chennai</p><p>📞 +91 90000 00000</p><p>🕒 Daily 10 AM to 11 PM</p><form data-form="contact"><input name="name" placeholder="Name" required><input name="email" type="email" placeholder="Email" required><textarea name="msg" rows="4" placeholder="Message" required></textarea><button class="primary">Send</button></form></div><iframe title="Map of Chennai" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=80.20%2C13.02%2C80.30%2C13.10&layer=mapnik"></iframe></div>`
};

function render() {
  clearInterval(timer);
  const [page, ...a] = (location.hash.slice(1) || 'home').split('/').map(decodeURIComponent);
  app.innerHTML = (views[page] || views.home)(...a);
  if (page === 'restaurants') listRests();
  if (page === 'menu' && $('#dl')) listDishes($('#dl').dataset.rid);
  if (page === 'account' && S.user) timer = setInterval(() => { if (!document.activeElement?.closest('form')) render(); }, 10000);
  counts(); scrollTo(0, 0);
}
function counts() { $('#cc').textContent = Object.values(S.cart).reduce((t, q) => t + q, 0); $('#acct').textContent = S.user ? 'Account' : 'Login'; }
const refresh = () => { save(); const y = scrollY; render(); scrollTo(0, y); };

const act = {
  add: id => { S.cart[id] = (S.cart[id] || 0) + 1; save(); counts(); location.hash === '#cart' ? refresh() : toast('Added to cart'); },
  dec: id => { S.cart[id] > 1 ? S.cart[id]-- : delete S.cart[id]; refresh(); },
  rm: id => { delete S.cart[id]; refresh(); },
  wish: id => { S.wish = S.wish.includes(id) ? S.wish.filter(x => x !== id) : [...S.wish, id]; refresh(); },
  coupon() { const c = $('#cp').value.trim().toUpperCase(); if (c && !COUPONS[c]) return toast('Invalid coupon'); S.coupon = c; refresh(); toast(c ? 'Coupon applied' : 'Coupon removed'); },
  logout: () => { S.user = null; save(); render(); },
  deladdr: i => { S.addrs.splice(i, 1); refresh(); }
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (el) act[el.dataset.act](+el.dataset.id || el.dataset.id);
  if (e.target.id === 'burger') $('#nav').classList.toggle('open');
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.f) { F[t.dataset.f] = t.dataset.f === 'cuisine' ? t.value : +t.value; listRests(); }
  if (t.dataset.m) { M[t.dataset.m] = t.value; listDishes($('#dl').dataset.rid); }
  if (t.id === 'pay') $('#cardbox').hidden = t.value !== 'Card';
  if (t.id === 'card') t.value = t.value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim();
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, d = Object.fromEntries(new FormData(f)), type = f.dataset.form;
  if (type === 'auth') {
    const email = d.email.toLowerCase(), u = S.users.find(x => x.email === email);
    if (e.submitter.value === 'register') {
      if (u) return toast('Email already registered');
      const n = { name: d.name || email.split('@')[0], email, password: d.password }; S.users.push(n); S.user = { name: n.name, email };
    } else if (u?.password === d.password) S.user = { name: u.name, email };
    else return toast('Wrong email or password');
    save(); location.hash = S.cart && Object.keys(S.cart).length ? '#checkout' : '#account'; return render();
  }
  if (type === 'review') { (S.reviews[f.dataset.id] ||= []).push({ ...d, stars: +d.stars }); toast('Review posted'); }
  if (type === 'addr') { S.addrs.push(d.addr); toast('Address saved'); }
  if (type === 'contact') { f.reset(); return toast('Message sent (demo)'); }
  if (type === 'order') {
    if (d.pay === 'Card' && $('#card').value.replace(/\D/g, '').length < 13) return toast('Enter a valid card number');
    const btn = f.querySelector('button'); btn.disabled = true; btn.textContent = 'Processing payment...';
    return setTimeout(() => {
      const t = totals();
      S.orders.push({ id: 'FB' + Date.now().toString().slice(-6), at: Date.now(), total: t.total, items: Object.keys(S.cart).filter(dish).map(i => `${dish(i).name} × ${S.cart[i]}`), slot: d.slot, pay: d.pay, address: d.address });
      if (!S.addrs.includes(d.address)) S.addrs.push(d.address);
      S.cart = {}; S.coupon = ''; save(); toast('Order placed!'); location.hash = '#account'; render();
    }, 1200);
  }
  refresh();
});
addEventListener('hashchange', () => { $('#nav').classList.remove('open'); render(); });
render();
