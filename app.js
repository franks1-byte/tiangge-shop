// TianggeHub — demo e-commerce app (catalog, filters, cart, promo codes, checkout)

const PRODUCTS = [
  { id: 1, name: "Bukidnon Coffee Beans 500g", cat: "Food", price: 380, was: 450, rating: 4.8, seller: "Kape de Oro", emoji: "☕", bg: "#f3e3cf" },
  { id: 2, name: "Dried Mango Pack (3)", cat: "Food", price: 199, was: 240, rating: 4.7, seller: "Cebu Treats", emoji: "🥭", bg: "#ffe9b8" },
  { id: 3, name: "Pili Nut Brittle", cat: "Food", price: 155, was: null, rating: 4.5, seller: "Bicol Sweets", emoji: "🥜", bg: "#f7dcc0" },
  { id: 4, name: "Handwoven Banig Tote", cat: "Fashion", price: 650, was: 820, rating: 4.9, seller: "Habi Mindanao", emoji: "👜", bg: "#e8dcc7" },
  { id: 5, name: "Abaca Slippers", cat: "Fashion", price: 320, was: null, rating: 4.3, seller: "Habi Mindanao", emoji: "🩴", bg: "#efe6d6" },
  { id: 6, name: "T'nalak Print Shirt", cat: "Fashion", price: 590, was: 690, rating: 4.6, seller: "South Threads", emoji: "👕", bg: "#f6d6d6" },
  { id: 7, name: "Wireless Earbuds", cat: "Gadgets", price: 1290, was: 1790, rating: 4.4, seller: "GadgetCDO", emoji: "🎧", bg: "#dbe6ff" },
  { id: 8, name: "Power Bank 20,000mAh", cat: "Gadgets", price: 899, was: 1100, rating: 4.6, seller: "GadgetCDO", emoji: "🔋", bg: "#d9f2e6" },
  { id: 9, name: "Mechanical Keyboard", cat: "Gadgets", price: 2450, was: 2990, rating: 4.7, seller: "Keeb PH", emoji: "⌨️", bg: "#e4e0ff" },
  { id: 10, name: "Coconut Shell Bowl Set", cat: "Home", price: 420, was: null, rating: 4.5, seller: "Niyog Crafts", emoji: "🥥", bg: "#eadfce" },
  { id: 11, name: "Capiz Shell Lamp", cat: "Home", price: 1150, was: 1400, rating: 4.8, seller: "Pampanga Lights", emoji: "🪔", bg: "#fff1d6" },
  { id: 12, name: "Rattan Plant Stand", cat: "Home", price: 760, was: null, rating: 4.2, seller: "Niyog Crafts", emoji: "🪴", bg: "#dcefd8" },
];

const PROMOS = {
  LICEO10: { type: "percent", value: 10, label: "10% off your order" },
  FREESHIP: { type: "freeship", min: 999, label: "Free delivery on ₱999+" },
  SAVE100: { type: "flat", value: 100, min: 800, label: "₱100 off on ₱800+" },
};
const SHIPPING_FEE = 79;

const peso = n => "₱" + n.toLocaleString("en-PH", { maximumFractionDigits: 0 });
const $ = id => document.getElementById(id);

const state = {
  cat: "All", query: "", sort: "featured", max: 3000,
  cart: load("tiangge_cart", {}),        // { productId: qty }
  promo: load("tiangge_promo", null),    // promo code string
};

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function save() {
  try {
    localStorage.setItem("tiangge_cart", JSON.stringify(state.cart));
    localStorage.setItem("tiangge_promo", JSON.stringify(state.promo));
  } catch { /* storage unavailable — cart lives in memory */ }
}

// ---------- Catalog ----------
function renderCategories() {
  const cats = ["All", ...new Set(PRODUCTS.map(p => p.cat))];
  $("categories").innerHTML = "";
  cats.forEach(c => {
    const b = document.createElement("button");
    b.className = "cat" + (c === state.cat ? " active" : "");
    b.textContent = c;
    b.onclick = () => { state.cat = c; renderCategories(); renderProducts(); };
    $("categories").appendChild(b);
  });
}

function filtered() {
  let list = PRODUCTS.filter(p =>
    (state.cat === "All" || p.cat === state.cat) &&
    p.price <= state.max &&
    (p.name + " " + p.seller).toLowerCase().includes(state.query));
  if (state.sort === "low") list.sort((a, b) => a.price - b.price);
  if (state.sort === "high") list.sort((a, b) => b.price - a.price);
  if (state.sort === "rating") list.sort((a, b) => b.rating - a.rating);
  return list;
}

function renderProducts() {
  const list = filtered();
  $("resultCount").textContent = `${list.length} product${list.length === 1 ? "" : "s"}`;
  const wrap = $("products");
  wrap.innerHTML = list.length ? "" : '<div class="empty">No products match. Try another filter.</div>';
  list.forEach(p => {
    const off = p.was ? Math.round((1 - p.price / p.was) * 100) : 0;
    const el = document.createElement("article");
    el.className = "product";
    el.innerHTML = `
      <div class="thumb" style="background:${p.bg}">${p.emoji}${off ? `<span class="sale">-${off}%</span>` : ""}</div>
      <div class="pbody">
        <h4>${p.name}</h4>
        <span class="seller">${p.seller}</span>
        <span class="stars">★ ${p.rating.toFixed(1)}</span>
        <div class="prices"><span class="now">${peso(p.price)}</span>${p.was ? `<span class="was">${peso(p.was)}</span>` : ""}</div>
        <button class="add">Add to cart</button>
      </div>`;
    el.querySelector(".add").onclick = () => addToCart(p.id);
    wrap.appendChild(el);
  });
}

// ---------- Cart ----------
function addToCart(id) {
  state.cart[id] = (state.cart[id] || 0) + 1;
  save(); renderCart();
  toast(`Added ${PRODUCTS.find(p => p.id === id).name}`);
}
function changeQty(id, delta) {
  state.cart[id] = (state.cart[id] || 0) + delta;
  if (state.cart[id] <= 0) delete state.cart[id];
  save(); renderCart();
}

function totals() {
  const lines = Object.entries(state.cart).map(([id, qty]) => ({ p: PRODUCTS.find(x => x.id === +id), qty }));
  const subtotal = lines.reduce((s, l) => s + l.p.price * l.qty, 0);
  let discount = 0, shipping = subtotal > 0 ? SHIPPING_FEE : 0;
  const promo = state.promo && PROMOS[state.promo];
  if (promo && subtotal >= (promo.min || 0)) {
    if (promo.type === "percent") discount = Math.round(subtotal * promo.value / 100);
    if (promo.type === "flat") discount = promo.value;
    if (promo.type === "freeship") shipping = 0;
  }
  return { lines, subtotal, discount, shipping, total: Math.max(0, subtotal - discount + shipping) };
}

function renderCart() {
  const t = totals();
  $("cartCount").textContent = t.lines.reduce((s, l) => s + l.qty, 0);
  const box = $("cartItems");
  box.innerHTML = t.lines.length ? "" : '<p class="empty">Your cart is empty.</p>';
  t.lines.forEach(({ p, qty }) => {
    const row = document.createElement("div");
    row.className = "line";
    row.innerHTML = `
      <span class="em">${p.emoji}</span>
      <div><h5>${p.name}</h5>
        <div class="qty"><button data-d="-1">−</button><span>${qty}</span><button data-d="1">+</button></div></div>
      <b>${peso(p.price * qty)}</b>`;
    row.querySelectorAll("button").forEach(b => b.onclick = () => changeQty(p.id, +b.dataset.d));
    box.appendChild(row);
  });
  $("subtotal").textContent = peso(t.subtotal);
  $("discount").textContent = "−" + peso(t.discount);
  $("shipping").textContent = t.shipping ? peso(t.shipping) : "FREE";
  $("total").textContent = peso(t.total);
  $("checkout").disabled = t.lines.length === 0;

  const promo = state.promo && PROMOS[state.promo];
  if (promo) {
    const ok = t.subtotal >= (promo.min || 0);
    $("promoMsg").textContent = ok ? `✓ ${state.promo}: ${promo.label}` : `${state.promo} needs ${peso(promo.min)} or more`;
  } else {
    $("promoMsg").textContent = "";
  }
}

function openCart(open) {
  $("cart").classList.toggle("open", open);
  $("cart").setAttribute("aria-hidden", String(!open));
  $("overlay").hidden = !open;
}

function checkout() {
  const t = totals();
  const orderNo = "TH-" + Date.now().toString().slice(-6);
  const lines = t.lines.map(l => `${l.qty} × ${l.p.name}  ${peso(l.p.price * l.qty)}`).join("\n");
  $("receiptText").textContent =
    `Order ${orderNo}\n\n${lines}\n\nSubtotal  ${peso(t.subtotal)}\nDiscount −${peso(t.discount)}\nDelivery  ${t.shipping ? peso(t.shipping) : "FREE"}\nTOTAL     ${peso(t.total)}`;
  state.cart = {}; state.promo = null; save(); renderCart();
  openCart(false);
  $("receipt").hidden = false;
}

function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove("show"), 1600);
}

// ---------- Events ----------
$("search").oninput = e => { state.query = e.target.value.trim().toLowerCase(); renderProducts(); };
$("sort").onchange = e => { state.sort = e.target.value; renderProducts(); };
$("maxPrice").oninput = e => { state.max = +e.target.value; $("maxLabel").textContent = e.target.value; renderProducts(); };
$("cartBtn").onclick = () => openCart(true);
$("closeCart").onclick = () => openCart(false);
$("overlay").onclick = () => openCart(false);
$("checkout").onclick = checkout;
$("closeReceipt").onclick = () => { $("receipt").hidden = true; };
$("applyPromo").onclick = () => {
  const code = $("promoInput").value.trim().toUpperCase();
  if (PROMOS[code]) { state.promo = code; toast("Promo applied"); }
  else { state.promo = null; $("promoMsg").textContent = "Invalid code"; toast("Invalid code"); }
  save(); renderCart();
  if (!PROMOS[code]) $("promoMsg").textContent = "Invalid code";
};

renderCategories();
renderProducts();
renderCart();
