/* DorziGhor — Starter SPA (hash routes)
   - Men & Women tailoring
   - Sylheti heritage section
   - Measurement profiles include female-specific fields
   - Cart + profiles stored in localStorage (demo)
*/

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const LS_KEYS = {
  profiles: "dg_measurement_profiles_v2",
  cart: "dg_cart_v2",
  lastCustom: "dg_last_custom_v2"
};

const formatGBP = (n) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(n);

const DATA = {
  products: [
    // MEN
    { id: "m_suit", name: "Men’s Custom Suit", basePrice: 280, tags: ["Men", "Formal", "Wedding"], gender: "Men",
      options: { Fit: ["Slim", "Regular", "Relaxed"], Lapel: ["Notch", "Peak", "Shawl"], Vent: ["Double", "Single", "No vent"], Buttons: ["1","2","3"], Lining: ["Standard", "Premium (+£20)"] } },
    { id: "m_shirt", name: "Men’s Custom Shirt", basePrice: 65, tags: ["Men", "Office", "Everyday"], gender: "Men",
      options: { Fit: ["Slim","Regular","Relaxed"], Collar: ["Classic","Cutaway","Mandarin"], Cuff: ["Single","Double (French) (+£10)"], Placket: ["Standard","Hidden"] } },
    { id: "m_panjabi", name: "Men’s Panjabi / Kurta", basePrice: 55, tags: ["Men", "Traditional", "Eid"], gender: "Men",
      options: { Fit: ["Regular","Relaxed"], Collar: ["Band", "Classic"], Placket: ["Standard", "Hidden"], Length: ["Standard", "Long (+£8)"] } },

    // WOMEN
    { id: "w_blazer", name: "Women’s Custom Blazer", basePrice: 195, tags: ["Women", "Office", "Formal"], gender: "Women",
      options: { Fit: ["Tailored","Regular","Relaxed"], Lapel: ["Notch","Peak"], Buttons: ["1","2"], Lining: ["Standard","Premium (+£20)"] } },
    { id: "w_shirt", name: "Women’s Custom Shirt", basePrice: 68, tags: ["Women", "Office", "Everyday"], gender: "Women",
      options: { Fit: ["Tailored","Regular","Relaxed"], Collar: ["Classic","Cutaway","Mandarin"], Cuff: ["Single","French (+£10)"], Placket: ["Standard","Hidden"] } },
    { id: "w_kameez", name: "Women’s Salwar Kameez (Kameez)", basePrice: 75, tags: ["Women", "Traditional", "Festive"], gender: "Women",
      options: { Fit: ["Regular","Relaxed"], Neckline: ["Round","V-neck","Boat"], Sleeve: ["Short","3/4","Full"], Length: ["Standard","Long (+£8)"] } },

    // UNISEX
    { id: "u_trouser", name: "Custom Trousers (Unisex)", basePrice: 85, tags: ["Unisex", "Office", "Smart"], gender: "Unisex",
      options: { Fit: ["Slim","Regular","Relaxed"], Pleats: ["None","Single","Double"], Hem: ["Standard","Cuffed"], Waistband: ["Standard","Side adjusters (+£15)"] } },
  ],

  fabrics: [
    { id: "JAM101", name: "Jamdani Inspired Cotton", material: "Cotton", season: "All-season", tier: "Premium", add: 30, pattern: "Woven" },
    { id: "MUS120", name: "Soft Muslin (Breathable)", material: "Cotton", season: "Summer", tier: "Standard", add: 12, pattern: "Solid" },
    { id: "LIN210", name: "Sylhet Summer Linen", material: "Linen", season: "Summer", tier: "Premium", add: 35, pattern: "Solid" },
    { id: "WOL330", name: "Navy Wool (Formal)", material: "Wool", season: "All-season", tier: "Premium", add: 45, pattern: "Solid" },
    { id: "TWL402", name: "Charcoal Twill (Luxury)", material: "Wool", season: "All-season", tier: "Luxury", add: 85, pattern: "Twill" },
    { id: "KHD090", name: "Khadi Texture Cotton", material: "Cotton", season: "All-season", tier: "Standard", add: 15, pattern: "Textured" },
  ]
};

/* ---------- storage helpers ---------- */
function loadJSON(key, fallback) {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
  catch { return fallback; }
}
function saveJSON(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

/* ---------- profiles ---------- */
function getProfiles() { return loadJSON(LS_KEYS.profiles, []); }
function setProfiles(profiles) { saveJSON(LS_KEYS.profiles, profiles); }

/* Migration: if older profiles exist from earlier version keys, you can optionally merge them here. */
function ensureDefaultProfile() {
  let profiles = getProfiles();

  // If empty, create one default
  if (profiles.length === 0) {
    profiles = [seedProfile("My Default Profile", true)];
    setProfiles(profiles);
    return;
  }

  // Ensure schema fields exist (female-specific)
  profiles = profiles.map(p => ({
    ...p,
    units: p.units || "cm",
    isDefault: !!p.isDefault,
    updatedAt: p.updatedAt || new Date().toISOString(),
    measurements: {
      ...seedMeasurements(),
      ...(p.measurements || {})
    }
  }));

  if (!profiles.some(p => p.isDefault)) profiles[0].isDefault = true;
  setProfiles(profiles);
}

function seedMeasurements() {
  return {
    // optional basics
    height: "", weight: "",
    // general
    neck: "", chest: "", waistBody: "", shoulder: "", sleeve: "", bicep: "", wrist: "",
    // female-specific
    bust: "", underbust: "", highHip: "", dressLength: "",
    // lower body
    trouserWaist: "", hip: "", thigh: "", knee: "", ankle: "", outseam: "", inseam: "",
    // outerwear optional
    jacketLength: "",
    // notes
    notes: ""
  };
}
function seedProfile(name, isDefault=false) {
  return {
    id: crypto.randomUUID(),
    name,
    units: "cm",
    isDefault,
    updatedAt: new Date().toISOString(),
    measurements: seedMeasurements()
  };
}

function setDefaultProfile(id) {
  const profiles = getProfiles().map(p => ({ ...p, isDefault: p.id === id }));
  setProfiles(profiles);
}
function upsertProfile(profile) {
  const profiles = getProfiles();
  const idx = profiles.findIndex(p => p.id === profile.id);
  if (idx >= 0) profiles[idx] = profile;
  else profiles.unshift(profile);
  if (profile.isDefault) profiles.forEach(p => { if (p.id !== profile.id) p.isDefault = false; });
  setProfiles(profiles);
}
function deleteProfile(id) {
  const profiles = getProfiles().filter(p => p.id !== id);
  if (profiles.length && !profiles.some(p => p.isDefault)) profiles[0].isDefault = true;
  setProfiles(profiles);
}

/* ---------- cart ---------- */
function getCart() { return loadJSON(LS_KEYS.cart, []); }
function setCart(cart) { saveJSON(LS_KEYS.cart, cart); updateCartBadge(); }
function addToCart(item) {
  const cart = getCart();
  cart.unshift({ ...item, id: crypto.randomUUID(), qty: 1, addedAt: new Date().toISOString() });
  setCart(cart);
  openCart();
}
function updateQty(itemId, delta) {
  const cart = getCart().map(i => i.id === itemId ? { ...i, qty: Math.max(1, i.qty + delta) } : i);
  setCart(cart);
  renderCart();
}
function removeCartItem(itemId) {
  const cart = getCart().filter(i => i.id !== itemId);
  setCart(cart);
  renderCart();
}
function cartSubtotal() {
  return getCart().reduce((sum, i) => sum + (i.totalPrice * i.qty), 0);
}

/* ---------- routing ---------- */
function route() {
  const hash = location.hash || "#/";
  const path = hash.replace("#", "");
  highlightNav(path);

  if (path === "/") renderHome();
  else if (path === "/shop") renderShop();
  else if (path.startsWith("/customise/")) renderCustomiser(path.split("/")[2]);
  else if (path === "/fabrics") renderFabrics();
  else if (path === "/heritage") renderHeritage();
  else if (path === "/how") renderHow();
  else if (path === "/measurements") renderMeasurements();
  else renderNotFound();
}

function highlightNav(path) {
  $$("[data-nav]").forEach(a => a.classList.remove("active"));
  const map = {
    "/": "#/",
    "/shop": "#/shop",
    "/fabrics": "#/fabrics",
    "/heritage": "#/heritage",
    "/how": "#/how",
    "/measurements": "#/measurements"
  };
  const key = Object.keys(map).find(k => path === k) || Object.keys(map).find(k => path.startsWith(k + "/"));
  const href = map[key];
  const el = $$("[data-nav]").find(a => a.getAttribute("href") === href);
  if (el) el.classList.add("active");
}

/* ---------- render helpers ---------- */
function mount(html) {
  $("#app").innerHTML = html;
  window.scrollTo({ top: 0, behavior: "instant" });
}

function productCard(p) {
  return `
    <article class="card product-card">
      <div class="product-media"></div>
      <div class="product-body">
        <div class="row between">
          <div>
            <h3>${escapeHtml(p.name)}</h3>
            <p class="muted small">${escapeHtml(p.gender)} • From <strong>${formatGBP(p.basePrice)}</strong></p>
          </div>
          <span class="badge">Custom</span>
        </div>
        <div class="tagrow" style="margin:10px 0 12px;">
          ${p.tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join("")}
        </div>
        <div class="row" style="justify-content:space-between;">
          <a class="secondary" href="#/customise/${p.id}">Customise</a>
          <button class="ghost" data-quick="${p.id}">Quick add (demo)</button>
        </div>
      </div>
    </article>
  `;
}

function fabricCard(f) {
  const meta = `${f.material} • ${f.pattern} • ${f.season}`;
  return `
    <article class="card fab-card">
      <div class="fab-swatch"></div>
      <div class="fab-body">
        <div class="row between">
          <h3>${escapeHtml(f.name)}</h3>
          <span class="badge">${escapeHtml(f.id)}</span>
        </div>
        <div class="fab-meta">
          <span>${escapeHtml(meta)}</span>
          <span>Tier: <strong>${escapeHtml(f.tier)}</strong></span>
          <span>Add: <strong>${formatGBP(f.add)}</strong></span>
        </div>
        <div class="row" style="margin-top:10px; justify-content:space-between;">
          <span class="muted small">Suggested: ${f.material === "Wool" ? "Formal" : "Everyday"}</span>
          <a class="ghost" href="#/shop">Use in order</a>
        </div>
      </div>
    </article>
  `;
}

/* ---------- pages ---------- */
function renderHome() {
  const featured = DATA.products.slice(0, 4).map(productCard).join("");

  mount(`
    <section class="hero">
      <div class="hero-left">
        <div class="overlay">
          <div>
            <div class="eyebrow"><span class="pill">DorziGhor</span> Order online • No shop visits</div>
            <h1>Custom tailoring,<br/>now digital.</h1>
            <p>Choose fabric, pattern and style, share your measurements — we tailor for <strong>men & women</strong> and deliver. Inspired by Sylhet, Bangladesh.</p>
            <div class="hero-actions">
              <a class="primary" href="#/shop">Start customising</a>
              <a class="secondary" href="#/fabrics">Browse fabrics</a>
              <a class="ghost" href="#/measurements">Save measurements</a>
            </div>
          </div>

          <div class="steps">
            <div class="step">
              <strong>1) Choose</strong>
              <small>Men, Women & Traditional</small>
            </div>
            <div class="step">
              <strong>2) Fabric</strong>
              <small>Library with codes & tiers</small>
            </div>
            <div class="step">
              <strong>3) Sizes</strong>
              <small>Save profiles and reorder fast</small>
            </div>
          </div>
        </div>
      </div>

      <div class="hero-right">
        <div class="card kpi">
          <div class="dot"></div>
          <div>
            <h3>One profile, many outfits</h3>
            <p class="muted small">Save “Office”, “Wedding”, “Eid”, “Casual”.</p>
          </div>
        </div>
        <div class="card kpi">
          <div class="dot" style="background:var(--river)"></div>
          <div>
            <h3>Sylheti touch</h3>
            <p class="muted small">A refined heritage identity — modern, not crowded.</p>
          </div>
        </div>
        <div class="card kpi">
          <div class="dot" style="background:var(--accent)"></div>
          <div>
            <h3>Fast, transparent orders</h3>
            <p class="muted small">Fabric code + options + measurements summary.</p>
          </div>
        </div>
      </div>
    </section>

    <div class="section-head" style="margin-top:18px;">
      <div>
        <h2>Featured</h2>
        <p class="muted">Men’s and women’s custom tailoring — start here.</p>
      </div>
      <a class="ghost" href="#/shop">View all</a>
    </div>

    <section class="grid four">
      ${featured}
    </section>

    <div class="section-head" style="margin-top:18px;">
      <div>
        <h2>From Sylhet, for the world</h2>
        <p class="muted">Heritage-inspired craft, built for modern online ordering.</p>
      </div>
      <a class="ghost" href="#/heritage">Explore heritage</a>
    </div>

    <section class="grid two">
      <div class="card pad">
        <h3>Why DorziGhor?</h3>
        <p class="muted">We’re modernising tailoring: no shop visits, no confusion — just fabric selection, precise sizing, and doorstep delivery.</p>
        <div class="notice"><strong>Brand promise:</strong> clean process, consistent fit, transparent pricing.</div>
      </div>
      <div class="card pad">
        <h3>Ethical advantage</h3>
        <p class="muted">We can price competitively by optimising production in Bangladesh — while aiming for fair, respectful working standards and consistent quality control.</p>
        <p class="tiny muted">Tip: on your site, position this as “efficient production + skilled craft” rather than “cheap labour”.</p>
      </div>
    </section>
  `);

  $$("[data-quick]").forEach(btn => {
    btn.addEventListener("click", () => {
      const p = DATA.products.find(x => x.id === btn.dataset.quick);
      const f = DATA.fabrics[0];
      const profiles = getProfiles();
      const def = profiles.find(p => p.isDefault) || profiles[0];
      const total = p.basePrice + f.add;
      addToCart({
        productId: p.id,
        productName: p.name,
        gender: p.gender,
        fabricId: f.id,
        fabricName: f.name,
        options: {},
        measurementProfileId: def?.id || null,
        measurementProfileName: def?.name || "Not set",
        totalPrice: total
      });
    });
  });
}

function renderShop() {
  mount(`
    <div class="section-head">
      <div>
        <h2>Shop</h2>
        <p class="muted">Filter by Men, Women, or Unisex — then customise.</p>
      </div>
      <div class="filters" style="min-width:420px;">
        <select id="genderFilter" style="max-width:160px;">
          <option value="">All</option>
          <option value="Men">Men</option>
          <option value="Women">Women</option>
          <option value="Unisex">Unisex</option>
        </select>
        <input class="input" id="shopSearch" placeholder="Search e.g. blazer, kameez, suit..." />
      </div>
    </div>

    <section class="grid four" id="shopGrid">
      ${DATA.products.map(productCard).join("")}
    </section>

    <div class="notice" style="margin-top:16px;">
      <strong>Tip:</strong> Save your measurements once in <a href="#/measurements"><u>My Measurements</u></a> for faster ordering.
    </div>
  `);

  const grid = $("#shopGrid");
  const search = $("#shopSearch");
  const gender = $("#genderFilter");

  function apply() {
    const q = search.value.trim().toLowerCase();
    const g = gender.value;
    const filtered = DATA.products.filter(p => {
      const text = `${p.name} ${p.gender} ${p.tags.join(" ")}`.toLowerCase();
      const okQ = !q || text.includes(q);
      const okG = !g || p.gender === g;
      return okQ && okG;
    });
    grid.innerHTML = filtered.map(productCard).join("") || `<div class="card pad"><p class="muted">No matching items.</p></div>`;

    // rebind quick add
    $$("[data-quick]").forEach(btn => {
      btn.addEventListener("click", () => {
        const p = DATA.products.find(x => x.id === btn.dataset.quick);
        const f = DATA.fabrics[0];
        const def = (getProfiles().find(p => p.isDefault) || getProfiles()[0]);
        const total = p.basePrice + f.add;
        addToCart({
          productId: p.id,
          productName: p.name,
          gender: p.gender,
          fabricId: f.id,
          fabricName: f.name,
          options: {},
          measurementProfileId: def?.id || null,
          measurementProfileName: def?.name || "Not set",
          totalPrice: total
        });
      });
    });
  }

  search.addEventListener("input", apply);
  gender.addEventListener("change", apply);

  // initial bind
  apply();
}

function renderFabrics() {
  mount(`
    <div class="section-head">
      <div>
        <h2>Fabric Library</h2>
        <p class="muted">Choose fabric by material, tier and season.</p>
      </div>
      <a class="ghost" href="#/shop">Start an order</a>
    </div>

    <section class="card pad">
      <div class="grid two">
        <div class="stack">
          <label>Search</label>
          <input class="input" id="fabSearch" placeholder="e.g. jamdani, wool, linen..." />
        </div>
        <div class="grid two">
          <div class="stack">
            <label>Material</label>
            <select id="fabMaterial">
              <option value="">All</option>
              ${Array.from(new Set(DATA.fabrics.map(f => f.material))).map(m => `<option>${escapeHtml(m)}</option>`).join("")}
            </select>
          </div>
          <div class="stack">
            <label>Tier</label>
            <select id="fabTier">
              <option value="">All</option>
              ${Array.from(new Set(DATA.fabrics.map(f => f.tier))).map(t => `<option>${escapeHtml(t)}</option>`).join("")}
            </select>
          </div>
        </div>
      </div>
    </section>

    <section class="grid three" style="margin-top:16px;" id="fabGrid">
      ${DATA.fabrics.map(fabricCard).join("")}
    </section>
  `);

  const grid = $("#fabGrid");
  const q = $("#fabSearch");
  const mat = $("#fabMaterial");
  const tier = $("#fabTier");

  function apply() {
    const term = q.value.trim().toLowerCase();
    const m = mat.value;
    const t = tier.value;
    const filtered = DATA.fabrics.filter(f => {
      const text = `${f.id} ${f.name} ${f.material} ${f.pattern} ${f.season} ${f.tier}`.toLowerCase();
      return (!term || text.includes(term)) && (!m || f.material === m) && (!t || f.tier === t);
    });
    grid.innerHTML = filtered.map(fabricCard).join("") || `<div class="card pad"><p class="muted">No fabrics found.</p></div>`;
  }

  q.addEventListener("input", apply);
  mat.addEventListener("change", apply);
  tier.addEventListener("change", apply);
}

function renderHeritage() {
  mount(`
    <div class="section-head">
      <div>
        <h2>Sylheti Heritage</h2>
        <p class="muted">A quiet, premium homage — not loud, not busy.</p>
      </div>
      <a class="ghost" href="#/shop">Shop now</a>
    </div>

    <section class="grid two">
      <div class="card pad">
        <h3>Why “DorziGhor”?</h3>
        <p class="muted">“Dorzi” means tailor. “Ghor” means home. DorziGhor is the home of tailoring — now online.</p>
        <hr/>
        <h3>Design language</h3>
        <p class="muted">Tea-garden greens, jamdani-gold accents, and a subtle woven texture reflect Sylhet without turning the website into a “poster”.</p>
      </div>

      <div class="card pad">
        <h3>Digital tailoring revolution</h3>
        <p class="muted">We’re modernising the old norm: you don’t need to visit physical shops. Choose fabric, pick options, share measurements — we craft and deliver.</p>
        <div class="notice"><strong>Trust builder idea:</strong> add “Quality Control” page + “Tailor Sheet” previews + real customer before/after photos (later).</div>
      </div>
    </section>

    <section class="card pad" style="margin-top:16px;">
      <h3>How to communicate your cost advantage (smartly)</h3>
      <p class="muted">Instead of saying “low labour cost”, frame it as:</p>
      <ul class="muted small">
        <li><strong>Efficient production in Bangladesh</strong> + skilled craftsmanship</li>
        <li><strong>Direct-to-customer</strong> (no expensive retail shops)</li>
        <li><strong>Transparent pricing</strong> (fabric tier + tailoring)</li>
      </ul>
      <p class="tiny muted">This sounds premium and ethical — and builds trust.</p>
    </section>
  `);
}

function renderHow() {
  mount(`
    <div class="section-head">
      <div>
        <h2>How it works</h2>
        <p class="muted">Order from anywhere — we tailor in-house and deliver.</p>
      </div>
      <a class="ghost" href="#/shop">Start customising</a>
    </div>

    <section class="grid two">
      <div class="card pad">
        <h3>1) Choose garment</h3>
        <p class="muted">Men, Women, Traditional and Unisex options.</p>
        <hr/>
        <h3>2) Choose fabric</h3>
        <p class="muted">Each fabric has a code and tier pricing for transparency.</p>
        <hr/>
        <h3>3) Enter measurements</h3>
        <p class="muted">Use a saved profile or enter manually. Female-specific fields included where needed.</p>
      </div>

      <div class="card pad">
        <h3>4) Tailor & QC</h3>
        <p class="muted">Every order generates a “tailor sheet” with all selections for cutting & stitching.</p>
        <hr/>
        <h3>5) Delivery</h3>
        <p class="muted">We deliver to your door. (In a real build: tracking + status updates.)</p>
        <div class="notice" style="margin-top:14px;">
          <strong>Best practice:</strong> Add a video measurement guide + alteration policy to increase confidence.
        </div>
      </div>
    </section>
  `);
}

/* ---------- Measurements page ---------- */
function renderMeasurements() {
  const profiles = getProfiles();
  const defaultId = profiles.find(p => p.isDefault)?.id;

  mount(`
    <div class="section-head">
      <div>
        <h2>My Measurements</h2>
        <p class="muted">Save multiple profiles for men & women tailoring.</p>
      </div>
      <button class="primary" id="btnNewProfile">Add new profile</button>
    </div>

    <section class="grid two">
      <div class="card pad">
        <h3>Saved profiles</h3>
        <div class="stack" id="profileList" style="margin-top:10px;">
          ${profiles.map(p => `
            <div class="card pad" style="box-shadow:none; border-radius:14px;">
              <div class="row between">
                <div>
                  <strong>${escapeHtml(p.name)}</strong>
                  <div class="muted small">Units: ${escapeHtml(p.units)} • Updated: ${new Date(p.updatedAt).toLocaleDateString("en-GB")}</div>
                </div>
                <div class="row">
                  ${p.isDefault ? `<span class="badge">Default</span>` : `<button class="ghost" data-make-default="${p.id}">Set default</button>`}
                </div>
              </div>
              <div class="row" style="justify-content:flex-end; margin-top:10px;">
                <button class="secondary" data-edit="${p.id}">Edit</button>
                <button class="ghost" data-delete="${p.id}">Delete</button>
              </div>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="card pad" id="profileEditor">
        <h3 id="editorTitle">Create / Edit profile</h3>
        <p class="muted small">Fill what you know — update anytime.</p>
        <hr/>
        <div class="notice">
          <strong>Privacy (demo):</strong> Stored in your browser. Real DorziGhor would store securely in your account.
        </div>
        <div style="margin-top:12px;" id="editorBody">
          <p class="muted">Select a profile to edit, or click “Add new profile”.</p>
        </div>
      </div>
    </section>
  `);

  $("#btnNewProfile").addEventListener("click", () => openProfileEditor(null));

  $$("[data-make-default]").forEach(b => b.addEventListener("click", () => {
    setDefaultProfile(b.dataset.makeDefault);
    renderMeasurements();
  }));

  $$("[data-edit]").forEach(b => b.addEventListener("click", () => {
    const p = getProfiles().find(x => x.id === b.dataset.edit);
    openProfileEditor(p);
  }));

  $$("[data-delete]").forEach(b => b.addEventListener("click", () => {
    const id = b.dataset.delete;
    if (!confirm("Delete this profile?")) return;
    deleteProfile(id);
    renderMeasurements();
  }));

  const def = profiles.find(p => p.id === defaultId) || profiles[0];
  if (def) openProfileEditor(def);
}

function openProfileEditor(profileOrNull) {
  const isNew = !profileOrNull;
  const profile = profileOrNull || seedProfile("", false);

  $("#editorTitle").textContent = isNew ? "Add new profile" : `Edit: ${profile.name}`;

  $("#editorBody").innerHTML = `
    <form id="profileForm" class="stack">
      <div class="form-grid">
        <div class="stack">
          <label>Profile name *</label>
          <input class="input" name="name" required value="${escapeAttr(profile.name)}" placeholder="e.g. Wedding Outfit 2026" />
        </div>
        <div class="stack">
          <label>Units</label>
          <select name="units">
            <option value="cm" ${profile.units === "cm" ? "selected" : ""}>cm</option>
            <option value="in" ${profile.units === "in" ? "selected" : ""}>inches</option>
          </select>
        </div>
      </div>

      <hr/>
      <h3>Upper body (general)</h3>
      <div class="form-grid">
        ${field("Neck", "neck", profile)}
        ${field("Chest", "chest", profile)}
        ${field("Waist (body)", "waistBody", profile)}
        ${field("Shoulder width", "shoulder", profile)}
        ${field("Sleeve length", "sleeve", profile)}
        ${field("Bicep", "bicep", profile)}
        ${field("Wrist/Cuff", "wrist", profile)}
        ${field("Jacket length (optional)", "jacketLength", profile)}
      </div>

      <hr/>
      <h3>Women-specific (optional)</h3>
      <div class="form-grid">
        ${field("Bust", "bust", profile)}
        ${field("Underbust", "underbust", profile)}
        ${field("High hip", "highHip", profile)}
        ${field("Dress/Kameez length", "dressLength", profile)}
      </div>

      <hr/>
      <h3>Lower body</h3>
      <div class="form-grid">
        ${field("Trouser waist", "trouserWaist", profile)}
        ${field("Hip/Seat", "hip", profile)}
        ${field("Thigh", "thigh", profile)}
        ${field("Knee", "knee", profile)}
        ${field("Ankle/Hem", "ankle", profile)}
        ${field("Outseam", "outseam", profile)}
        ${field("Inseam", "inseam", profile)}
        ${field("Height (optional)", "height", profile)}
        ${field("Weight (optional)", "weight", profile)}
      </div>

      <div class="stack">
        <label>Notes / fit preference</label>
        <textarea class="input" name="notes" rows="3" placeholder="e.g. prefer relaxed shoulders, modest fit...">${escapeHtml(profile.measurements.notes || "")}</textarea>
      </div>

      <div class="row between">
        <label class="row" style="gap:10px;">
          <input type="checkbox" name="isDefault" ${profile.isDefault ? "checked" : ""}/>
          <span>Set as default</span>
        </label>
        <div class="row">
          <button class="secondary" type="button" id="btnResetEditor">Reset</button>
          <button class="primary" type="submit">${isNew ? "Save profile" : "Update profile"}</button>
        </div>
      </div>

      <p class="tiny muted">Tip: use numbers only. Units are saved per profile.</p>
    </form>
  `;

  $("#btnResetEditor").addEventListener("click", () => openProfileEditor(profileOrNull));

  $("#profileForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);

    const updated = {
      ...profile,
      name: String(fd.get("name") || "").trim(),
      units: String(fd.get("units") || "cm"),
      isDefault: !!fd.get("isDefault"),
      updatedAt: new Date().toISOString(),
      measurements: {
        ...seedMeasurements(),
        ...profile.measurements,
        height: sanitizeNumber(fd.get("height")),
        weight: sanitizeNumber(fd.get("weight")),
        neck: sanitizeNumber(fd.get("neck")),
        chest: sanitizeNumber(fd.get("chest")),
        waistBody: sanitizeNumber(fd.get("waistBody")),
        shoulder: sanitizeNumber(fd.get("shoulder")),
        sleeve: sanitizeNumber(fd.get("sleeve")),
        bicep: sanitizeNumber(fd.get("bicep")),
        wrist: sanitizeNumber(fd.get("wrist")),
        bust: sanitizeNumber(fd.get("bust")),
        underbust: sanitizeNumber(fd.get("underbust")),
        highHip: sanitizeNumber(fd.get("highHip")),
        dressLength: sanitizeNumber(fd.get("dressLength")),
        trouserWaist: sanitizeNumber(fd.get("trouserWaist")),
        hip: sanitizeNumber(fd.get("hip")),
        thigh: sanitizeNumber(fd.get("thigh")),
        knee: sanitizeNumber(fd.get("knee")),
        ankle: sanitizeNumber(fd.get("ankle")),
        outseam: sanitizeNumber(fd.get("outseam")),
        inseam: sanitizeNumber(fd.get("inseam")),
        jacketLength: sanitizeNumber(fd.get("jacketLength")),
        notes: String(fd.get("notes") || "")
      }
    };

    if (!updated.name) { alert("Profile name is required."); return; }
    upsertProfile(updated);
    renderMeasurements();
  });
}

function field(labelText, key, profile) {
  const val = profile.measurements[key] ?? "";
  return `
    <div class="stack">
      <label>${escapeHtml(labelText)}</label>
      <input class="input" name="${escapeAttr(key)}" value="${escapeAttr(val)}" inputmode="decimal" placeholder="e.g. 102" />
    </div>
  `;
}

function sanitizeNumber(v) {
  const s = String(v ?? "").trim();
  if (!s) return "";
  const cleaned = s.replace(/[^\d.]/g, "");
  const parts = cleaned.split(".");
  if (parts.length > 2) return parts[0] + "." + parts.slice(1).join("");
  return cleaned;
}

/* ---------- Customiser ---------- */
function renderCustomiser(productId) {
  const p = DATA.products.find(x => x.id === productId);
  if (!p) return renderNotFound();

  const profiles = getProfiles();
  const def = profiles.find(x => x.isDefault) || profiles[0];
  const last = loadJSON(LS_KEYS.lastCustom, null);
  const preselect = (last && last.productId === productId) ? last : null;

  const state = {
    productId: p.id,
    fabricId: preselect?.fabricId || DATA.fabrics[0].id,
    options: preselect?.options || {},
    measurementProfileId: preselect?.measurementProfileId || (def?.id || ""),
    measurementMode: "profile",
    manual: preselect?.manual || { units: def?.units || "cm", values: {} }
  };

  mount(`
    <div class="section-head">
      <div>
        <h2>${escapeHtml(p.name)}</h2>
        <p class="muted">Select fabric, style options, and add measurements.</p>
      </div>
      <a class="ghost" href="#/shop">Back to shop</a>
    </div>

    <section class="customiser">
      <div class="card pad">
        <div class="stepper">
          <span class="chip active"><strong>1</strong> Fabric</span>
          <span class="chip active"><strong>2</strong> Style</span>
          <span class="chip active"><strong>3</strong> Measurements</span>
        </div>

        <h3>1) Fabric</h3>
        <div class="grid two">
          <div class="stack">
            <label>Choose a fabric</label>
            <select id="fabricSelect">
              ${DATA.fabrics.map(f => `
                <option value="${escapeAttr(f.id)}" ${f.id === state.fabricId ? "selected" : ""}>
                  ${escapeHtml(f.name)} (${escapeHtml(f.id)}) — +${formatGBP(f.add)}
                </option>
              `).join("")}
            </select>
          </div>
          <div class="card pad" style="box-shadow:none; border-radius:14px;">
            <div id="fabricSummary" class="stack"></div>
          </div>
        </div>

        <hr/>

        <h3>2) Style options</h3>
        <div class="grid two" id="optionsGrid"></div>

        <hr/>

        <h3>3) Measurements</h3>
        <div class="card pad" style="box-shadow:none; border-radius:14px;">
          <div class="row" style="gap:10px; flex-wrap:wrap;">
            <label class="row" style="gap:10px;"><input type="radio" name="mm" value="profile" checked/> <span>Use saved profile</span></label>
            <label class="row" style="gap:10px;"><input type="radio" name="mm" value="manual"/> <span>Enter manually</span></label>
            <label class="row" style="gap:10px;"><input type="radio" name="mm" value="later"/> <span>I’ll send later</span></label>
          </div>
          <div id="measurementsArea" style="margin-top:12px;"></div>
        </div>
      </div>

      <aside class="card pad sticky">
        <h3>Order summary</h3>
        <div class="stack" id="summaryBox"></div>
        <hr/>
        <button class="primary" id="btnAddToCart">Add to cart</button>
        <button class="ghost" id="btnSaveDraft">Save draft</button>
        <p class="tiny muted">Draft saves your selections in your browser.</p>
      </aside>
    </section>
  `);

  // options
  const optionsGrid = $("#optionsGrid");
  optionsGrid.innerHTML = Object.entries(p.options).map(([group, values]) => {
    const current = state.options[group] || values[0];
    return `
      <div class="stack">
        <label>${escapeHtml(group)}</label>
        <select data-opt="${escapeAttr(group)}">
          ${values.map(v => `<option ${v === current ? "selected" : ""}>${escapeHtml(v)}</option>`).join("")}
        </select>
      </div>
    `;
  }).join("");

  $$("select[data-opt]").forEach(sel => {
    sel.addEventListener("change", () => {
      state.options[sel.dataset.opt] = sel.value;
      updateSummary();
    });
  });

  // fabric summary
  const fabricSelect = $("#fabricSelect");
  function updateFabricSummary() {
    const f = DATA.fabrics.find(x => x.id === state.fabricId);
    $("#fabricSummary").innerHTML = `
      <div class="row between">
        <strong>${escapeHtml(f.name)}</strong>
        <span class="badge">${escapeHtml(f.id)}</span>
      </div>
      <div class="muted small">${escapeHtml(f.material)} • ${escapeHtml(f.pattern)} • ${escapeHtml(f.season)}</div>
      <div class="muted small">Tier: <strong>${escapeHtml(f.tier)}</strong> • Add: <strong>${formatGBP(f.add)}</strong></div>
    `;
  }
  fabricSelect.addEventListener("change", () => {
    state.fabricId = fabricSelect.value;
    updateFabricSummary();
    updateSummary();
  });
  updateFabricSummary();

  // measurements
  const area = $("#measurementsArea");

  function manualField(label, key) {
    const val = state.manual.values[key] || "";
    return `
      <div class="stack">
        <label>${escapeHtml(label)}</label>
        <input class="input" data-mfield="${escapeAttr(key)}" value="${escapeAttr(val)}" inputmode="decimal" placeholder="e.g. 102" />
      </div>
    `;
  }

  function renderMeasurementsArea() {
    const mode = state.measurementMode;

    if (mode === "profile") {
      const profiles = getProfiles();
      area.innerHTML = `
        <div class="grid two">
          <div class="stack">
            <label>Select profile</label>
            <select id="profileSelect">
              ${profiles.map(pr => `
                <option value="${escapeAttr(pr.id)}" ${pr.id === state.measurementProfileId ? "selected" : ""}>
                  ${escapeHtml(pr.name)} ${pr.isDefault ? "(Default)" : ""} — ${escapeHtml(pr.units)}
                </option>
              `).join("")}
            </select>
          </div>
          <div class="stack">
            <label>Manage profiles</label>
            <a class="secondary" href="#/measurements">Open “My Measurements”</a>
          </div>
        </div>
        <div class="notice" style="margin-top:12px;">
          DorziGhor tip: save profiles for different outfits (Office / Wedding / Traditional).
        </div>
      `;
      $("#profileSelect")?.addEventListener("change", (e) => {
        state.measurementProfileId = e.target.value;
        updateSummary();
      });
      return;
    }

    if (mode === "later") {
      area.innerHTML = `
        <div class="notice">
          <strong>No worries.</strong> Place your order now and send measurements later.
          Your cart will show “Measurements pending”.
        </div>
      `;
      return;
    }

    // manual
    area.innerHTML = `
      <div class="grid two">
        <div class="stack">
          <label>Units</label>
          <select id="manualUnits">
            <option value="cm" ${state.manual.units === "cm" ? "selected" : ""}>cm</option>
            <option value="in" ${state.manual.units === "in" ? "selected" : ""}>inches</option>
          </select>
        </div>
        <div class="stack">
          <label>Save as profile (optional)</label>
          <input class="input" id="manualProfileName" placeholder="e.g. Women Blazer Jan 2026" />
        </div>
      </div>

      <hr/>

      <h3 style="margin:0 0 8px;">Key measurements</h3>
      <div class="form-grid">
        ${manualField("Neck", "neck")}
        ${manualField("Chest", "chest")}
        ${manualField("Waist", "waistBody")}
        ${manualField("Shoulder", "shoulder")}
        ${manualField("Sleeve", "sleeve")}
        ${manualField("Hip", "hip")}
        ${manualField("Inseam", "inseam")}
        ${manualField("Outseam", "outseam")}
      </div>

      <hr/>

      <h3 style="margin:0 0 8px;">Women-specific (optional)</h3>
      <div class="form-grid">
        ${manualField("Bust", "bust")}
        ${manualField("Underbust", "underbust")}
        ${manualField("Dress/Kameez length", "dressLength")}
        ${manualField("High hip", "highHip")}
      </div>

      <div class="stack" style="margin-top:12px;">
        <label>Notes</label>
        <textarea class="input" id="manualNotes" rows="3" placeholder="e.g. modest fit, slightly longer sleeves..."></textarea>
      </div>

      <p class="tiny muted">Enter what you know; add notes for tailoring preference.</p>
    `;

    $("#manualUnits").addEventListener("change", (e) => {
      state.manual.units = e.target.value;
      updateSummary();
    });

    $$("[data-mfield]").forEach(inp => {
      inp.addEventListener("input", () => {
        state.manual.values[inp.dataset.mfield] = sanitizeNumber(inp.value);
        updateSummary();
      });
    });

    $("#manualNotes").addEventListener("input", (e) => {
      state.manual.values.notes = e.target.value;
      updateSummary();
    });
  }

  $$("input[name='mm']").forEach(r => {
    r.addEventListener("change", () => {
      state.measurementMode = r.value;
      renderMeasurementsArea();
      updateSummary();
    });
  });

  renderMeasurementsArea();

  function calcTotal() {
    const f = DATA.fabrics.find(x => x.id === state.fabricId);
    let add = 0;
    Object.values(state.options).forEach(v => {
      const m = String(v).match(/\(\+£(\d+)\)/);
      if (m) add += Number(m[1]);
    });
    return p.basePrice + f.add + add;
  }

  function resolveMeasurementLabel() {
    if (state.measurementMode === "later") return "Measurements pending";
    if (state.measurementMode === "manual") return `Manual entry (${state.manual.units})`;
    const pr = getProfiles().find(x => x.id === state.measurementProfileId);
    return pr ? `${pr.name} (${pr.units})` : "Not set";
  }

  function updateSummary() {
    const f = DATA.fabrics.find(x => x.id === state.fabricId);
    const total = calcTotal();
    const optionsList = Object.entries(state.options)
      .map(([k, v]) => `<div class="row between"><span class="muted small">${escapeHtml(k)}</span><span class="small"><strong>${escapeHtml(v)}</strong></span></div>`)
      .join("");

    $("#summaryBox").innerHTML = `
      <div class="row between">
        <span class="muted">Garment</span>
        <strong>${escapeHtml(p.gender)}</strong>
      </div>
      <div class="row between">
        <span class="muted">Base</span>
        <strong>${formatGBP(p.basePrice)}</strong>
      </div>
      <div class="row between">
        <span class="muted">Fabric</span>
        <strong>${escapeHtml(f.name)} (+${formatGBP(f.add)})</strong>
      </div>
      <hr/>
      <div class="stack">
        <strong>Options</strong>
        ${optionsList || `<span class="muted small">No options</span>`}
      </div>
      <hr/>
      <div class="row between">
        <span class="muted">Measurements</span>
        <strong>${escapeHtml(resolveMeasurementLabel())}</strong>
      </div>
      <hr/>
      <div class="row between">
        <span class="muted">Estimated total</span>
        <strong>${formatGBP(total)}</strong>
      </div>
    `;

    $("#btnAddToCart").dataset.total = String(total);
  }

  updateSummary();

  $("#btnSaveDraft").addEventListener("click", () => {
    saveJSON(LS_KEYS.lastCustom, {
      productId: state.productId,
      fabricId: state.fabricId,
      options: state.options,
      measurementProfileId: state.measurementProfileId,
      manual: state.manual
    });
    alert("Draft saved (demo).");
  });

  $("#btnAddToCart").addEventListener("click", () => {
    const f = DATA.fabrics.find(x => x.id === state.fabricId);
    const total = calcTotal();

    let measurementProfileName = "Measurements pending";
    let measurementProfileId = null;
    let manualSnapshot = null;

    if (state.measurementMode === "profile") {
      const pr = getProfiles().find(x => x.id === state.measurementProfileId);
      measurementProfileName = pr ? pr.name : "Not set";
      measurementProfileId = pr ? pr.id : null;
    } else if (state.measurementMode === "manual") {
      measurementProfileName = `Manual (${state.manual.units})`;
      manualSnapshot = { units: state.manual.units, values: state.manual.values };

      const name = ($("#manualProfileName")?.value || "").trim();
      if (name) {
        const newProfile = seedProfile(name, false);
        newProfile.units = state.manual.units;
        newProfile.measurements = { ...seedMeasurements(), ...newProfile.measurements, ...state.manual.values };
        newProfile.updatedAt = new Date().toISOString();
        upsertProfile(newProfile);

        measurementProfileName = newProfile.name;
        measurementProfileId = newProfile.id;
      }
    }

    addToCart({
      productId: p.id,
      productName: p.name,
      gender: p.gender,
      fabricId: f.id,
      fabricName: f.name,
      options: state.options,
      measurementProfileId,
      measurementProfileName,
      manual: manualSnapshot,
      totalPrice: total
    });
  });
}

/* ---------- Not found ---------- */
function renderNotFound() {
  mount(`
    <section class="card pad">
      <h2>Page not found</h2>
      <p class="muted">That route doesn’t exist.</p>
      <a class="primary" href="#/">Go home</a>
    </section>
  `);
}

/* ---------- Cart drawer ---------- */
const cartDrawer = $("#cartDrawer");
const cartBackdrop = $("#cartBackdrop");

function openCart() { cartDrawer.classList.add("open"); cartDrawer.setAttribute("aria-hidden", "false"); renderCart(); }
function closeCart() { cartDrawer.classList.remove("open"); cartDrawer.setAttribute("aria-hidden", "true"); }
function updateCartBadge() {
  const count = getCart().reduce((sum, i) => sum + i.qty, 0);
  $("#cartCount").textContent = String(count);
}

function renderCart() {
  const cart = getCart();
  const box = $("#cartItems");

  if (!cart.length) {
    box.innerHTML = `
      <div class="card pad" style="box-shadow:none;">
        <p class="muted">Your cart is empty.</p>
        <a class="primary" href="#/shop" onclick="document.getElementById('btnCloseCart').click()">Start shopping</a>
      </div>
    `;
    $("#cartTotal").textContent = formatGBP(0);
    $("#cartSubtext").textContent = "Your custom orders";
    return;
  }

  $("#cartSubtext").textContent = `${cart.length} item(s)`;
  box.innerHTML = cart.map(i => `
    <div class="cart-item">
      <div class="top">
        <div>
          <div class="title">${escapeHtml(i.productName)}</div>
          <div class="meta">Category: ${escapeHtml(i.gender || "—")}</div>
          <div class="meta">Fabric: ${escapeHtml(i.fabricName)} (${escapeHtml(i.fabricId)})</div>
          <div class="meta">Measurements: ${escapeHtml(i.measurementProfileName || "Not set")}</div>
        </div>
        <div class="mono"><strong>${formatGBP(i.totalPrice)}</strong></div>
      </div>

      <div class="meta">
        ${Object.keys(i.options || {}).length
          ? Object.entries(i.options).map(([k,v]) => `<span class="badge">${escapeHtml(k)}: ${escapeHtml(v)}</span>`).join(" ")
          : `<span class="muted small">No style options</span>`
        }
      </div>

      <div class="row between">
        <div class="qty">
          <button class="icon-btn" data-qtyminus="${escapeAttr(i.id)}" aria-label="Decrease qty">−</button>
          <strong>${i.qty}</strong>
          <button class="icon-btn" data-qtyplus="${escapeAttr(i.id)}" aria-label="Increase qty">+</button>
        </div>
        <div class="actions">
          <button class="ghost" data-remove="${escapeAttr(i.id)}">Remove</button>
        </div>
      </div>
    </div>
  `).join("");

  $("#cartTotal").textContent = formatGBP(cartSubtotal());

  $$("[data-qtyminus]").forEach(b => b.addEventListener("click", () => updateQty(b.dataset.qtyminus, -1)));
  $$("[data-qtyplus]").forEach(b => b.addEventListener("click", () => updateQty(b.dataset.qtyplus, +1)));
  $$("[data-remove]").forEach(b => b.addEventListener("click", () => removeCartItem(b.dataset.remove)));
}

/* ---------- Utilities ---------- */
function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
function escapeAttr(str) { return escapeHtml(str).replaceAll("\n", " "); }

/* ---------- Init ---------- */
function init() {
  ensureDefaultProfile();
  updateCartBadge();
  $("#year").textContent = String(new Date().getFullYear());

  $("#btnOpenCart").addEventListener("click", openCart);
  $("#btnCloseCart").addEventListener("click", closeCart);
  cartBackdrop.addEventListener("click", closeCart);
  $("#btnCheckout").addEventListener("click", () => alert("Demo checkout complete (no payment)."));

  window.addEventListener("hashchange", route);
  route();
}
init();
