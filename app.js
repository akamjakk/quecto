"use strict";
/* ---- navigation ---- */
function flow() {
  const f = [["home"], ["discover"], ["privacy", "visitors"], ["privacy", "owners"]];
  if (MY) okSubs().forEach(s => f.push(["app", s[0]]));
  else f.push(["account", "signin"], ["account", "create"], ["account", "staff"]);
  return f;
}
function route() {
  let [r, s] = location.hash.slice(1).split("/");
  if (r === "co") return ["co", s];
  if (r === "app" && !MY) r = "account";
  if (r === "account" && MY) r = "app";
  const f = flow();
  return f.find(y => y[0] === r && y[1] === s) || f.find(y => y[0] === r) || f[0];
}
const idx = r => flow().findIndex(x => x[0] === r[0] && x[1] === r[1]);
function go(d) {
  const f = flow(), i = idx(route()) + d;
  if (f[i]) location.hash = "#" + f[i].filter(Boolean).join("/");
}

/* ---- drawing ---- */
function tabs(r) {
  const k = r[0], s = r[1], on = x => x ? ' aria-current="page"' : "";
  $("#main").innerHTML = MAIN.map(m => `<a href="#${m[0]}"${on(k === m[0])}>${m[1]}</a>`).join("")
    + (MY ? `<a href="#app/overview"${on(k === "app")}>Dashboard</a>` : `<a href="#account/signin"${on(k === "account")}>Sign in</a>`)
    + (ME ? `<button data-act="logout">Sign out</button>` : "");
  const sb2 = k === "app" && MY ? okSubs().map(x => ["app/" + x[0], x[1], x[0] === s])
    : k === "account" ? [["account/signin", "Sign in", s === "signin"], ["account/create", "Create company", s === "create"], ["account/staff", "Staff sign up", s === "staff"]]
    : k === "privacy" ? [["privacy/visitors", "For visitors", s !== "owners"], ["privacy/owners", "For business owners", s === "owners"]] : null;
  $("#sub").hidden = !sb2;
  $("#sub").innerHTML = sb2 ? sb2.map(x => `<a href="#${x[0]}"${on(x[2])}>${x[1]}${x[0] === "app/messages" && unread() ? ` <b class="pill ad">${unread()}</b>` : ""}</a>`).join("") : "";

  const grp = (t, items) => `<div class="mg"><div class="mh">${t}</div>${items.map(x => `<a href="#${x[0]}"${on(x[2])}>${x[1]}${x[3] || ""}</a>`).join("")}</div>`;
  let h = grp("Explore", [["home", "Home", k === "home"], ["discover", "Find businesses", k === "discover"]]);
  h += grp("Privacy", [["privacy/visitors", "For visitors", k === "privacy" && s !== "owners"], ["privacy/owners", "For business owners", k === "privacy" && s === "owners"]]);
  h += MY
    ? grp("Your business", okSubs().map(x => ["app/" + x[0], x[1], k === "app" && s === x[0], x[0] === "messages" && unread() ? ` <b class="pill ad">${unread()}</b>` : ""]))
    : grp("Account", [["account/signin", "Sign in", k === "account" && s === "signin"], ["account/create", "Create company", k === "account" && s === "create"], ["account/staff", "Staff sign up", k === "account" && s === "staff"]]);
  if (ME) h += `<button class="btn alt" data-act="logout">Sign out</button>`;
  $("#menu").innerHTML = h;
  document.querySelectorAll(".tabs [aria-current]").forEach(a => a.scrollIntoView({ inline: "center", block: "nearest" }));
}

let DRAW = 0;
async function draw(dir = 0, quiet = false) {
  const id = ++DRAW, r = route(), k = r[0], s = r[1], v = $("#view");
  try {
    if (!sb) { tabs(r); v.innerHTML = V.setup(); return; }
    if (!quiet) v.innerHTML = '<p class="mu">Loading…</p>';
    if (k === "co") CUR = await fullCo(s, false);
    else if (k === "app") CUR = await fullCo(MY.slug, true);
    else if (k === "discover") await Promise.all([loadAll(), loadAds()]);
    if (id !== DRAW) return;
    tabs(r);
    v.className = "";
    v.innerHTML = V[k](s);
    void v.offsetWidth;
    v.className = dir > 0 ? "r" : dir < 0 ? "l" : "";
    if (k === "co" && CUR && !SEEN.has("v" + CUR.slug)) { SEEN.add("v" + CUR.slug); sb.rpc("track", { cid: CUR.id, kind: "views" }); }
    if (k === "discover") res();
  } catch (x) {
    if (id === DRAW) { tabs(r); v.innerHTML = '<h1>We could not load this page</h1><p class="mu">Please check your internet connection and try again.</p><button class="btn" data-act="reload">Try again</button>'; }
  }
  }
const refresh = async () => { const y = scrollY; await draw(0, true); scrollTo(0, y); };

/* ---- button actions ---- */
const TABLES = ["products", "posts", "events", "staff"], REPLY = ["messages", "reviews"];
const ACT = {
  tap: e => { sb.rpc("track", { cid: CUR.id, kind: e.dataset.k }); toast("Thanks, noted"); },
  ad: e => { sb.rpc("ad_event", { camp: e.dataset.id, kind: "click" }); location.hash = "#co/" + e.dataset.s; },
  copy: e => { try { navigator.clipboard.writeText(e.dataset.v); toast("Link copied"); } catch (x) { toast("Select the link and copy it"); } },
  del: async e => { if (!TABLES.includes(e.dataset.l)) return; await q(sb.from(e.dataset.l).delete().eq("id", e.dataset.id)); await refresh(); },
  pause: async e => { await q(sb.from("campaigns").update({ status: e.dataset.s === "live" ? "paused" : "live" }).eq("id", e.dataset.id)); await refresh(); },
    menu: () => { const m = $("#menu"), open = m.hidden; m.hidden = !open; $("#menubtn").setAttribute("aria-expanded", String(open)); document.body.classList.toggle("noscroll", open); },
  reload: () => location.reload(),
  logout: async () => { await sb.auth.signOut(); await setUser(null); CUR = null; location.hash = "#home"; await draw(); },
  addarea: () => {
    const i = $("#area");
    i.value.split(",").map(s => s.trim()).filter(Boolean).forEach(a => { if (!F.areas.some(x => norm(x) === norm(a))) F.areas.push(a); });
    i.value = ""; saveAreas(); upArea(); i.focus();
  },
  rmarea: e => { F.areas = F.areas.filter(a => a !== e.dataset.a); saveAreas(); upArea(); }
};

/* ---- form actions ---- */
async function afterLogin() {
  if (!MY) {
    let p = null;
    try { p = JSON.parse(localStorage.getItem(PKEY)); } catch (e) {}
    if (p && p.email === ME.email && await createCompany(p.d)) { localStorage.removeItem(PKEY); toast("Company created"); }
  }
  if (MY) { location.hash = "#app/overview"; await draw(); }
  else toast("No company found for this email. Create one, or ask your owner to add you under Team.");
}
const FORM = {
  signin: async d => {
    const r = await q(sb.auth.signInWithPassword({ email: d.em.trim(), password: d.pw }));
    await setUser(r.user); await afterLogin();
  },
  create: async d => {
    if (!ME) {
      const r = await q(sb.auth.signUp({ email: d.em.trim(), password: d.pw }));
      if (!r.session) {
        localStorage.setItem(PKEY, JSON.stringify({ email: d.em.trim().toLowerCase(), d }));
        return toast("Check your email to confirm, then sign in. Your company will be created then.");
      }
      await setUser(r.user);
    }
    if (await createCompany(d)) { toast("Company created"); location.hash = "#app/overview"; await draw(); }
  },
  staffsignup: async d => {
    const r = await q(sb.auth.signUp({ email: d.em.trim(), password: d.pw }));
    if (!r.session) return toast("Check your email to confirm, then sign in.");
    await setUser(r.user); await afterLogin();
  },
  profile: async d => {
    await q(sb.from("companies").update({ name: d.name.trim(), category: d.cat.trim(), about: d.about.trim(), country: d.country.trim(),
      city: d.city.trim(), area: d.area.trim(), address: d.address.trim(), map: d.map.trim() }).eq("id", CUR.id));
    toast("Saved"); await refresh();
  },
  product: async d => { await q(sb.from("products").insert({ company_id: CUR.id, name: d.n.trim(), price: +d.p })); await refresh(); },
  post: async d => { await q(sb.from("posts").insert({ company_id: CUR.id, body: d.t.trim(), is_offer: !!d.offer })); await refresh(); },
  event: async d => { await q(sb.from("events").insert({ company_id: CUR.id, name: d.n.trim(), event_date: d.d })); await refresh(); },
  camp: async d => {
    const areas = d.areas.split(",").map(s => s.trim()).filter(Boolean);
    if (!areas.length) return toast("Add at least one area");
    await q(sb.from("campaigns").insert({ company_id: CUR.id, promo: d.promo.trim(), areas, days: +d.days, budget: +d.b, status: "live", channel: "zenvika" }));
    toast("Campaign live"); await refresh();
  },
  gdraft: async d => {
    await q(sb.from("campaigns").insert({ company_id: CUR.id, promo: "Search: " + d.k, areas: [], days: 0, budget: +d.b, status: "draft", channel: "Google Ads" }));
    toast("Draft saved"); await refresh();
  },
  reply: async d => {
    if (!REPLY.includes(d.l)) return;
    await q(sb.from(d.l).update({ reply: d.r.trim() }).eq("id", d.id)); await refresh();
  },
  msg: async d => { await q(sb.from("messages").insert({ company_id: d.cid, name: d.n.trim(), body: d.t.trim() })); toast("Message sent"); document.activeElement.form.reset(); },
  review: async d => { await q(sb.from("reviews").insert({ company_id: d.cid, name: d.n.trim(), stars: +d.s, body: d.t.trim() })); toast("Review posted"); await refresh(); },
  staff: async d => {
    const perms = SUBS.map(s => s[0]).filter(s => d["p_" + s]);
    await q(sb.from("staff").insert({ company_id: CUR.id, email: d.em.trim().toLowerCase(), name: d.n.trim(), perms }));
    toast("Staff added"); await refresh();
  }
};

/* ---- events ---- */
const fail = x => { if (!x.shown) toast("Something went wrong. Check your connection and try again."); };
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-act]");
  if (!b || !ACT[b.dataset.act]) return;
  try { await ACT[b.dataset.act](b); } catch (x) { fail(x); }
});
document.addEventListener("submit", async e => {
  const f = e.target.closest("[data-form]");
  if (!f) return;
  e.preventDefault();
  const btn = f.querySelector("button");
  if (btn) btn.disabled = true;
  try { await FORM[f.dataset.form](Object.fromEntries(new FormData(f))); } catch (x) { fail(x); }
  if (btn) btn.disabled = false;
});
document.addEventListener("input", e => {
  const k = e.target.dataset.f;
  if (k) { F[k] = e.target.type === "checkbox" ? e.target.checked : e.target.value; res(); }
});
document.addEventListener("change", async e => {
  const p = e.target.dataset.perm;
  if (!p) return;
  const [id, perm] = p.split("|"), st = CUR.staff.find(x => x.id === id);
  const np = e.target.checked ? [...new Set([...st.perm, perm])] : st.perm.filter(x => x !== perm);
  try { await q(sb.from("staff").update({ perms: np }).eq("id", id)); st.perm = np; toast("Access updated"); } catch (x) { fail(x); }
});
document.addEventListener("keydown", e => {
  if (e.target.id === "area" && e.key === "Enter") { e.preventDefault(); ACT.addarea(); return; }
  if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
  if (e.key === "ArrowRight") go(1);
  if (e.key === "ArrowLeft") go(-1);
});

let cur = -1;
addEventListener("hashchange", () => {
  const n = idx(route());
  const d = n < 0 || cur < 0 ? 0 : Math.sign(n - cur);
  cur = n; draw(d); scrollTo(0, 0);
  function closeMenu() { $("#menu").hidden = true; $("#menubtn").setAttribute("aria-expanded", "false"); document.body.classList.remove("noscroll"); }
document.addEventListener("click", e => { if (e.target.closest("#menu a, #menu button")) closeMenu(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeMenu(); });
});

/* swipe left/right (ignored on form fields, tab bars, tables and the chart) */
let sx = null, sy = 0, skip = false;
document.addEventListener("touchstart", e => {
  const t = e.touches[0]; sx = t.clientX; sy = t.clientY;
  skip = !!e.target.closest("input,select,textarea,.tabs,.sc,.bars");
  skip = !!e.target.closest("input,select,textarea,.tabs,.sc,.bars,.menu");
}, { passive: true });
document.addEventListener("touchend", e => {
  if (skip || sx === null) return;
  const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
  sx = null;
  if (Math.abs(dx) > 60 && Math.abs(dx) > 1.6 * Math.abs(dy)) go(dx < 0 ? 1 : -1);
}, { passive: true });

/* ---- start ---- */
(async () => {
  try {
    if (sb) { const { data } = await sb.auth.getSession(); if (data.session) await setUser(data.session.user); }
  } catch (x) {}
  cur = idx(route());
  await draw(0);
})();