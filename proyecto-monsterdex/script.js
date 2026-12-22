/* ============================================================
   Bestiario MH 5.5e — lógica completa y corregida
   ============================================================ */

const STORAGE_KEY = "mh_bestiary_v1";

let monsters = [];
let currentId = null;
let editMode = false;

/* ---------- Utilidades ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const uid = () => "m_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const deepClone = (obj) => JSON.parse(JSON.stringify(obj));

function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2200);
}
function escapeAttr(v) { return String(v ?? "").replace(/"/g, "&quot;"); }
function escapeHtml(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/* ---------- CR ---------- */
function parseCR(v) {
  if (v === null || v === undefined || v === "") return NaN;
  if (typeof v === "number") return v;
  const s = String(v).trim();
  if (!s) return NaN;
  if (s.includes("/")) {
    const [a, b] = s.split("/");
    const na = parseFloat(a), nb = parseFloat(b);
    if (isNaN(na) || isNaN(nb) || nb === 0) return NaN;
    return na / nb;
  }
  return parseFloat(s);
}
function formatCR(v) {
  const n = parseCR(v);
  if (isNaN(n)) return "?";
  if (Math.abs(n - 0.125) < 1e-6) return "1/8";
  if (Math.abs(n - 0.25) < 1e-6) return "1/4";
  if (Math.abs(n - 0.5) < 1e-6) return "1/2";
  if (Number.isInteger(n)) return String(n);
  return String(n);
}
function crOptions() {
  return ["0", "1/8", "1/4", "1/2", ...Array.from({ length: 30 }, (_, i) => String(i + 1))];
}

/* ---------- Iconos ---------- */
const ICONS = {
  stats: '<svg class="icon" viewBox="0 0 24 24"><path fill="currentColor" d="M4 19h4V5H4v14Zm6 0h4V9h-4v10Zm6 0h4V3h-4v16Z"/></svg>',
  abilities: '<svg class="icon" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8Zm-1-13h2v6h-2Zm0 8h2v2h-2Z"/></svg>',
  traits: '<svg class="icon" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2 9.1 8.9 2 9.6l5.5 4.7L5.8 21 12 17.3 18.2 21l-1.7-6.7L22 9.6l-7.1-.7L12 2Z"/></svg>',
  actions: '<svg class="icon" viewBox="0 0 24 24"><path fill="currentColor" d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/></svg>',
  bonus: '<svg class="icon" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 15h-2v-2h2Zm0-4h-2V7h2Z"/></svg>',
  legendary: '<svg class="icon" viewBox="0 0 24 24"><path fill="currentColor" d="m12 2 2.4 6.9L21 9l-5 4.4L17.5 21 12 17.3 6.5 21 8 13.4 3 9l6.6-.1L12 2Z"/></svg>',
  reaction: '<svg class="icon" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2 3 7v10l9 5 9-5V7l-9-5Zm0 2.3 6.5 3.6L12 11.5 5.5 7.9 12 4.3Z"/></svg>',
  desc: '<svg class="icon" viewBox="0 0 24 24"><path fill="currentColor" d="M4 4h16v2H4Zm0 4h16v2H4Zm0 4h10v2H4Zm0 4h16v2H4Z"/></svg>',
  materials: '<svg class="icon" viewBox="0 0 24 24"><path fill="currentColor" d="M12 3 3 8l9 5 9-5-9-5Zm0 9L3 7v8l9 5 9-5V7l-9 5Z"/></svg>',
  edit: '<svg class="icon" viewBox="0 0 24 24"><path fill="currentColor" d="M3 17.3V21h3.7l10.9-10.9-3.7-3.7L3 17.3ZM20.7 7.3a1 1 0 0 0 0-1.4l-2.6-2.6a1 1 0 0 0-1.4 0l-2 2 3.7 3.7 2.3-1.7Z"/></svg>',
  save: '<svg class="icon" viewBox="0 0 24 24"><path fill="currentColor" d="M17 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7l-4-4Zm-5 16a3 3 0 1 1 3-3 3 3 0 0 1-3 3Zm3-10H5V5h10Z"/></svg>',
  cancel: '<svg class="icon" viewBox="0 0 24 24"><path fill="currentColor" d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12 19 6.4Z"/></svg>',
  trash: '<svg class="icon" viewBox="0 0 24 24"><path fill="currentColor" d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12Zm3-9h2v8H9Zm4 0h2v8h-2Zm2.5-6-1-1h-5l-1 1H5v2h14V4Z"/></svg>',
  download: '<svg class="icon" viewBox="0 0 24 24"><path fill="currentColor" d="M5 20h14v-2H5v2Zm7-18v10.6l3.3-3.3 1.4 1.4L12 17.8l-4.7-7.1 1.4-1.4L11 14.6V2h1Z"/></svg>',
  img: '<svg class="icon" viewBox="0 0 24 24"><path fill="currentColor" d="M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2ZM8.5 13.5l2.5 3 3.5-4.5 4.5 6H5l3.5-4.5Z"/></svg>',
  cube: '<svg class="icon" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2 3 7v10l9 5 9-5V7l-9-5Zm0 2.3 6.5 3.6L12 11.5 5.5 7.9 12 4.3ZM5 9.4l6 3.3v6.6l-6-3.3V9.4Zm8 9.9v-6.6l6-3.3v6.6l-6 3.3Z"/></svg>'
};

/* ---------- Iconos de elementos ---------- */
const ELEMENT_SVG = {
  fuego: '<svg class="el-svg" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2c1 3 4 5 4 9a4 4 0 1 1-8 0c0-1 .5-2 1-2.5C8 10 7 11 7 13a5 5 0 0 0 10 0c0-2-1-3.5-2-5-1 1-1.5 2-1.5 3C13 9 12 5 12 2Z"/></svg>',
  agua: '<svg class="el-svg" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2s6 6.5 6 11a6 6 0 1 1-12 0c0-4.5 6-11 6-11Zm0 17a3 3 0 0 0 3-3c0-1.5-1.5-3.5-3-5.5C10.5 12.5 9 14.5 9 16a3 3 0 0 0 3 3Z"/></svg>',
  rayo: '<svg class="el-svg" viewBox="0 0 24 24"><path fill="currentColor" d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/></svg>',
  hielo: '<svg class="el-svg" viewBox="0 0 24 24"><path fill="currentColor" d="M11 2h2v4.2l2.4-1.4 1 1.7L12 9l-4.4-2.5 1-1.7L11 6.2V2Zm0 20v-4.2l-2.4 1.4-1-1.7L12 15l4.4 2.5-1 1.7L13 17.8V22h-2ZM2 11h4.2l-1.4-2.4 1.7-1L9 12l-2.5 4.4-1.7-1L6.2 13H2v-2Zm20 0h-4.2l1.4-2.4-1.7-1L15 12l2.5 4.4 1.7-1-1.4-2.4H22v-2Z"/></svg>',
  dragon: '<svg class="el-svg" viewBox="0 0 24 24"><path fill="currentColor" d="M3 14c3 0 5-2 6-5 1 3 3 5 6 5 2 0 4-1 6-2-1 4-4 7-9 7-4 0-7-2-9-5Zm14-9 3 1-1 3-2-2-1 3-2-2 1-4 2 1Z"/></svg>',
  veneno: '<svg class="el-svg" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2c2 3 5 5 5 9a5 5 0 1 1-10 0c0-4 3-6 5-9Zm-2 16h4v2a2 2 0 0 1-4 0v-2Z"/></svg>',
  sueno: '<svg class="el-svg" viewBox="0 0 24 24"><path fill="currentColor" d="M13 3a8 8 0 1 0 8 8 6 6 0 0 1-8-8Zm-3 5h6v2H10V8Z"/></svg>',
  paralisis: '<svg class="el-svg" viewBox="0 0 24 24"><path fill="currentColor" d="M7 3h2v6H7V3Zm8 0h2v6h-2V3ZM5 11h14v2H5v-2Zm2 4h2v6H7v-6Zm8 0h2v6h-2v-6Z"/></svg>',
  aturdimiento: '<svg class="el-svg" viewBox="0 0 24 24"><path fill="currentColor" d="M12 3a9 9 0 1 0 9 9 9 9 0 0 0-9-9Zm0 4 2 4h4l-3 2 1 4-4-2-4 2 1-4-3-2h4l2-4Z"/></svg>',
  explosion: '<svg class="el-svg" viewBox="0 0 24 24"><path fill="currentColor" d="m12 2 2 5 4-2-2 4 6 3-6 2 2 4-4-2-2 5-2-5-4 2 2-4-6-2 6-3-2-4 4 2 2-5Z"/></svg>',
  plaga: '<svg class="el-svg" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2c1 3 4 4 4 8a4 4 0 0 1-8 0c0-4 3-5 4-8Zm-6 10 4 2-4 2v-4Zm12 0v4l-4-2 4-2Z"/></svg>',
  default: '<svg class="el-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v6M12 15h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
};

function normalizeElementKey(s) {
  return String(s || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "_");
}

function renderElementChips(text) {
  const raw = String(text || "").trim();
  if (!raw) return "—";
  const parts = raw.split(/[,;\/]+/).map(p => p.trim()).filter(Boolean);
  if (!parts.length) return "—";

  const aliases = {
    "fuego_plaga": "plaga",
    "draconico": "dragon",
    "dragonico": "dragon",
    "electrico": "rayo"
  };

  return parts.map(part => {
    const key = normalizeElementKey(part);
    const k = aliases[key] || key;
    const svg = ELEMENT_SVG[k] || ELEMENT_SVG.default;
    return `<span class="el-chip">${svg}<span class="el-name">${escapeHtml(part)}</span></span>`;
  }).join("");
}

/* ---------- Persistencia ---------- */
function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        monsters = parsed.map(m => normalizeMonster(deepClone(m)));
      }
    }
  } catch (e) {
    console.warn("Error cargando storage", e);
    monsters = [];
  }
  if (!Array.isArray(monsters)) monsters = [];
  saveToStorage();
}
function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(monsters));
}

/* ---------- Modelo ---------- */
function emptyMonster() {
  return {
    id: uid(),
    name: "",
    image: "",
    listImage: "",
    type: "",
    ac: { value: 15, note: "" },
    hp: { value: 68, formula: "" },
    speed: { walk: "", swim: "", fly: "", climb: "", burrow: "" },
    abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    immunities: "",
    resistances: "",
    weaknesses: "",
    senses: "",
    cr: "1",
    xp: 200,
    prof: 2,
    traits: [],
    actions: [],
    bonusActions: [],
    legendaryActions: [],
    reactions: [],
    description: "",
    materials: [],
    stlUrl: ""
  };
}

function normalizeMonster(m) {
  const base = emptyMonster();
  const out = { ...base };

  for (const k of Object.keys(base)) {
    if (k === "ac" || k === "hp" || k === "speed" || k === "abilities") continue;
    if (k === "traits" || k === "actions" || k === "bonusActions" ||
        k === "legendaryActions" || k === "reactions" || k === "materials") continue;
    if (m && m[k] !== undefined) out[k] = m[k];
  }

  out.ac = { ...base.ac, ...((m && m.ac) || {}) };
  out.hp = { ...base.hp, ...((m && m.hp) || {}) };
  out.speed = { ...base.speed, ...((m && m.speed) || {}) };
  out.abilities = { ...base.abilities, ...((m && m.abilities) || {}) };

  if (out.listImage === undefined) out.listImage = "";
  if (out.resistances === undefined) out.resistances = "";
  if (out.weaknesses === undefined) out.weaknesses = "";
  if (out.stlUrl === undefined) out.stlUrl = "";

  out.traits = Array.isArray(m && m.traits) ? m.traits.map(t => ({ ...t })) : [];
  out.actions = Array.isArray(m && m.actions) ? m.actions.map(a => normalizeAction(a)) : [];
  out.bonusActions = Array.isArray(m && m.bonusActions) ? m.bonusActions.map(a => normalizeAction(a)) : [];
  out.legendaryActions = Array.isArray(m && m.legendaryActions) ? m.legendaryActions.map(a => normalizeAction(a)) : [];
  out.reactions = Array.isArray(m && m.reactions) ? m.reactions.map(a => normalizeAction(a)) : [];

  out.materials = Array.isArray(m && m.materials)
    ? m.materials.map(mat => {
        const nm = { ...mat };
        nm.id = nm.id || uid();
        nm.slots = nm.slots ? { ...nm.slots } : { armor: false, weapon: false, other: false };
        if (nm.effect !== undefined || nm.effectType !== undefined) {
          const oldEffect = nm.effect || "";
          const oldType = nm.effectType || "none";
          if (nm.effectArmor === undefined) nm.effectArmor = oldType === "armor" ? oldEffect : "";
          if (nm.effectWeapon === undefined) nm.effectWeapon = oldType === "weapon" ? oldEffect : "";
          if (nm.effectOther === undefined) nm.effectOther = oldType === "other" ? oldEffect : "";
          delete nm.effect;
          delete nm.effectType;
        }
        if (nm.effectArmor === undefined) nm.effectArmor = "";
        if (nm.effectWeapon === undefined) nm.effectWeapon = "";
        if (nm.effectOther === undefined) nm.effectOther = "";
        return nm;
      })
    : [];

  delete out.alignment;
  delete out.languages;

  return out;
}

function normalizeAction(a) {
  if (!a) return { type: "action", name: "", desc: "" };
  const out = {
    type: a.type === "attack" ? "attack" : "action",
    name: a.name || "",
    desc: a.desc || ""
  };
  if (a.cost !== undefined) out.cost = a.cost;
  if (out.type === "attack") {
    out.hitBonus = a.hitBonus ?? "";
    out.damage = a.damage ?? "";
    out.reach = a.reach ?? "";
    out.attackType = a.attackType ?? "Ataque cuerpo a cuerpo con arma";
  }
  return out;
}

/* ---------- Datalist tipos ---------- */
function renderTypeDatalist() {
  let dl = document.getElementById("typeDatalist");
  if (!dl) {
    dl = document.createElement("datalist");
    dl.id = "typeDatalist";
    document.body.appendChild(dl);
  }
  const types = [...new Set(monsters.map(m => m.type).filter(Boolean))].sort();
  dl.innerHTML = types.map(t => `<option value="${escapeAttr(t)}"></option>`).join("");
}

/* ---------- Filtros y lista ---------- */
const searchName = $("#searchName");
const searchCRMin = $("#searchCRMin");
const searchCRMax = $("#searchCRMax");
const searchType = $("#searchType");
const searchOnlySTL = $("#searchOnlySTL");
const monsterList = $("#monsterList");

function renderTypeFilter() {
  const types = new Set(monsters.map(m => m.type).filter(Boolean));
  const prev = searchType.value;
  searchType.innerHTML = '<option value="">Todos los tipos</option>';
  [...types].sort().forEach(t => {
    const o = document.createElement("option");
    o.value = t; o.textContent = t;
    searchType.appendChild(o);
  });
  searchType.value = prev;
}

function getFiltered() {
  const name = searchName.value.trim().toLowerCase();
  const crMin = parseCR(searchCRMin.value);
  const crMax = parseCR(searchCRMax.value);
  const type = searchType.value;
  const onlySTL = searchOnlySTL ? searchOnlySTL.checked : false;

  return monsters.filter(m => {
    if (name && !(m.name || "").toLowerCase().includes(name)) return false;
    const crVal = parseCR(m.cr);
    if (!isNaN(crMin) && (isNaN(crVal) || crVal < crMin)) return false;
    if (!isNaN(crMax) && (isNaN(crVal) || crVal > crMax)) return false;
    if (type && m.type !== type) return false;
    if (onlySTL && !(m.stlUrl || "").trim()) return false;
    return true;
  });
}

function renderList() {
  renderTypeFilter();
  renderTypeDatalist();
  const filtered = getFiltered();
  monsterList.innerHTML = "";
  const countEl = document.getElementById("monsterCount");
  if (countEl) {
    const total = monsters.length;
    const shown = filtered.length;
    countEl.textContent = shown === total
      ? `${total} criatura${total === 1 ? "" : "s"}`
      : `${shown} de ${total} criaturas`;
  }
  filtered.forEach(m => {
    const li = document.createElement("li");
    if (m.id === currentId) li.classList.add("active");
    const imgSrc = m.listImage || m.image || "";
    const thumbHtml = imgSrc
      ? `<img class="list-thumb" src="${escapeAttr(imgSrc)}" alt="" onerror="this.outerHTML='<div class=\\'list-thumb placeholder\\'>?</div>'" />`
      : `<div class="list-thumb placeholder">?</div>`;
    li.innerHTML = `
      ${thumbHtml}
      <div class="monster-info">
        <div class="name">${escapeHtml(m.name || "(sin nombre)")}</div>
        <div class="type-tag">${escapeHtml(m.type || "")}</div>
      </div>
      <span class="cr-badge">CR ${formatCR(m.cr)}</span>
    `;
    li.addEventListener("click", () => selectMonster(m.id));
    monsterList.appendChild(li);
  });
  if (!filtered.length) {
    const li = document.createElement("li");
    li.textContent = "Sin resultados";
    li.style.cursor = "default";
    li.style.color = "var(--ui-muted)";
    monsterList.appendChild(li);
  }
}

[searchName, searchCRMin, searchCRMax, searchType].forEach(el => {
  el.addEventListener("input", renderList);
});
if (searchOnlySTL) searchOnlySTL.addEventListener("change", renderList);

$("#btnClearFilters").addEventListener("click", () => {
  searchName.value = "";
  searchCRMin.value = "";
  searchCRMax.value = "";
  searchType.value = "";
  if (searchOnlySTL) searchOnlySTL.checked = false;
  renderList();
});

/* ---------- Selección y modos ---------- */
const emptyState = $("#emptyState");
const monsterView = $("#monsterView");
const form = $("#monsterForm");

function selectMonster(id) {
  currentId = id;
  editMode = false;
  renderList();
  renderPanel();
}

function renderPanel() {
  const m = monsters.find(x => x.id === currentId);
  if (!m) {
    form.classList.add("hidden");
    monsterView.classList.add("hidden");
    emptyState.classList.remove("hidden");
    return;
  }
  emptyState.classList.add("hidden");
  if (editMode) {
    monsterView.classList.add("hidden");
    form.classList.remove("hidden");
    buildForm(m);
  } else {
    form.classList.add("hidden");
    monsterView.classList.remove("hidden");
    renderView(m);
  }
}

/* ============================================================
   MODO VISTA
   ============================================================ */
function renderView(m) {
  const speedParts = [];
  if (m.speed.walk) speedParts.push(m.speed.walk);
  if (m.speed.swim) speedParts.push(`nadar ${m.speed.swim}`);
  if (m.speed.fly) speedParts.push(`volar ${m.speed.fly}`);
  if (m.speed.climb) speedParts.push(`trepar ${m.speed.climb}`);
  if (m.speed.burrow) speedParts.push(`excavar ${m.speed.burrow}`);

  const abilities = ["str","dex","con","int","wis","cha"].map(a => {
    const v = m.abilities[a];
    const mod = Math.floor((v - 10) / 2);
    const modStr = (mod >= 0 ? "+" : "") + mod;
    return `
      <div class="ab">
        <span class="ab-name">${a.toUpperCase()}</span>
        <span class="ab-val">${v} (${modStr})</span>
      </div>`;
  }).join("");

  const entrySimple = (e, showCost = false) => `
    <p class="view-entry">
      <span class="entry-name">${escapeHtml(e.name || "")}</span>${showCost && e.cost ? `<span class="entry-cost">(Coste ${e.cost})</span>` : ""}
      <span class="entry-desc"> ${escapeHtml(e.desc || "")}</span>
    </p>`;

  const tribut = (label, value, extraClass = "") => {
    if (!value) return "";
    return `
      <div class="atk-tribut ${extraClass}">
        <span class="trib-label">${label}</span>
        <span class="trib-value">${escapeHtml(value)}</span>
      </div>`;
  };

  const entryAttack = (e, showCost = false) => {
    const tributs = [
      tribut("Bono", e.hitBonus),
      tribut("Daño", e.damage),
      tribut("Alcance", e.reach),
      tribut("Tipo", e.attackType, "trib-type")
    ].filter(Boolean).join("");

    return `
      <div class="view-attack">
        <div class="atk-head">
          <span class="atk-name">${escapeHtml(e.name || "")}</span>
          ${showCost && e.cost ? `<span class="atk-cost">(Coste ${e.cost})</span>` : ""}
        </div>
        ${tributs ? `<div class="atk-tribut-bar">${tributs}</div>` : ""}
        ${e.desc ? `<p class="atk-desc">${escapeHtml(e.desc)}</p>` : ""}
      </div>`;
  };

  const renderListEntries = (arr, showCost = false) => {
    if (!arr.length) return `<p class="view-entry" style="color:var(--ink-muted)">—</p>`;
    return arr.map(e => e.type === "attack" ? entryAttack(e, showCost) : entrySimple(e, showCost)).join("");
  };

  const traitsHtml = renderListEntries(m.traits);
  const actionsHtml = renderListEntries(m.actions);
  const bonusHtml = m.bonusActions.length ? renderListEntries(m.bonusActions) : "";
  const reactionsHtml = m.reactions.length ? renderListEntries(m.reactions) : "";
  const legHtml = m.legendaryActions.length ? renderListEntries(m.legendaryActions, true) : "";

  const materialsHtml = m.materials.length
    ? `
      <div style="overflow-x:auto;">
        <table class="view-material-table">
          <thead>
            <tr>
              <th>Tallar</th><th>Captura</th><th>Material</th><th>Dónde</th><th>Efecto</th>
            </tr>
          </thead>
          <tbody>
            ${m.materials.map(mat => {
              const carve = mat.carveMin || mat.carveMax
                ? `${mat.carveMin ?? "?"}–${mat.carveMax ?? "?"}` : "—";
              const capture = mat.captureMin || mat.captureMax
                ? `${mat.captureMin ?? "?"}–${mat.captureMax ?? "?"}` : "—";
              const slots = [];
              if (mat.slots.armor) slots.push("Armadura");
              if (mat.slots.weapon) slots.push("Arma");
              if (mat.slots.other) slots.push("Otros");
              const slotTags = slots.length
                ? slots.map(s => `<span class="mat-slot-tag">${s}</span>`).join("")
                : "—";
              const effects = [];
              if (mat.effectArmor) effects.push(`<div class="mat-effect-line"><span class="mat-effect-tag">Armadura:</span> ${escapeHtml(mat.effectArmor)}</div>`);
              if (mat.effectWeapon) effects.push(`<div class="mat-effect-line"><span class="mat-effect-tag">Arma:</span> ${escapeHtml(mat.effectWeapon)}</div>`);
              if (mat.effectOther) effects.push(`<div class="mat-effect-line"><span class="mat-effect-tag">Otros:</span> ${escapeHtml(mat.effectOther)}</div>`);
              return `
                <tr>
                  <td class="range">${carve}</td>
                  <td class="range">${capture}</td>
                  <td><span class="mat-name">${escapeHtml(mat.name || "")}</span></td>
                  <td>${slotTags}</td>
                  <td class="mat-effect">${effects.length ? effects.join("") : "—"}</td>
                </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>`
    : `<p class="view-entry" style="color:var(--ink-muted)">Sin materiales registrados.</p>`;

  monsterView.innerHTML = `
    <div class="view-header">
      ${m.image ? `<img src="${escapeAttr(m.image)}" alt="" />` : ""}
      <div class="view-title">
        <h2>${escapeHtml(m.name || "(sin nombre)")}</h2>
        <p class="subtitle">${escapeHtml(m.type || "")}</p>
        <div class="actions-inline">
          <button class="btn primary" id="btnEdit">${ICONS.edit} Editar</button>
          <button class="btn" id="btnExportOneView">${ICONS.download} Exportar</button>
          <button class="btn" id="btnFieldGuideView">🧭 Guía de campo</button>
        </div>
      </div>
    </div>

    <div class="view-block">
      <h3>${ICONS.stats} Estadísticas</h3>
      <div class="view-stats">
        <div class="stat-row"><span class="stat-label">Clase de Armadura</span> <span class="stat-value">${m.ac.value}${m.ac.note ? ` (${escapeHtml(m.ac.note)})` : ""}</span></div>
        <div class="stat-row"><span class="stat-label">Puntos de Golpe</span> <span class="stat-value">${m.hp.value}${m.hp.formula ? ` (${escapeHtml(m.hp.formula)})` : ""}</span></div>
        <div class="stat-row"><span class="stat-label">Velocidad</span> <span class="stat-value">${escapeHtml(speedParts.join(", ") || "—")}</span></div>
      </div>
      <div class="view-abilities">${abilities}</div>
      <div class="view-stats">
        <div class="stat-row"><span class="stat-label">Inmunidades</span> <span class="stat-value">${m.immunities ? renderElementChips(m.immunities) : "—"}</span></div>
        ${m.resistances ? `<div class="stat-row"><span class="stat-label">Resistencias</span> <span class="stat-value">${renderElementChips(m.resistances)}</span></div>` : ""}
        ${m.weaknesses ? `<div class="stat-row stat-row-weak"><span class="stat-label">Debilidades</span> <span class="stat-value">${renderElementChips(m.weaknesses)}</span></div>` : ""}
        <div class="stat-row"><span class="stat-label">Sentidos</span> <span class="stat-value">${escapeHtml(m.senses || "—")}</span></div>
        <div class="stat-row"><span class="stat-label">Desafío</span> <span class="stat-value">${formatCR(m.cr)} (${m.xp} PX) · Competencia +${m.prof}</span></div>
      </div>
    </div>

    <div class="view-block">
      <h3>${ICONS.traits} Rasgos y habilidades</h3>
      ${traitsHtml}
    </div>

    <div class="view-block">
      <h3>${ICONS.actions} Acciones</h3>
      ${actionsHtml}
    </div>

    ${bonusHtml ? `<div class="view-block"><h3>${ICONS.bonus} Acciones adicionales</h3>${bonusHtml}</div>` : ""}
    ${reactionsHtml ? `<div class="view-block"><h3>${ICONS.reaction} Reacciones</h3>${reactionsHtml}</div>` : ""}
    ${legHtml ? `<div class="view-block"><h3>${ICONS.legendary} Acciones legendarias</h3>${legHtml}</div>` : ""}

    <div class="view-block">
      <h3>${ICONS.desc} Descripción</h3>
      <div class="view-description">${escapeHtml(m.description || "—")}</div>
    </div>

    <div class="view-block">
      <h3>${ICONS.materials} Tabla de materiales</h3>
      ${materialsHtml}
    </div>

    ${m.stlUrl ? `
      <div class="view-block">
        <h3>${ICONS.cube} Modelo 3D / STL</h3>
        <a class="stl-link" href="${escapeAttr(m.stlUrl)}" target="_blank" rel="noopener">
          ${ICONS.download} Abrir enlace STL
        </a>
      </div>` : ""}
  `;

  $("#btnEdit").addEventListener("click", () => { editMode = true; renderPanel(); });
  $("#btnExportOneView").addEventListener("click", () => {
    downloadJSON({ version: 1, type: "monster", data: deepClone(m) }, `${slug(m.name)}.json`);
  });
  $("#btnFieldGuideView")?.addEventListener("click", exportFieldGuidePDF);
}

/* ============================================================
   MODO EDICIÓN
   ============================================================ */
function field(label, name, value, type = "text", extra = "") {
  return `
    <div class="field">
      <label>${label}</label>
      <input type="${type}" data-field="${name}" value="${escapeAttr(value ?? "")}" ${extra} />
    </div>`;
}
function textarea(label, name, value) {
  return `
    <div class="field">
      <label>${label}</label>
      <textarea data-field="${name}">${escapeHtml(value ?? "")}</textarea>
    </div>`;
}

function buildForm(m) {
  const crSelOptions = crOptions().map(o => `<option value="${o}" ${String(m.cr) === o ? "selected" : ""}>${o}</option>`).join("");

  form.innerHTML = `
    <div class="form-section">
      <h3>${ICONS.img} Identidad</h3>
      <div class="img-row">
        <img class="img-preview" id="imgPreview" src="${escapeAttr(m.image || "")}" alt="" />
        <div style="flex:1; display:flex; flex-direction:column; gap:8px;">
          ${field("URL de imagen principal", "image", m.image, "text")}
          <input type="file" id="imgFile" accept="image/*" />
          <small style="color:var(--ink-muted)">Puedes pegar una URL o subir un archivo (se guarda como base64).</small>
        </div>
      </div>

      <div class="img-extra">
        <h4>Imagen para la lista (opcional)</h4>
        <div class="img-row">
          <img class="img-preview small" id="listImgPreview" src="${escapeAttr(m.listImage || m.image || "")}" alt="" />
          <div style="flex:1; display:flex; flex-direction:column; gap:8px;">
            <input type="text" data-field="listImage" value="${escapeAttr(m.listImage || "")}" placeholder="URL de imagen para la lista (vacío = usa la normal)" />
            <input type="file" id="listImgFile" accept="image/*" />
            <button type="button" class="clear-btn" id="clearListImage">Usar imagen normal</button>
            <small style="color:var(--ink-muted)">Si lo dejas vacío, la lista usará la imagen principal.</small>
          </div>
        </div>
      </div>

      <div class="form-grid" style="margin-top:12px;">
        ${field("Nombre", "name", m.name)}
        <div class="field">
          <label>Tipo de criatura</label>
          <input type="text" data-field="type" list="typeDatalist"
                 value="${escapeAttr(m.type || "")}"
                 placeholder="Ej. Bestia grande (anfibio)" />
        </div>
      </div>
    </div>

    <div class="form-section">
      <h3>${ICONS.stats} Estadísticas</h3>
      <div class="form-grid">
        ${field("Clase de Armadura", "ac.value", m.ac.value, "number")}
        ${field("Nota de CA", "ac.note", m.ac.note)}
        ${field("Puntos de Golpe", "hp.value", m.hp.value, "number")}
        ${field("Fórmula de PG", "hp.formula", m.hp.formula)}
        ${field("Velocidad (tierra)", "speed.walk", m.speed.walk)}
        ${field("Velocidad (nadar)", "speed.swim", m.speed.swim)}
        ${field("Velocidad (volar)", "speed.fly", m.speed.fly)}
        ${field("Velocidad (trepar)", "speed.climb", m.speed.climb)}
        ${field("Velocidad (excavar)", "speed.burrow", m.speed.burrow)}
      </div>

      <h3 style="margin-top:16px;">${ICONS.abilities} Características</h3>
      <div class="ability-grid">
        ${["str","dex","con","int","wis","cha"].map(a => `
          <div class="field">
            <label>${a.toUpperCase()}</label>
            <input type="number" data-field="abilities.${a}" value="${m.abilities[a]}" />
          </div>`).join("")}
      </div>

      <div class="form-grid" style="margin-top:12px;">
        ${field("Inmunidades", "immunities", m.immunities)}
        ${field("Resistencias", "resistances", m.resistances)}
        ${field("Debilidades", "weaknesses", m.weaknesses)}
        ${field("Sentidos", "senses", m.senses)}
        <div class="field">
          <label>CR</label>
          <select data-field="cr">${crSelOptions}</select>
        </div>
        ${field("PX", "xp", m.xp, "number")}
        ${field("Competencia", "prof", m.prof, "number")}
      </div>
    </div>

    <div class="form-section">
      <h3>${ICONS.traits} Rasgos y habilidades</h3>
      <div class="dynamic-list" id="traitsList"></div>
      <button type="button" class="add-btn" data-add="traits">＋ Añadir rasgo</button>
    </div>

    <div class="form-section">
      <h3>${ICONS.actions} Acciones</h3>
      <div class="dynamic-list" id="actionsList"></div>
      <button type="button" class="add-btn" data-add="actions">＋ Añadir acción / ataque</button>
    </div>

    <div class="form-section">
      <h3>${ICONS.bonus} Acciones adicionales</h3>
      <div class="dynamic-list" id="bonusList"></div>
      <button type="button" class="add-btn" data-add="bonusActions">＋ Añadir acción adicional</button>
    </div>

    <div class="form-section">
      <h3>${ICONS.reaction} Reacciones</h3>
      <div class="dynamic-list" id="reactionsList"></div>
      <button type="button" class="add-btn" data-add="reactions">＋ Añadir reacción</button>
    </div>

    <div class="form-section">
      <h3>${ICONS.legendary} Acciones legendarias</h3>
      <div class="dynamic-list" id="legList"></div>
      <button type="button" class="add-btn" data-add="legendaryActions">＋ Añadir acción legendaria</button>
    </div>

    <div class="form-section">
      <h3>${ICONS.desc} Descripción</h3>
      ${textarea("Descripción / Lore", "description", m.description)}
    </div>

    <div class="form-section">
      <h3>${ICONS.materials} Tabla de materiales</h3>
      <p style="color:var(--ink-muted); font-size:.85rem; margin-top:0;">
        Cada fila indica el rango de tirada al tallar y al capturar, el nombre del material,
        dónde se puede aplicar (armadura / arma / otros) y los efectos que otorga en cada caso.
      </p>
      <div style="overflow-x:auto;">
        <table class="material-table" id="materialTable">
          <thead>
            <tr>
              <th>Tallar mín</th><th>Tallar máx</th>
              <th>Captura mín</th><th>Captura máx</th>
              <th>Material</th>
              <th>Armadura</th><th>Arma</th><th>Otros</th>
              <th>Efecto armadura</th>
              <th>Efecto arma</th>
              <th>Efecto otros</th>
              <th></th>
            </tr>
          </thead>
          <tbody id="materialBody"></tbody>
        </table>
      </div>
      <button type="button" class="add-btn" id="addMaterial" style="margin-top:8px;">＋ Añadir material</button>
    </div>

    <div class="form-section">
      <h3>${ICONS.cube} Modelo 3D / STL</h3>
      ${field("Enlace al STL", "stlUrl", m.stlUrl, "url")}
      <small style="color:var(--ink-muted)">Opcional. Se mostrará como enlace al final de la ficha.</small>
    </div>

    <div class="form-actions">
      <button type="button" class="btn danger" id="btnDelete">${ICONS.trash} Eliminar</button>
      <button type="button" class="btn" id="btnCancelEdit">${ICONS.cancel} Cancelar</button>
      <button type="button" class="btn" id="btnExportOne">${ICONS.download} Exportar</button>
      <button type="button" class="btn primary" id="btnSave">${ICONS.save} Guardar</button>
    </div>
  `;

  renderDynamicList("traits", m.traits, { name: true, desc: true, allowAttack: false });
  renderDynamicList("actions", m.actions, { name: true, desc: true, allowAttack: true });
  renderDynamicList("bonusActions", m.bonusActions, { name: true, desc: true, allowAttack: true });
  renderDynamicList("reactions", m.reactions, { name: true, desc: true, allowAttack: true });
  renderDynamicList("legendaryActions", m.legendaryActions, { name: true, desc: true, cost: true, allowAttack: true });
  renderMaterialTable(m.materials);

  bindFormEvents(m);
}

function renderDynamicList(key, items, opts) {
  const container = document.getElementById(
    key === "bonusActions" ? "bonusList" :
    key === "legendaryActions" ? "legList" :
    key + "List"
  );
  if (!container) return;
  container.innerHTML = "";
  items.forEach((it, idx) => {
    const type = it.type === "attack" ? "attack" : "action";
    const div = document.createElement("div");
    div.className = "dynamic-item";
    const typeRow = opts.allowAttack ? `
      <div class="item-type-row">
        <label><input type="radio" name="type_${key}_${idx}" data-list="${key}" data-idx="${idx}" data-key="type" value="action" ${type === "action" ? "checked" : ""} /> Acción</label>
        <label><input type="radio" name="type_${key}_${idx}" data-list="${key}" data-idx="${idx}" data-key="type" value="attack" ${type === "attack" ? "checked" : ""} /> Ataque</label>
      </div>` : "";

    const baseFields = `
      <input placeholder="Nombre" data-list="${key}" data-idx="${idx}" data-key="name" value="${escapeAttr(it.name || "")}" />
      ${opts.cost ? `<input type="number" placeholder="Coste" data-list="${key}" data-idx="${idx}" data-key="cost" value="${it.cost ?? 1}" min="1" max="3" />` : ""}
    `;

    let bodyFields = "";
    if (type === "attack") {
      bodyFields = `
        <div class="attack-fields">
          <input type="text" placeholder="Bono de ataque (ej. +4)" data-list="${key}" data-idx="${idx}" data-key="hitBonus" value="${escapeAttr(it.hitBonus || "")}" />
          <input type="text" placeholder="Cálculo de daño (ej. 2d6 + 2)" data-list="${key}" data-idx="${idx}" data-key="damage" value="${escapeAttr(it.damage || "")}" />
          <input type="text" placeholder="Distancia / alcance (ej. 5 ft.)" data-list="${key}" data-idx="${idx}" data-key="reach" value="${escapeAttr(it.reach || "")}" />
          <select data-list="${key}" data-idx="${idx}" data-key="attackType">
            ${["Ataque cuerpo a cuerpo con arma","Ataque a distancia con arma","Ataque cuerpo a cuerpo con conjuro","Ataque a distancia con conjuro","Ataque cuerpo a cuerpo","Ataque a distancia"]
              .map(o => `<option value="${o}" ${it.attackType === o ? "selected" : ""}>${o}</option>`).join("")}
          </select>
          <textarea class="span-all" placeholder="Descripción" data-list="${key}" data-idx="${idx}" data-key="desc" rows="2">${escapeHtml(it.desc || "")}</textarea>
        </div>
      `;
    } else {
      bodyFields = `
        <textarea placeholder="Descripción" data-list="${key}" data-idx="${idx}" data-key="desc" rows="3">${escapeHtml(it.desc || "")}</textarea>
      `;
    }

    div.innerHTML = `
      <div class="fields">
        ${typeRow}
        ${baseFields}
        ${bodyFields}
      </div>
      <button type="button" class="remove" data-remove-list="${key}" data-idx="${idx}">✕</button>
    `;
    container.appendChild(div);
  });
}

function renderMaterialTable(materials) {
  const body = document.getElementById("materialBody");
  body.innerHTML = "";
  materials.forEach((mat, idx) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><input type="number" data-mat="${idx}" data-key="carveMin" value="${mat.carveMin ?? ""}" min="1" max="20" /></td>
      <td><input type="number" data-mat="${idx}" data-key="carveMax" value="${mat.carveMax ?? ""}" min="1" max="20" /></td>
      <td><input type="number" data-mat="${idx}" data-key="captureMin" value="${mat.captureMin ?? ""}" min="1" max="20" /></td>
      <td><input type="number" data-mat="${idx}" data-key="captureMax" value="${mat.captureMax ?? ""}" min="1" max="20" /></td>
      <td><input type="text" data-mat="${idx}" data-key="name" value="${escapeAttr(mat.name || "")}" /></td>
      <td><input type="checkbox" data-mat="${idx}" data-key="slots.armor" ${mat.slots.armor ? "checked" : ""} /></td>
      <td><input type="checkbox" data-mat="${idx}" data-key="slots.weapon" ${mat.slots.weapon ? "checked" : ""} /></td>
      <td><input type="checkbox" data-mat="${idx}" data-key="slots.other" ${mat.slots.other ? "checked" : ""} /></td>
      <td><textarea data-mat="${idx}" data-key="effectArmor" rows="2" placeholder="Efecto en armadura">${escapeHtml(mat.effectArmor || "")}</textarea></td>
      <td><textarea data-mat="${idx}" data-key="effectWeapon" rows="2" placeholder="Efecto en arma">${escapeHtml(mat.effectWeapon || "")}</textarea></td>
      <td><textarea data-mat="${idx}" data-key="effectOther" rows="2" placeholder="Efecto en otros">${escapeHtml(mat.effectOther || "")}</textarea></td>
      <td><button type="button" class="remove-row" data-remove-mat="${idx}">✕</button></td>
    `;
    body.appendChild(tr);
  });
}

/* ---------- Eventos del formulario ---------- */
function bindFormEvents(m) {
  $$("[data-field]", form).forEach(el => {
    el.addEventListener("input", () => {
      setPath(m, el.dataset.field, el.type === "number" ? parseFloat(el.value) || 0 : el.value);
      if (el.dataset.field === "image" || el.dataset.field === "listImage") {
        renderList();
        const listPrev = document.getElementById("listImgPreview");
        if (listPrev && !m.listImage) listPrev.src = m.image || "";
      }
    });
  });

  const imgFile = document.getElementById("imgFile");
  imgFile?.addEventListener("change", e => {
    const f = e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = ev => {
      m.image = ev.target.result;
      const preview = document.getElementById("imgPreview");
      if (preview) preview.src = m.image;
      const urlInput = form.querySelector('[data-field="image"]');
      if (urlInput) urlInput.value = "(archivo subido)";
      const listPrev = document.getElementById("listImgPreview");
      if (listPrev && !m.listImage) listPrev.src = m.image;
      renderList();
    };
    reader.readAsDataURL(f);
  });

  const listImgFile = document.getElementById("listImgFile");
  listImgFile?.addEventListener("change", e => {
    const f = e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = ev => {
      m.listImage = ev.target.result;
      const preview = document.getElementById("listImgPreview");
      if (preview) preview.src = m.listImage;
      const urlInput = form.querySelector('[data-field="listImage"]');
      if (urlInput) urlInput.value = "(archivo subido)";
      renderList();
    };
    reader.readAsDataURL(f);
  });

  document.getElementById("clearListImage")?.addEventListener("click", () => {
    m.listImage = "";
    const preview = document.getElementById("listImgPreview");
    if (preview) preview.src = m.image || "";
    const urlInput = form.querySelector('[data-field="listImage"]');
    if (urlInput) urlInput.value = "";
    renderList();
  });

  $$("[data-add]", form).forEach(btn => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.add;
      const arr = m[key];
      const item = { type: "action", name: "", desc: "" };
      if (key === "legendaryActions") item.cost = 1;
      arr.push(item);
      renderDynamicList(key, arr, {
        name: true, desc: true,
        cost: key === "legendaryActions",
        allowAttack: key !== "traits"
      });
    });
  });

  form.addEventListener("input", e => {
    const t = e.target;
    if (t.dataset.list) {
      const key = t.dataset.list;
      const idx = +t.dataset.idx;
      const k = t.dataset.key;
      if (!m[key][idx]) return;
      m[key][idx][k] = k === "cost" ? parseFloat(t.value) || 1 : t.value;
    }
    if (t.dataset.mat !== undefined) {
      const idx = +t.dataset.mat;
      const k = t.dataset.key;
      const mat = m.materials[idx];
      if (!mat) return;
      if (k.startsWith("slots.")) {
        const sub = k.split(".")[1];
        mat.slots[sub] = t.checked;
      } else if (k.includes("Min") || k.includes("Max")) {
        mat[k] = t.value === "" ? 0 : parseInt(t.value, 10);
      } else {
        mat[k] = t.value;
      }
    }
  });

  form.addEventListener("change", e => {
    const t = e.target;
    if (t.dataset.list && t.dataset.key === "type") {
      const key = t.dataset.list;
      const idx = +t.dataset.idx;
      const arr = m[key];
      if (arr && arr[idx]) {
        arr[idx].type = t.value === "attack" ? "attack" : "action";
        renderDynamicList(key, arr, {
          name: true, desc: true,
          cost: key === "legendaryActions",
          allowAttack: key !== "traits"
        });
      }
    }
  });

  form.addEventListener("click", e => {
    const t = e.target;
    if (t.dataset.removeList) {
      const key = t.dataset.removeList;
      const idx = +t.dataset.idx;
      m[key].splice(idx, 1);
      renderDynamicList(key, m[key], {
        name: true, desc: true,
        cost: key === "legendaryActions",
        allowAttack: key !== "traits"
      });
    }
    if (t.dataset.removeMat !== undefined) {
      const idx = +t.dataset.removeMat;
      m.materials.splice(idx, 1);
      renderMaterialTable(m.materials);
      bindMaterialRemove(m);
    }
  });

  document.getElementById("addMaterial").addEventListener("click", () => {
    m.materials.push({
      id: uid(), carveMin: "", carveMax: "", captureMin: "", captureMax: "",
      name: "", slots: { armor: false, weapon: false, other: false },
      effectArmor: "", effectWeapon: "", effectOther: ""
    });
    renderMaterialTable(m.materials);
    bindMaterialRemove(m);
  });
  bindMaterialRemove(m);

  document.getElementById("btnSave").addEventListener("click", () => {
    saveToStorage();
    renderList();
    editMode = false;
    renderPanel();
    toast("Monstruo guardado");
  });

  document.getElementById("btnCancelEdit").addEventListener("click", () => {
    editMode = false;
    renderPanel();
  });

  document.getElementById("btnDelete").addEventListener("click", () => {
    if (!confirm(`¿Eliminar "${m.name}"?`)) return;
    monsters = monsters.filter(x => x.id !== m.id);
    currentId = null;
    editMode = false;
    saveToStorage();
    renderList();
    renderPanel();
    toast("Monstruo eliminado");
  });

  document.getElementById("btnExportOne").addEventListener("click", () => {
    downloadJSON({ version: 1, type: "monster", data: deepClone(m) }, `${slug(m.name)}.json`);
  });
}

function bindMaterialRemove(m) {
  $$("[data-remove-mat]", form).forEach(btn => {
    btn.onclick = () => {
      const idx = +btn.dataset.removeMat;
      m.materials.splice(idx, 1);
      renderMaterialTable(m.materials);
      bindMaterialRemove(m);
    };
  });
}

/* ---------- Utilidades ---------- */
function setPath(obj, path, value) {
  const parts = path.split(".");
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!(parts[i] in cur)) cur[parts[i]] = {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}
function slug(s) {
  return (s || "monstruo").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
function downloadJSON(obj, filename) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/* ---------- Exportar a PDF (ficha completa) ---------- */
function exportToPDF() {
  const m = monsters.find(x => x.id === currentId);
  if (!m) { toast("Selecciona un monstruo primero"); return; }
  if (editMode) { editMode = false; renderPanel(); }
  const viewEl = document.getElementById("monsterView");
  if (!viewEl) return;

  let area = document.getElementById("printArea");
  if (area) area.remove();
  area = document.createElement("div");
  area.id = "printArea";

  const clone = viewEl.cloneNode(true);
  clone.querySelectorAll(".actions-inline").forEach(el => el.remove());

  area.innerHTML = `
    <div class="print-sheet">
      <div class="print-header">
        <div class="print-title">Bestiario Monster Hunter · 5.5e</div>
        <div class="print-sub">Ficha de monstruo</div>
      </div>
      ${clone.outerHTML}
    </div>
  `;

  document.body.appendChild(area);
  window.print();
  setTimeout(() => area.remove(), 500);
}

/* ---------- Guía de campo (PDF narrativo) ---------- */
function exportFieldGuidePDF() {
  const m = monsters.find(x => x.id === currentId);
  if (!m) {
    toast("Selecciona un monstruo primero");
    return;
  }

  const elemLine = (label, text) => {
    if (!text || !String(text).trim()) return "";
    return `
      <div class="fg-row">
        <span class="fg-label">${label}</span>
        <span class="fg-value">${renderElementChips(text)}</span>
      </div>`;
  };

  const renderNameList = (arr) => {
    if (!arr || !arr.length) return "";
    const items = arr
      .map(e => (e && e.name ? String(e.name).trim() : ""))
      .filter(Boolean);
    if (!items.length) return "";
    return `<ul class="fg-name-list">${items.map(n => `<li>${escapeHtml(n)}</li>`).join("")}</ul>`;
  };

  const traitsHtml = renderNameList(m.traits);
  const actionsHtml = renderNameList(m.actions);
  const bonusHtml = renderNameList(m.bonusActions);
  const reactionsHtml = renderNameList(m.reactions);
  const legHtml = renderNameList(m.legendaryActions);

  const materialsHtml = m.materials.length
    ? `
      <ul class="fg-material-list">
        ${m.materials.map(mat => {
          const slots = [];
          if (mat.slots.armor) slots.push("armadura");
          if (mat.slots.weapon) slots.push("arma");
          if (mat.slots.other) slots.push("otros usos");
          const where = slots.length ? ` — ${slots.join(", ")}` : "";
          return `<li><strong>${escapeHtml(mat.name || "Material")}</strong>${escapeHtml(where)}</li>`;
        }).join("")}
      </ul>`
    : "";

  const hasCombatInfo = traitsHtml || actionsHtml || bonusHtml || reactionsHtml || legHtml;

  const guideHtml = `
    <div class="field-guide">
      <div class="fg-header">
        <div class="fg-header-left">
          <div class="fg-kicker">Diario del cazador</div>
          <h2 class="fg-title">${escapeHtml(m.name || "(sin nombre)")}</h2>
          <div class="fg-subtitle">${escapeHtml(m.type || "")}</div>
        </div>
        ${m.image ? `<img class="fg-image" src="${escapeAttr(m.image)}" alt="" />` : ""}
      </div>

      ${m.description ? `
        <div class="fg-section">
          <h3>Notas de campo</h3>
          <div class="fg-description">${escapeHtml(m.description)}</div>
        </div>` : ""}

      ${(m.weaknesses || m.resistances || m.immunities) ? `
        <div class="fg-section">
          <h3>Elementos y afinidades</h3>
          ${elemLine("Debilidades", m.weaknesses)}
          ${elemLine("Resistencias", m.resistances)}
          ${elemLine("Inmunidades", m.immunities)}
        </div>` : ""}

      ${hasCombatInfo ? `
        <div class="fg-section">
          <h3>Comportamiento en combate</h3>
          ${traitsHtml ? `<div class="fg-subblock"><h4>Rasgos observados</h4>${traitsHtml}</div>` : ""}
          ${actionsHtml ? `<div class="fg-subblock"><h4>Ataques y maniobras</h4>${actionsHtml}</div>` : ""}
          ${bonusHtml ? `<div class="fg-subblock"><h4>Movimientos adicionales</h4>${bonusHtml}</div>` : ""}
          ${reactionsHtml ? `<div class="fg-subblock"><h4>Reacciones</h4>${reactionsHtml}</div>` : ""}
          ${legHtml ? `<div class="fg-subblock"><h4>Acciones legendarias</h4>${legHtml}</div>` : ""}
        </div>` : ""}

      ${materialsHtml ? `
        <div class="fg-section">
          <h3>Materiales aprovechables</h3>
          ${materialsHtml}
        </div>` : ""}

      ${m.stlUrl ? `
        <div class="fg-section">
          <h3>Modelo 3D</h3>
          <a class="stl-link" href="${escapeAttr(m.stlUrl)}" target="_blank" rel="noopener">
            Enlace al modelo STL
          </a>
        </div>` : ""}
    </div>
  `;

  let area = document.getElementById("printArea");
  if (area) area.remove();
  area = document.createElement("div");
  area.id = "printArea";
  area.classList.add("field-guide-print");

  area.innerHTML = `
    <div class="print-sheet fg-sheet">
      <div class="print-header">
        <div class="print-title">Guía de campo · Monster Hunter 5.5e</div>
        <div class="print-sub">Conocimiento de cazador</div>
      </div>
      ${guideHtml}
    </div>
  `;

  document.body.appendChild(area);
  window.print();
  setTimeout(() => area.remove(), 500);
}

/* ---------- Botones globales ---------- */
$("#btnNew").addEventListener("click", () => {
  const m = emptyMonster();
  monsters.push(m);
  saveToStorage();
  currentId = m.id;
  editMode = true;
  renderList();
  renderPanel();
  toast("Nuevo monstruo creado");
});

$("#btnExportAll").addEventListener("click", () => {
  downloadJSON({ version: 1, type: "bestiary", data: deepClone(monsters) }, "bestiario-mh.json");
});

$("#fileImport").addEventListener("change", e => {
  const f = e.target.files[0];
  if (!f) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const parsed = JSON.parse(ev.target.result);
      let incoming = [];
      if (parsed.type === "monster" && parsed.data) incoming = [parsed.data];
      else if (parsed.type === "bestiary" && Array.isArray(parsed.data)) incoming = parsed.data;
      else if (Array.isArray(parsed)) incoming = parsed;
      else if (parsed.name) incoming = [parsed];

      if (!incoming.length) throw new Error("Formato no reconocido");

      incoming.forEach(raw => {
        const m = deepClone(raw);
        if (!m.id) m.id = uid();
        if (monsters.some(x => x.id === m.id)) m.id = uid();
        monsters.push(normalizeMonster(m));
      });
      saveToStorage();
      renderList();
      toast(`Importados ${incoming.length} monstruo(s)`);
    } catch (err) {
      alert("Error al importar JSON: " + err.message);
    } finally {
      e.target.value = "";
    }
  };
  reader.readAsText(f);
});

const btnPrintPdf = document.getElementById("btnPrintPdf");
if (btnPrintPdf) btnPrintPdf.addEventListener("click", exportToPDF);

const btnDeleteAll = document.getElementById("btnDeleteAll");
if (btnDeleteAll) {
  btnDeleteAll.addEventListener("click", () => {
    if (!monsters.length) { toast("No hay monstruos que borrar"); return; }
    const ok = confirm(`¿Seguro que quieres borrar TODOS los monstruos (${monsters.length})? Esta acción no se puede deshacer.`);
    if (!ok) return;
    const ok2 = confirm("Confirma de nuevo: se eliminará todo el bestiario guardado.");
    if (!ok2) return;
    monsters = [];
    currentId = null;
    editMode = false;
    saveToStorage();
    renderList();
    renderPanel();
    toast("Bestiario vaciado");
  });
}

/* ---------- Botón subir arriba ---------- */
const btnScrollTop = document.getElementById("btnScrollTop");
if (btnScrollTop) {
  window.addEventListener("scroll", () => {
    if (window.scrollY > 300) btnScrollTop.classList.add("visible");
    else btnScrollTop.classList.remove("visible");
  });
  btnScrollTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

/* ---------- Arranque ---------- */
loadFromStorage();
renderList();
renderPanel();