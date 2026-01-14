/* TailorGent — Starter SPA (hash routes)
   Features:
   - Shop (products) + Fabric Library
   - Customiser flow (fabric + options + measurements profile)
   - Measurement Profiles CRUD (localStorage)
   - Cart drawer with line items
*/

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const LS_KEYS = {
  profiles: "tg_measurement_profiles_v1",
  cart: "tg_cart_v1",
  lastCustom: "tg_last_custom_v1"
};

const formatGBP = (n) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(n);

const DATA = {
  products: [
    {
      id: "suit",
      name: "Custom Suit",
      basePrice: 280,
      tags: ["Formal", "Wedding", "Office"],
      options: {
        Fit: ["Slim", "Regular", "Relaxed"],
        Lapel: ["Notch", "Peak", "Shawl"],
        Vent: ["Double", "Single", "No vent"],
        Buttons: ["1", "2", "3"],
        Lining: ["Standard", "Premium (+£20)"]
      }
    },
    {
      id: "blazer",
      name: "Custom Blazer",
      basePrice: 190,
      tags: ["Smart casual", "Events"],
      options: {
        Fit: ["Slim", "Regular", "Relaxed"],
        Lapel: ["Notch", "Peak"],
        Buttons: ["1", "2"],
        Pocket: ["Flap", "Jetted", "Patch"]
      }
    },
    {
      id: "shirt",
      name: "Custom Shirt",
      basePrice: 65,
      tags: ["Everyday", "Office"],
      options: {
        Fit: ["Slim", "Regular", "Relaxed"],
        Collar: ["Classic", "Cutaway", "Mandarin"],
        Cuff: ["Single", "Double (French) (+£10)"],
        Placket: ["Standard", "Hidden"]
      }
    },
    {
      id: "trouser",
      name: "Custom Trousers",
      basePrice: 85,
      tags: ["Office", "Smart"],
      options: {
        Fit: ["Slim", "Regular", "Relaxed"],
        Pleats: ["None", "Single", "Double"],
        Hem: ["Standard", "Cuffed"],
        Waistband: ["Standard", "Side adjusters (+£15)"]
      }
    }
  ],
  fabrics: [
    { id: "WN204", name: "Navy Wool", material: "Wool", season: "All-season", tier: "Premium", add: 40, pattern: "Solid" },
    { id: "GH112", name: "Grey Herringbone", material: "Wool", season: "Winter", tier: "Premium", add: 55, pattern: "Herringbone" },
    { id: "BT305", name: "Black Linen", material: "Linen", season: "Summer", tier: "Standard", add: 20, pattern: "Solid" },
    { id: "CN220", name: "Charcoal Twill", material: "Wool", season: "All-season", tier: "Luxury", add: 85, pattern: "Twill" },
    { id: "OC110", name: "Oxford Cotton Blue", material: "Cotton", season: "All-season", tier: "Standard", add: 12, pattern: "Oxford" },
    { id: "LN510", name: "Light Beige Linen", material: "Linen", season: "Summer", tier: "Premium", add: 35, pattern: "Solid" },
  ]
};

/* ---------------------- storage helpers ---------------------- */
function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

/* ---------------------- measurement profiles ---------------------- */
function getProfiles() {
  return loadJSON(LS_KEYS.profiles, []);
}
function setProfiles(profiles) {
  saveJSON(LS_KEYS.profiles, profiles);
}
function ensureDefaultProfile() {
  const profiles = getProfiles();
  if (profiles.length === 0) {
    const seed = {
      id: crypto.randomUUID(),
      name: "My Default Profile",
      units: "cm",
      isDefault: true,
      updatedAt: new Date().toISOString(),
      measurements: {
        height: "", weight: "",
        neck: "", chest: "", waistBody: "", shoulder: "", sleeve: "", bicep: "", wrist: "",
        trouserWaist: "", hip: "", thigh: "", knee: "", ankle: "", outseam: "", inseam: "",
        jacketLength: "", notes: ""
      }
    };
    setProfiles([seed]);
  } else if (!profiles.some(p => p.isDefault)) {
    profiles[0].isDefault = true;
    setProfiles(profiles);
  }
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
  // keep only one default
  if (profile.isDefault) {
    for (const p of profiles) if (p.id !== profile.id) p.isDefault = false;
  }
  setProfiles(profiles);
}
function deleteProfile(id) {
  const profiles = getProfiles().filter(p => p.id !== id);
  if (profiles.length && !profiles.some(p => p.isDefault)) profiles[0].isDefault = true;
  setProfiles(profiles);
}

/* ---------------------- cart ---------------------- */
function getCart() {
  return loadJSON(LS_KEYS.cart, []);
}
function setCart(cart) {
  saveJSON(LS_KEYS.cart, cart);
  updateCartBadge();
}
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
  const cart = getCart();
  return cart.reduce((sum, i) => sum + (i.totalPrice * i.qty), 0);
}

/* ---------------------- routing ---------------------- */
function route() {
  const hash = location.hash || "#/";
  const path = hash.replace("#", "");
  highlightNav(path);

  if (path === "/") renderHome();
  else if (path === "/shop") renderShop();
  else if (path.startsWith("/customise/")) {
    const id = path.split("/")[2];
    renderCustomiser(id);
  }
  else if (path === "/fabrics") renderFabrics();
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
    "/how": "#/how",
    "/measurements": "#/measurements"
  };
  const key = Object.keys(map).find(k => path === k) || Object.keys(map).find(k => path.startsWith(k + "/"));
  const href = map[key];
  const el = $$("[data-nav]").find(a => a.getAttribute("href") === href);
  if (el) el.classList.add("active");
}

/* ---------------------- render helpers ---------------------- */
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
            <h3>${p.name}</h3>
            <p class="muted small">From <strong>${formatGBP(p.basePrice)}</strong></p>
          </div>
          <span class="badge">Custom</span>
        </div>
        <div class="tagrow" style="margin:10px 0 12px;">
          ${p.tags.map(t => `<span class="tag">${t}</span>`).join("")}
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
          <h3>${f.name}</h3>
          <span class="badge">${f.id}</span>
        </div>
        <div class="fab-meta">
          <span>${meta}</span>
          <span>Tier: <strong>${f.tier}</strong></span>
          <span>Add: <strong>${formatGBP(f.add)}</strong></span>
        </div>
        <div class="row" style="margin-top:10px; justify-content:space-between;">
          <span class="muted small">Best for: ${f.material === "Linen" ? "Summer" : "All-year"} </span>
          <a class="ghost" href="#/shop">Use in order</a>
        </div>
      </div>
    </article>
  `;
}

/* ---------------------- pages ---------------------- */
function renderHome() {
  const featured = DATA.products.slice(0, 4).map(productCard).join("");
  mount(`
    <section class="hero">
      <div class="hero-left">
        <div class="overlay">
          <div>
            <div class="eyebrow"><span class="pill">New</span> Made-to-measure online</div>
            <h1>Tailored for you.<br/>Fabric you choose.</h1>
            <p>Pick a garment, browse fabrics, enter measurements (or save a profile). We stitch, quality check, and deliver.</p>
            <div class="hero-actions">
              <a class="primary" href="#/shop">Start customising</a>
              <a class="secondary" href="#/fabrics">Browse fabrics</a>
              <a class="ghost" href="#/measurements">Save measurements</a>
            </div>
          </div>
          <div class="steps">
            <div class="step">
              <strong>1) Choose style</strong>
              <small>Suit, blazer, shirt, trousers.</small>
            </div>
            <div class="step">
              <strong>2) Select fabric</strong>
              <small>Filter by material, tier & season.</small>
            </div>
            <div class="step">
              <strong>3) Add measurements</strong>
              <small>Save a profile for future orders.</small>
            </div>
          </div>
        </div>
      </div>

      <div class="hero-right">
        <div class="card kpi">
          <div class="dot"></div>
          <div>
            <h3>Measurement profiles</h3>
            <p class="muted small">Store multiple fits: “Office”, “Wedding”, “Casual”.</p>
          </div>
        </div>
        <div class="card kpi">
          <div class="dot" style="background:var(--accent)"></div>
          <div>
            <h3>Clear order summary</h3>
            <p class="muted small">Fabric code + options + measurements shown before checkout.</p>
          </div>
        </div>
        <div class="card kpi">
          <div class="dot" style="background:#333"></div>
          <div>
            <h3>Tailor sheet (admin)</h3>
            <p class="muted small">Print-ready layout for cutting & sewing.</p>
          </div>
        </div>
      </div>
    </section>

    <div class="section-head" style="margin-top:18px;">
      <div>
        <h2>Featured garments</h2>
        <p class="muted">Start with a garment and customise everything.</p>
      </div>
      <a class="ghost" href="#/shop">View all</a>
    </div>

    <section class="grid four">
      ${featured}
    </section>

    <div class="section-head" style="margin-top:18px;">
      <div>
        <h2>Fabric spotlight</h2>
        <p class="muted">Premium picks for the season.</p>
      </div>
      <a class="ghost" href="#/fabrics">Open library</a>
    </div>

    <section class="grid three">
      ${DATA.fabrics.slice(0, 3).map(fabricCard).join("")}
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
        <p class="muted">Choose a garment to start customising.</p>
      </div>
      <div class="filters" style="min-width:260px;">
        <input class="input" id="shopSearch" placeholder="Search garments..." />
      </div>
    </div>

    <section class="grid four" id="shopGrid">
      ${DATA.products.map(productCard).join("")}
    </section>

    <div class="notice" style="margin-top:16px;">
      <strong>Tip:</strong> Save your measurements once in <a href="#/measurements"><u>My Measurements</u></a> for faster checkout.
    </div>
  `);

  const grid = $("#shopGrid");
  const search = $("#shopSearch");

  search.addEventListener("input", () => {
    const q = search.value.trim().toLowerCase();
    const filtered = DATA.products.filter(p => p.name.toLowerCase().includes(q) || p.tags.some(t => t.toLowerCase().includes(q)));
    grid.innerHTML = filtered.map(productCard).join("") || `<div class="card pad"><p class="muted">No matching garments.</p></div>`;
  });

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

function renderFabrics() {
  mount(`
    <div class="section-head">
      <div>
        <h2>Fabric Library</h2>
        <p class="muted">Filter fabrics by material, pattern, tier and season.</p>
      </div>
      <a class="ghost" href="#/shop">Start an order</a>
    </div>

    <section class="card pad">
      <div class="grid two">
        <div class="stack">
          <label>Search</label>
          <input class="input" id="fabSearch" placeholder="e.g. navy, linen, herringbone..." />
        </div>
        <div class="grid two">
          <div class="stack">
            <label>Material</label>
            <select id="fabMaterial">
              <option value="">All</option>
              ${Array.from(new Set(DATA.fabrics.map(f => f.material))).map(m => `<option>${m}</option>`).join("")}
            </select>
          </div>
          <div class="stack">
            <label>Tier</label>
            <select id="fabTier">
              <option value="">All</option>
              ${Array.from(new Set(DATA.fabrics.map(f => f.tier))).map(t => `<option>${t}</option>`).join("")}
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
      const okTerm = !term || text.includes(term);
      const okMat = !m || f.material === m;
      const okTier = !t || f.tier === t;
      return okTerm && okMat && okTier;
    });
    grid.innerHTML = filtered.map(fabricCard).join("") || `<div class="card pad"><p class="muted">No fabrics found.</p></div>`;
  }

  q.addEventListener("input", apply);
  mat.addEventListener("change", apply);
  tier.addEventListener("change", apply);
}

function renderHow() {
  mount(`
    <div class="section-head">
      <div>
        <h2>How it works</h2>
        <p class="muted">Simple steps — from choosing fabric to delivery.</p>
      </div>
      <a class="ghost" href="#/shop">Start customising</a>
    </div>

    <section class="grid two">
      <div class="card pad">
        <h3>1) Choose garment</h3>
        <p class="muted">Pick suit, blazer, shirt or trousers and select your style options.</p>
        <hr/>
        <h3>2) Choose fabric</h3>
        <p class="muted">Use our fabric library. Each fabric has a code and tier pricing.</p>
        <hr/>
        <h3>3) Add measurements</h3>
        <p class="muted">Enter once and save as a profile. Reuse anytime for future orders.</p>
      </div>

      <div class="card pad">
        <h3>4) We tailor & quality check</h3>
        <p class="muted">Your order generates a “tailor sheet” with all details for cutting & sewing.</p>
        <hr/>
        <h3>5) Delivery & alterations</h3>
        <p class="muted">We deliver. If you need minor adjustments, contact us with your order number (demo).</p>

        <div class="notice" style="margin-top:14px;">
          <strong>Measurements tip:</strong> Don’t guess. Use a soft tape measure and follow the guide on the measurements page.
        </div>
      </div>
    </section>
  `);
}

function renderMeasurements() {
  const profiles = getProfiles();
  const defaultId = profiles.find(p => p.isDefault)?.id;

  mount(`
    <div class="section-head">
      <div>
        <h2>My Measurements</h2>
        <p class="muted">Save multiple profiles. Choose one during customising.</p>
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
                  <div class="muted small">Units: ${p.units} • Updated: ${new Date(p.updatedAt).toLocaleDateString("en-GB")}</div>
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
        <p class="muted small">Fill what you know. You can update later.</p>
        <hr/>
        <div class="notice">
          <strong>Privacy:</strong> Profiles are stored securely in your browser for this demo. In a real build, this is stored in your user account database.
        </div>
        <div style="margin-top:12px;" id="editorBody">
          <p class="muted">Select a profile to edit, or click “Add new profile”.</p>
        </div>
      </div>
    </section>
  `);

  // bindings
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
    const ok = confirm("Delete this profile?");
    if (!ok) return;
    deleteProfile(id);
    renderMeasurements();
  }));

  // If no edit yet, open default profile
  const def = profiles.find(p => p.id === defaultId) || profiles[0];
  if (def) openProfileEditor(def);
}

function openProfileEditor(profileOrNull) {
  const isNew = !profileOrNull;
  const profile = profileOrNull || {
    id: crypto.randomUUID(),
    name: "",
    units: "cm",
    isDefault: false,
    updatedAt: new Date().toISOString(),
    measurements: {
      height: "", weight: "",
      neck: "", chest: "", waistBody: "", shoulder: "", sleeve: "", bicep: "", wrist: "",
      trouserWaist: "", hip: "", thigh: "", knee: "", ankle: "", outseam: "", inseam: "",
      jacketLength: "", notes: ""
    }
  };

  $("#editorTitle").textContent = isNew ? "Add new profile" : `Edit: ${profile.name}`;
  $("#editorBody").innerHTML = `
    <form id="profileForm" class="stack">
      <div class="form-grid">
        <div class="stack">
          <label>Profile name *</label>
          <input class="input" name="name" required value="${escapeAttr(profile.name)}" placeholder="e.g. Wedding Suit 2026" />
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

      <h3>Upper body</h3>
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
        <textarea class="input" name="notes" rows="3" placeholder="e.g. I prefer a relaxed fit around shoulders...">${escapeHtml(profile.measurements.notes || "")}</textarea>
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

      <p class="tiny muted">Tip: enter numbers only. Units are saved per profile.</p>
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

    if (!updated.name) {
      alert("Profile name is required.");
      return;
    }

    upsertProfile(updated);
    renderMeasurements();
  });
}

function field(labelText, key, profile) {
  const val = profile.measurements[key] ?? "";
  return `
    <div class="stack">
      <label>${labelText}</label>
      <input class="input" name="${key}" value="${escapeAttr(val)}" inputmode="decimal" placeholder="e.g. 102" />
    </div>
  `;
}

function sanitizeNumber(v) {
  const s = String(v ?? "").trim();
  if (!s) return "";
  // allow decimals
  const cleaned = s.replace(/[^\d.]/g, "");
  // avoid multiple dots
  const parts = cleaned.split(".");
  if (parts.length > 2) return parts[0] + "." + parts.slice(1).join("");
  return cleaned;
}

function renderCustomiser(productId) {
  const p = DATA.products.find(x => x.id === productId);
  if (!p) return renderNotFound();

  const profiles = getProfiles();
  const def = profiles.find(x => x.isDefault) || profiles[0];

  const last = loadJSON(LS_KEYS.lastCustom, null);
  const preselect = (last && last.productId === productId) ? last : null;

  // State
  const state = {
    productId: p.id,
    fabricId: preselect?.fabricId || DATA.fabrics[0].id,
    options: preselect?.options || {},
    measurementProfileId: preselect?.measurementProfileId || (def?.id || ""),
    measurementMode: "profile", // profile | manual | later
    manual: preselect?.manual || {
      units: def?.units || "cm",
      values: {}
    }
  };

  mount(`
    <div class="section-head">
      <div>
        <h2>${p.name}</h2>
        <p class="muted">Select fabric, style options, and add measurements.</p>
      </div>
      <a class="ghost" href="#/shop">Back to shop</a>
    </div>

    <section class="customiser">
      <div class="card pad">
        <div class="stepper">
          <span class="chip active"><strong>1</strong> Select fabric</span>
          <span class="chip active"><strong>2</strong> Choose style</span>
          <span class="chip active"><strong>3</strong> Measurements</span>
        </div>

        <h3>1) Fabric</h3>
        <div class="grid two">
          <div class="stack">
            <label>Choose a fabric</label>
            <select id="fabricSelect">
              ${DATA.fabrics.map(f => `
                <option value="${f.id}" ${f.id === state.fabricId ? "selected" : ""}>
                  ${f.name} (${f.id}) — +${formatGBP(f.add)}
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
        <p class="tiny muted">Draft saves your current selections in your browser.</p>
      </aside>
    </section>
  `);

  // Render options
  const optionsGrid = $("#optionsGrid");
  optionsGrid.innerHTML = Object.entries(p.options).map(([group, values]) => {
    const current = state.options[group] || values[0];
    return `
      <div class="stack">
        <label>${group}</label>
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

  // Fabric summary
  const fabricSelect = $("#fabricSelect");
  function updateFabricSummary() {
    const f = DATA.fabrics.find(x => x.id === state.fabricId);
    $("#fabricSummary").innerHTML = `
      <div class="row between">
        <strong>${f.name}</strong>
        <span class="badge">${f.id}</span>
      </div>
      <div class="muted small">${f.material} • ${f.pattern} • ${f.season}</div>
      <div class="muted small">Tier: <strong>${f.tier}</strong> • Add: <strong>${formatGBP(f.add)}</strong></div>
    `;
  }
  fabricSelect.addEventListener("change", () => {
    state.fabricId = fabricSelect.value;
    updateFabricSummary();
    updateSummary();
  });
  updateFabricSummary();

  // Measurements area
  const area = $("#measurementsArea");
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
                <option value="${pr.id}" ${pr.id === state.measurementProfileId ? "selected" : ""}>
                  ${escapeHtml(pr.name)} ${pr.isDefault ? "(Default)" : ""} — ${pr.units}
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
          Using your saved profile speeds up checkout and keeps sizes consistent.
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
          <strong>No problem.</strong> Place the order now and send measurements later via your account or WhatsApp (real build).
          For this demo, the cart will mark “Measurements pending”.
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
          <input class="input" id="manualProfileName" placeholder="e.g. Shirt Fit Jan 2026" />
        </div>
      </div>

      <div class="form-grid" style="margin-top:12px;">
        ${manualField("Neck", "neck")}
        ${manualField("Chest", "chest")}
        ${manualField("Waist", "waistBody")}
        ${manualField("Shoulder", "shoulder")}
        ${manualField("Sleeve", "sleeve")}
        ${manualField("Trouser waist", "trouserWaist")}
        ${manualField("Hip", "hip")}
        ${manualField("Inseam", "inseam")}
      </div>

      <div class="stack" style="margin-top:12px;">
        <label>Notes</label>
        <textarea class="input" id="manualNotes" rows="3" placeholder="e.g. prefer slim fit, slightly longer sleeves"></textarea>
      </div>

      <p class="tiny muted">You can enter only the key measurements and add notes.</p>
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

  function manualField(labelText, key) {
    const val = state.manual.values[key] || "";
    return `
      <div class="stack">
        <label>${labelText}</label>
        <input class="input" data-mfield="${key}" value="${escapeAttr(val)}" inputmode="decimal" placeholder="e.g. 102" />
      </div>
    `;
  }

  $$("input[name='mm']").forEach(r => {
    r.addEventListener("change", () => {
      state.measurementMode = r.value;
      renderMeasurementsArea();
      updateSummary();
    });
  });

  renderMeasurementsArea();

  // Summary calc
  function calcTotal() {
    const f = DATA.fabrics.find(x => x.id === state.fabricId);
    let add = 0;
    // simple upcharges parsing
    Object.values(state.options).forEach(v => {
      const m = String(v).match(/\(\+£(\d+)\)/);
      if (m) add += Number(m[1]);
    });
    return p.basePrice + f.add + add;
  }

  function resolveMeasurementLabel() {
    if (state.measurementMode === "later") return "Measurements pending";
    if (state.measurementMode === "manual") return `Manual entry (${state.manual.units})`;
    const profiles = getProfiles();
    const pr = profiles.find(x => x.id === state.measurementProfileId);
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
      manualSnapshot = {
        units: state.manual.units,
        values: state.manual.values
      };

      const name = ($("#manualProfileName")?.value || "").trim();
      if (name) {
        // save manual as a profile automatically (optional)
        const newProfile = {
          id: crypto.randomUUID(),
          name,
          units: state.manual.units,
          isDefault: false,
          updatedAt: new Date().toISOString(),
          measurements: {
            height: "", weight: "",
            neck: state.manual.values.neck || "",
            chest: state.manual.values.chest || "",
            waistBody: state.manual.values.waistBody || "",
            shoulder: state.manual.values.shoulder || "",
            sleeve: state.manual.values.sleeve || "",
            bicep: "", wrist: "",
            trouserWaist: state.manual.values.trouserWaist || "",
            hip: state.manual.values.hip || "",
            thigh: "", knee: "", ankle: "",
            outseam: "", inseam: state.manual.values.inseam || "",
            jacketLength: "",
            notes: state.manual.values.notes || ""
          }
        };
        upsertProfile(newProfile);
        measurementProfileName = newProfile.name;
        measurementProfileId = newProfile.id;
      }
    }

    addToCart({
      productId: p.id,
      productName: p.name,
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

function renderNotFound() {
  mount(`
    <section class="card pad">
      <h2>Page not found</h2>
      <p class="muted">That route doesn’t exist.</p>
      <a class="primary" href="#/">Go home</a>
    </section>
  `);
}

/* ---------------------- cart drawer UI ---------------------- */
const cartDrawer = $("#cartDrawer");
const cartBackdrop = $("#cartBackdrop");

function openCart() {
  cartDrawer.classList.add("open");
  cartDrawer.setAttribute("aria-hidden", "false");
  renderCart();
}
function closeCart() {
  cartDrawer.classList.remove("open");
  cartDrawer.setAttribute("aria-hidden", "true");
}
function updateCartBadge() {
  const cart = getCart();
  const count = cart.reduce((sum, i) => sum + i.qty, 0);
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
          <button class="icon-btn" data-qtyminus="${i.id}" aria-label="Decrease qty">−</button>
          <strong>${i.qty}</strong>
          <button class="icon-btn" data-qtyplus="${i.id}" aria-label="Increase qty">+</button>
        </div>
        <div class="actions">
          <button class="ghost" data-remove="${i.id}">Remove</button>
        </div>
      </div>
    </div>
  `).join("");

  $("#cartTotal").textContent = formatGBP(cartSubtotal());

  $$("[data-qtyminus]").forEach(b => b.addEventListener("click", () => updateQty(b.dataset.qtyminus, -1)));
  $$("[data-qtyplus]").forEach(b => b.addEventListener("click", () => updateQty(b.dataset.qtyplus, +1)));
  $$("[data-remove]").forEach(b => b.addEventListener("click", () => removeCartItem(b.dataset.remove)));
}

/* ---------------------- utilities ---------------------- */
function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
function escapeAttr(str) {
  return escapeHtml(str).replaceAll("\n", " ");
}

/* ---------------------- init ---------------------- */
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
