"use strict";
/* Quecto platform layer: business accounts, public storefronts, dashboard, enquiries, tasks, sales records,
   team permissions, saved designs, and Apps & Downloads. It extends the existing Quecto site; it does not replace it.
   A product of akorix. No payments, no Google Ads, nothing is published without the owner's approval. */
(function () {
  const U = (typeof SUPABASE_URL === "string" ? SUPABASE_URL : "").trim(), K = (typeof SUPABASE_KEY === "string" ? SUPABASE_KEY : "").trim();
  const sb = U.startsWith("https://") && K.length > 20 && window.supabase ? window.supabase.createClient(U, K) : null;
  let ME = null, MY = null, DASH = "overview", dirAt = 0, ENQ = "", PENDING = "";
  /* Sign-in is a phone number plus a passcode the person chooses. Behind the scenes the number becomes an invented login
     address that never receives mail. A short recovery code (shown once) lets people reset a forgotten passcode. */
  const DOM = (typeof ACCOUNT_DOMAIN === "string" && ACCOUNT_DOMAIN.trim()) || "accounts.Quecto.test";
  const CC = ((typeof DEFAULT_COUNTRY_CODE === "string" ? DEFAULT_COUNTRY_CODE : "256").replace(/\D/g, "")) || "256";
  const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";   // 32 symbols, no 0/O/1/I to avoid mix-ups
  const rnd = n => { const b = new Uint8Array(n); crypto.getRandomValues(b); return Array.from(b, x => ALPHA[x % 32]).join(""); };
  const groups = s => s.match(/.{4}/g).join("-");
  const genCode = () => groups(rnd(12));       // team invitation
  const genRecovery = () => groups(rnd(8));    // account recovery
  const normPhone = raw => {                   // "0700 000 000", "+256700000000" and "256700000000" all become 256700000000
    const s = String(raw || "").trim(), plus = s.startsWith("+"); let d = s.replace(/\D/g, "");
    if (!plus && d.startsWith("00")) d = d.slice(2); else if (!plus && d.startsWith("0")) d = CC + d.slice(1); else if (!plus && d.length <= 10) d = CC + d;
    return d.length >= 9 && d.length <= 15 ? d : "";
  };
  const loginOf = d => d + "@" + DOM;
  const passOk = (p, d) => /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/.test(p || "") && String(p).replace(/\D/g, "") !== d;
  const PHONE_MSG = "Enter your phone number, starting with 0 or your country code, for example 0700 000 000 or +256700000000.";
  const PASS_MSG = "Choose a passcode with at least 8 characters, including letters and numbers, for example sunrise-bakery-42.";
  const PERM = { items: "products", studio: "designs", ai: "designs", enquiries: "enquiries", tasks: "tasks", sales: "sales", designs: "designs" };
  const DT = [["overview", "Overview"], ["items", "Products & services"], ["studio", "Brochures & posters"], ["ai", "Quecto AI"], ["enquiries", "Enquiries"], ["tasks", "Tasks"], ["sales", "Sales"], ["found", "Get found free"], ["designs", "My designs"], ["profile", "Profile"], ["team", "Team"]];
  const PERMS = [["products", "Products"], ["enquiries", "Enquiries"], ["tasks", "Tasks"], ["sales", "Sales"], ["designs", "Brochures, posters and AI"]];
  const spin = '<div class="spin mid" role="progressbar" aria-label="Loading"></div>';
  const lc = s => String(s || "").trim().toLowerCase();
  const q = async p => { const { data, error } = await p; if (error) { toast(error.message); error.shown = true; throw error; } return data; };
  const own = () => !!MY && MY.role === "owner", mgr = () => !!MY && (MY.role === "owner" || MY.role === "manager");
  const can = p => mgr() || (!!MY && MY.perms.includes(p));
  const dTabs = () => MY ? DT.filter(t => t[0] === "overview" || (t[0] === "team" ? own() : t[0] === "profile" || t[0] === "found" ? mgr() : can(PERM[t[0]]))) : [];
  const pubUrl = path => path ? sb.storage.from("business-media").getPublicUrl(path).data.publicUrl : "";
  const slugify = s => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "business";
  const pageLink = () => location.href.split("#")[0] + "#b/" + MY.biz.slug;
  const goto = h => { if (location.hash === h) draw(0); else location.hash = h; };
  const dsel = (name, opts, cur) => `<select name="${name}">${opts.map(o => `<option value="${o[0]}"${o[0] === cur ? " selected" : ""}>${o[1]}</option>`).join("")}</select>`;

  /* ===== Navigation: add the new pages to the existing router ===== */
  MAIN.length = 0; MAIN.push(["home", "Home"], ["discover", "Find businesses"], ["apps", "Apps"], ["privacy", "Privacy"]);
  FLOW.length = 0; FLOW.push(["home"], ["discover"], ["apps"], ["privacy", "visitors"], ["privacy", "owners"]);
  window.VDASH = window.VDASH || {};   // other files add their dashboard tabs here
  function syncFlow() {
    for (let i = FLOW.length - 1; i >= 0; i--) if (FLOW[i][0] === "d" || FLOW[i][0] === "account") FLOW.splice(i, 1);
    if (!ME) FLOW.push(["account", "signin"], ["account", "create"], ["account", "join"]);
    else if (MY) dTabs().forEach(t => FLOW.push(["d", t[0]]));
    else FLOW.push(["d", "overview"]);
  }
  route = function () {
    const [r, s] = location.hash.slice(1).split("/");
    if (r === "b" || r === "s") return ["b", s];
    if (r === "account" && s === "recovery" && ME && PENDING) return ["account", "recovery"];
    if (r === "account" && s === "forgot" && !ME) return ["account", "forgot"];
    if (r === "account" && s === "join" && !(ME && MY)) return ["account", "join"];
    if (r === "assistant" || r === "promote" || r === "list") {       // business tools need a sign-in
      const to = r === "assistant" ? "ai" : r === "promote" ? "found" : "overview";
      return ME ? ["d", dTabs().some(t => t[0] === to) ? to : "overview"] : ["account", r === "list" ? "create" : "signin"];
    }
    if (r === "d") return ME ? ["d", dTabs().some(t => t[0] === s) ? s : "overview"] : ["account", "signin"];
    if (r === "account") return ME ? ["d", "overview"] : ["account", s === "create" ? "create" : "signin"];
    return FLOW.find(y => y[0] === r && y[1] === s) || FLOW.find(y => y[0] === r) || FLOW[0];
  };
  tabs = function (r) {
    const k = r[0], s = r[1], on = x => x ? ' aria-current="page"' : "";
    const top = MAIN.map(m => [m[0], m[1], k === m[0] || (m[0] === "discover" && k === "b")]);
    top.push(ME ? ["d/overview", "Dashboard", k === "d"] : ["account/signin", "Sign in", k === "account"]);
    $("#main").innerHTML = top.map(x => `<a href="#${x[0]}"${on(x[2])}>${x[1]}</a>`).join("") + (ME ? '<a href="#home" data-vp="signout">Sign out</a>' : "");
    const sbar = k === "d" && MY ? dTabs().map(t => ["d/" + t[0], t[1], t[0] === s])
      : k === "account" && s !== "recovery" && s !== "forgot" ? [["account/signin", "Sign in", s === "signin"], ["account/create", "Create account", s === "create"], ["account/join", "Join a team", s === "join"]]
      : k === "privacy" ? [["privacy/visitors", "For visitors", s !== "owners"], ["privacy/owners", "For business owners", s === "owners"]] : null;
    $("#sub").hidden = !sbar;
    $("#sub").innerHTML = sbar ? sbar.map(x => `<a href="#${x[0]}"${on(x[2])}>${x[1]}</a>`).join("") : "";
    const grp = (t, items) => `<div class="mg"><div class="mh">${t}</div>${items.map(x => `<a href="#${x[0]}"${on(x[2])}>${x[1]}</a>`).join("")}</div>`;
    $("#menu").innerHTML = grp("Explore", [["home", "Home", k === "home"], ["discover", "Find businesses", k === "discover" || k === "b"], ["apps", "Apps", k === "apps"]])
      + grp("Privacy", [["privacy/visitors", "For visitors", k === "privacy" && s !== "owners"], ["privacy/owners", "For business owners", k === "privacy" && s === "owners"]])
      + (ME ? grp("Your business", [["d/overview", "Dashboard", k === "d"]]) + '<a href="#home" data-vp="signout">Sign out</a>'
        : grp("Account", [["account/signin", "Sign in", k === "account" && s === "signin"], ["account/create", "Create your business page", k === "account" && s === "create"], ["account/join", "Join a team", k === "account" && s === "join"]]));
    document.querySelectorAll(".tabs [aria-current]").forEach(a => a.scrollIntoView({ inline: "center", block: "nearest" }));
  };

  /* ===== Session and business ===== */
  async function setUser(u) {
    ME = u ? { id: u.id, login: String(u.email || "").split("@")[0] } : null; MY = null;
    if (ME && sb) {
      const o = await q(sb.from("businesses").select("*").eq("owner_id", ME.id).maybeSingle());
      if (o) MY = { biz: o, role: "owner", perms: [] };
      else { const m = await q(sb.from("members").select("role,perms,businesses(*)").eq("user_id", ME.id).limit(1).maybeSingle()); if (m && m.businesses) MY = { biz: m.businesses, role: m.role, perms: m.perms || [] }; }
    }
    syncFlow();
  }
  const reloadBiz = async () => { await setUser(ME && { id: ME.id, email: ME.login }); };
  async function newAccount(digits, pass) {   // creates the account and signs in; returns true on success
    const r = await sb.auth.signUp({ email: loginOf(digits), password: pass });
    if (r.error) { toast(/already/i.test(r.error.message) ? "That phone number already has an account. Sign in, or choose Forgot your passcode." : r.error.message); return false; }
    if (!r.data || !r.data.session) { toast("Account creation is not available right now. Please try again later."); return false; }
    await setUser(r.data.user); return true;
  }
  async function giveRecovery() { const code = genRecovery(); await q(sb.rpc("set_recovery", { p_code: code })); PENDING = code; goto("#account/recovery"); }
  async function makeBusiness(name, phone, show) {
    const base = slugify(name);
    for (let i = 0; i < 5; i++) {
      const slug = i ? base + "-" + Math.random().toString(36).slice(2, 6) : base;
      const { error } = await sb.from("businesses").insert({ owner_id: ME.id, slug, name, category: "Other", phone: show ? phone : "" });
      if (!error) { await reloadBiz(); await q(sb.from("account_private").insert({ business_id: MY.biz.id, phone })); return true; }
      if (!String(error.message).includes("slug")) { toast(error.message); return false; }
    }
    toast("Could not create the business. Please try again."); return false;
  }

  /* ===== Images: resized on the device before upload (this also removes hidden data such as GPS) ===== */
  const shrink = (file, max) => new Promise((res, rej) => {
    if (!file || !/^image\//.test(file.type)) return rej(new Error("Choose an image file"));
    const rd = new FileReader();
    rd.onload = () => { const im = new Image();
      im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); c.toBlob(b => b ? res(b) : rej(new Error("Could not process the image")), "image/jpeg", .85); };
      im.onerror = () => rej(new Error("Could not read that image")); im.src = rd.result; };
    rd.readAsDataURL(file);
  });
  async function upload(bucket, blob, prefix, type) {
    const path = `${MY.biz.id}/${prefix}-${Date.now()}${rnd(3).toLowerCase()}.${type === "image/png" ? "png" : "jpg"}`;
    await q(sb.storage.from(bucket).upload(path, blob, { contentType: type || "image/jpeg", upsert: false })); return path;
  }

  /* ===== Directory: published businesses join the list that Find businesses already searches ===== */
  async function dirLoad(force) {
    if (!sb || (dirAt && !force && Date.now() - dirAt < 60000)) return;
    try {
      const r = await q(sb.from("businesses").select("id,slug,name,category,about,country,city,area,address,phone,whatsapp,hours,logo_path,cover_path,offer_text,offer_until,offer_areas,products(name,description,price,kind,stock,image_path,active)").eq("published", true).limit(300));
      for (let i = BIZ.length - 1; i >= 0; i--) if (BIZ[i].db) BIZ.splice(i, 1);
      r.forEach(x => { const it = (x.products || []).filter(p => p.active);
        BIZ.push({ id: x.slug, db: true, bid: x.id, name: x.name, type: x.category, about: x.about, country: x.country, city: x.city, area: x.area, address: x.address, phone: x.phone, whatsapp: x.whatsapp, hours: x.hours, logo: pubUrl(x.logo_path), cover: pubUrl(x.cover_path), offer: x.offer_text ? { text: x.offer_text, until: x.offer_until || "", areas: String(x.offer_areas || "").split(",").map(s => s.trim()).filter(Boolean) } : null,
          products: it.map(p => [p.name, p.price == null ? "" : p.price]), items: it.map(p => ({ n: p.name, d: p.description, p: p.price, k: p.kind, s: p.stock, img: pubUrl(p.image_path) })) }); });
      dirAt = Date.now();
    } catch (e) { dirAt = dirAt || 1; }
    const k = route()[0]; if (k === "discover") { if ($("#res")) res(); loadFeed(); } else if (k === "b") draw(0);
  }
  const od = V.discover; V.discover = () => { dirLoad(); setTimeout(loadFeed, 0); return od().replace('<div id="res"></div>', '<div id="feed"></div><div id="res"></div>'); };
  async function loadFeed() {
    const el = $("#feed"); if (!el || !sb) return;
    try {
      const r = ((await sb.from("business_designs").select("path,title,kind,businesses(slug,name)").order("created_at", { ascending: false }).limit(12)).data || []).filter(d => d.businesses);
      el.innerHTML = r.length ? `<h2>Latest brochures and posters</h2><div class="strip">${r.map(d => `<a class="stripi" href="#b/${esc(d.businesses.slug)}"><img src="${esc(pubUrl(d.path))}" alt="${esc(d.title || d.businesses.name)}" loading="lazy"><span>${esc(d.businesses.name)}</span></a>`).join("")}</div>` : "";
    } catch (e) {}
  }
  async function loadDesigns(x) {
    try {
      const r = (await sb.from("business_designs").select("path,title,kind").eq("business_id", x.bid).order("created_at")).data || [], el = $("#bdesigns");
      if (el && r.length) el.innerHTML = `<h2>Brochures and posters</h2><div class="strip">${r.map(d => `<a class="stripi" href="${esc(pubUrl(d.path))}" target="_blank" rel="noopener"><img src="${esc(pubUrl(d.path))}" alt="${esc(d.title || x.name)}" loading="lazy"><span>${esc(d.title)}</span></a>`).join("")}</div>`;
    } catch (e) {}
  }

  async function loadGallery(x) {
    try {
      const r = (await sb.from("business_photos").select("path").eq("business_id", x.bid).order("created_at")).data || [], el = $("#bgallery");
      if (el && r.length) el.innerHTML = `<h2>Photos</h2><div class="gal">${r.map(p => `<a href="${esc(pubUrl(p.path))}" target="_blank" rel="noopener"><img src="${esc(pubUrl(p.path))}" alt="${esc(x.name)}" loading="lazy"></a>`).join("")}</div>`;
    } catch (e) {}
  }

  /* ===== Public pages ===== */
  V.b = id => {
    const x = byId(id);
    if (!x) return dirAt || !sb ? `<h1>Business not found</h1><p class="mu">This page may have been removed or not published yet.</p><a class="btn" href="#discover">Find businesses</a>` : spin;
    const wa = digits(x.whatsapp), where = locText(x), fix = reach("Hello Quecto, I want to report the page for " + x.name + " (" + link(x.id) + ").", "Report a page");
    const items = x.items || (x.products || []).map(p => ({ n: p[0], p: p[1] }));
    if (x.db) { setTimeout(() => loadGallery(x), 0); setTimeout(() => loadDesigns(x), 0); }
    const card = p => `<div class="card">${p.img ? `<img class="thumb" src="${esc(p.img)}" alt="${esc(p.n)}" loading="lazy">` : ""}<h3>${esc(p.n)}</h3>${p.k ? `<span class="pill">${esc(p.k)}</span> ` : ""}${p.s === 0 ? '<span class="pill ad">Out of stock</span>' : ""}
      ${p.d ? `<p class="mu">${esc(p.d)}</p>` : ""}${p.p !== undefined && p.p !== null && p.p !== "" ? `<p><b>${money(p.p)}</b></p>` : ""}${x.db ? `<button class="btn alt" data-vp="ask" data-n="${esc(p.n)}">Ask about this</button>` : ""}</div>`;
    return `<section class="hero cover" style="background-image:${esc(window.VArt ? VArt.cover(x) : "none")}">${x.logo ? `<img class="logo-img" src="${esc(x.logo)}" alt="${esc(x.name)} logo">` : ""}<h1>${esc(x.name)}</h1><p class="lead">${esc(x.about)}</p><p><span class="pill">${esc(x.type)}</span></p>
      ${where ? `<p class="mu">Location: ${esc(where)}</p>` : ""}${x.hours ? `<p class="mu">Open: ${esc(x.hours)}</p>` : ""}
      <div class="row">${x.phone ? `<a class="btn" href="${esc(telOf(x.phone))}">Call ${esc(x.phone)}</a>` : ""}${wa ? `<a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/${wa}">WhatsApp</a>` : ""}
      ${where ? `<a class="btn alt" target="_blank" rel="noopener" href="${esc(mapLink(x))}">Get directions</a>` : ""}</div></section>`
      + (offerOn(x) ? `<div class="offer"><b>${esc(x.offer.text)}</b><span class="pill ad">Offer</span></div>` : "")
      + (items.length ? `<h2>Products and services</h2><div class="grid">${items.map(card).join("")}</div>` : "")
      + (x.db ? '<div id="bdesigns"></div><div id="bgallery"></div>' : "")
      + (x.db ? `<h2>Send an enquiry</h2><form data-vp-form="enq" class="vf card"><input type="hidden" name="bid" value="${esc(x.bid)}"><input name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
        <textarea name="message" id="enq_m" required maxlength="1000" placeholder="What would you like to ask?">${esc(ENQ)}</textarea>
        <div class="two"><input name="name" placeholder="Your name (optional)" maxlength="80"><input name="contact" placeholder="Phone or email, only if you want a reply" maxlength="120"></div>
        <button class="btn">Send enquiry</button><p class="mu">Add contact details only if you want a reply.</p></form>` : "")
      + `<h2>Share this business</h2><div class="row"><a class="btn alt" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(x.name + " " + link(x.id))}">Share on WhatsApp</a><button class="btn alt" data-act="copy" data-v="${esc(link(x.id))}">Copy link</button></div>
      <p class="mu" style="margin-top:20px">${fix ? `<a href="${esc(fix)}" target="_blank" rel="noopener">Report this page</a>` : ""}</p>`;
  };
  V.apps = () => { setTimeout(loadApps, 0); return `<h1>Apps and downloads</h1><p class="lead">More from akorix.</p><div id="appsbody">${spin}</div>`; };
  async function loadApps() {
    const el = $("#appsbody"); if (!el) return; const none = '<p class="mu">More apps from akorix are coming soon.</p>';
    if (!sb) { el.innerHTML = none; return; }
    try {
      const r = await q(sb.from("apps").select("*").eq("verified", true).order("sort"));
      el.innerHTML = r.length ? `<div class="grid">${r.map(a => `<div class="card"><h3>${esc(a.name)}</h3><p class="mu">${esc(a.description)}</p>${/^https:\/\//.test(a.url) ? `<a class="btn" href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.platform || "Open")}</a>` : ""}</div>`).join("")}</div>` : none;
    } catch (e) { el.innerHTML = none; }
  }

  /* ===== Account pages ===== */
  V.account = s => {
    if (!sb) return "<h1>Accounts are unavailable</h1><p class=\"mu\">Please try again later.</p>";
    if (s === "recovery") return `<h1>Save your recovery code</h1><p class="lead">If you forget your passcode, this code lets you set a new one. It is shown only once.</p>
      <div class="card"><div class="keybox" id="keybox">${esc(PENDING)}</div><div class="row"><button class="btn" data-vp="copykey">Copy</button><a class="btn alt" target="_blank" rel="noopener" href="https://wa.me/${esc(ME ? ME.login : "")}?text=${encodeURIComponent("Quecto recovery code: " + PENDING)}">Send it to myself on WhatsApp</a><button class="btn alt" data-vp="dlkey">Download</button></div></div>
      <p class="mu">You sign in with <b>+${esc(ME ? ME.login : "")}</b> and your passcode. Keep this code where only you can see it.</p>
      <label class="chk"><input type="checkbox" id="keyok"> <span>I have saved my recovery code</span></label><div class="row"><button class="btn" data-vp="keysaved">Continue</button></div>`;
    const cr = s === "create", jn = s === "join", fg = s === "forgot";
    const phone = '<div><label for="vp_ph">Phone number</label><input id="vp_ph" name="phone" type="tel" inputmode="tel" autocomplete="username" placeholder="0700 000 000 or +256700000000" required></div>';
    const pass = lab => `<div><label for="vp_pw">${lab}</label><input id="vp_pw" name="pass" type="password" autocomplete="${cr || jn || fg ? "new-password" : "current-password"}" minlength="8" required></div><label class="chk"><input type="checkbox" data-vp-show> <span>Show passcode</span></label>`;
    return `<h1>${fg ? "Reset your passcode" : jn ? "Join a team" : cr ? "Create your business account" : "Sign in"}</h1>
      <p class="lead">${fg ? "Enter your phone number and the recovery code you saved." : jn ? "Enter the invitation code from your owner and choose a passcode." : cr ? "Free. Your company name, phone number and a passcode." : "Welcome back."}</p>
      <form data-vp-form="${fg ? "forgot" : jn ? "join" : cr ? "signup" : "signin"}" class="vf">
      ${cr ? '<div><label for="vp_n">Company name</label><input id="vp_n" name="name" required maxlength="120"></div>' : ""}
      ${jn ? '<div><label for="vp_code">Invitation code</label><input id="vp_code" name="code" placeholder="e.g. K7M2-Q9XP-D4TH" autocomplete="off" required></div>' : ""}
      ${phone}${fg ? '<div><label for="vp_rc">Recovery code</label><input id="vp_rc" name="code" placeholder="e.g. K7M2-Q9XP" autocomplete="off" required></div>' : ""}
      ${pass(fg ? "New passcode" : cr || jn ? "Choose a passcode" : "Passcode")}
      ${cr ? '<label class="chk"><input type="checkbox" name="public"> <span>Show my phone number on my public page</span></label><label class="chk"><input type="checkbox" name="agree" required> <span>I have read the <a href="privacy.html" target="_blank" rel="noopener">Privacy Policy</a></span></label>' : ""}
      <button class="btn">${fg ? "Reset passcode" : jn ? "Join the team" : cr ? "Create account" : "Sign in"}</button></form>
      ${!cr && !jn && !fg ? '<p class="mu"><a href="#account/forgot">Forgot your passcode?</a></p>' : ""}
      ${cr || jn ? '<p class="mu">Use at least 8 characters with letters and numbers, like sunrise-bakery-42.</p>' : ""}`;
  };

  /* ===== Dashboard ===== */
  V.d = s => { DASH = s; setTimeout(loadDash, 0); return `<div id="dbody">${spin}</div>`; };
  async function loadDash() {
    const el = $("#dbody"), tab = DASH; if (!el) return;
    try {
      const h = MY ? await (DV[tab] || window.VDASH[tab] || DV.overview)() : createBizHtml();
      if (DASH === tab && $("#dbody") === el) el.innerHTML = h;
    } catch (e) { if (!e.shown && $("#dbody") === el) el.innerHTML = '<p class="mu">Could not load this page. Please try again.</p>'; }
  }
  const createBizHtml = () => `<h1>Welcome</h1><p class="lead">Your account is not linked to a business yet.</p>
    <form data-vp-form="join" class="vf card"><h3>Joining a team?</h3><input name="code" placeholder="Invitation code, e.g. K7M2-Q9XP-D4TH" autocomplete="off" required><button class="btn">Join the team</button></form>
    <form data-vp-form="createbiz" class="vf card"><h3>Or create your own business</h3><input name="name" placeholder="Company name" required maxlength="120"><input name="phone" type="tel" placeholder="Business phone number" required>
    <label class="chk"><input type="checkbox" name="public"> <span>Show this number on my public page</span></label><button class="btn">Create business</button></form>`;
  const stat = (n, l) => `<div class="card"><h3>${n}</h3><p class="mu">${l}</p></div>`;
  const cnt = async (t, f) => { let r = sb.from(t).select("id", { count: "exact", head: true }).eq("business_id", MY.biz.id); if (f) r = f(r); const x = await r; if (x.error) throw x.error; return x.count || 0; };
  const rowOf = (inner, del) => `<div class="card"><div class="row" style="margin-top:0;justify-content:space-between;align-items:flex-start">${inner}${del || ""}</div></div>`;
  const delBtn = (t, id, img) => `<button class="btn alt" data-vp="del" data-t="${t}" data-id="${esc(id)}"${img ? ` data-img="${esc(img)}"` : ""}>Delete</button>`;
  const DV = {
    overview: async () => {
      const b = MY.biz, ok = [b.logo_path, b.about, b.phone || b.whatsapp];
      const hasRec = await sb.rpc("has_recovery").then(r => r.data === true, () => true);
      const [pc, ec, tc] = await Promise.all([can("products") ? cnt("products") : "", can("enquiries") ? cnt("enquiries", r => r.eq("status", "new")) : "", can("tasks") ? cnt("tasks", r => r.neq("status", "done")) : ""]);
      return `<h1>${esc(b.name)}</h1><p class="mu">${own() ? "Owner" : MY.role === "manager" ? "Manager" : "Staff"} · ${b.published ? "Your page is public" : "Your page is not public yet"}</p>
        <div class="grid">${pc !== "" ? stat(pc, "Products and services") : ""}${ec !== "" ? stat(ec, "New enquiries") : ""}${tc !== "" ? stat(tc, "Open tasks") : ""}</div>
        <div class="card"><h3>Your public page</h3><p class="mu">${b.published ? "Anyone with the link can see it." : "Review your page, then publish it when you are happy."}</p>
        <div class="row"><input readonly value="${esc(pageLink())}" aria-label="Page link"><button class="btn alt" data-act="copy" data-v="${esc(pageLink())}">Copy link</button></div>
        <div class="row"><a class="btn alt" href="#b/${esc(b.slug)}">Preview page</a>${mgr() ? `<button class="btn" data-vp="publish">${b.published ? "Unpublish" : "Publish page"}</button>` : ""}<a class="btn alt" href="#assistant">Open Quecto AI</a></div></div>
        <div class="card"><h3>Account security</h3><p class="mu">Signed in with +${esc(ME.login)}.</p>
          ${hasRec ? "" : '<p><b>You have no recovery code.</b> Create one so you can get back in if you forget your passcode.</p>'}
          <form data-vp-form="changepass" class="vf"><label for="np">Change passcode</label><input id="np" name="pass" type="password" autocomplete="new-password" minlength="8" placeholder="New passcode" required><button class="btn alt">Change passcode</button></form>
          <div class="row"><button class="btn alt" data-vp="newrecovery">${hasRec ? "Create a new recovery code" : "Create a recovery code"}</button></div></div>
        ${mgr() ? `<div class="card"><h3>Getting started</h3><ul class="pl"><li>${ok[0] ? "Done" : "To do"}: add a logo (Profile)</li><li>${ok[1] ? "Done" : "To do"}: write a short description (Profile)</li><li>${ok[2] ? "Done" : "To do"}: add a phone or WhatsApp number if you want calls (Profile)</li><li>${pc ? "Done" : "To do"}: add your first product or service</li><li>${b.published ? "Done" : "To do"}: publish your page</li></ul></div>` : ""}`;
    },
    items: async () => {
      const rows = await q(sb.from("products").select("*").eq("business_id", MY.biz.id).order("created_at", { ascending: false }));
      return `<h2>Products and services</h2><form data-vp-form="item" class="vf card"><div class="two">${dsel("kind", [["product", "Product"], ["service", "Service"]], "product")}<input name="name" placeholder="Name" required maxlength="120"></div>
        <input name="description" placeholder="Short description (optional)" maxlength="400"><div class="two"><input name="price" type="number" min="0" placeholder="Price in UGX (optional)"><input name="stock" type="number" min="0" placeholder="Stock (optional)"></div><button class="btn">Add</button></form>`
        + (rows.length ? rows.map(r => rowOf(`<div style="flex:1 1 220px">${r.image_path ? `<img class="thumb" src="${esc(pubUrl(r.image_path))}" alt="">` : ""}<b>${esc(r.name)}</b> <span class="pill">${r.kind}</span><p class="mu">${esc(r.description)}</p><p>${r.price == null ? "" : money(r.price)}</p>
          <div class="row"><label class="chk"><input type="checkbox" data-vp-chg="active" data-id="${r.id}"${r.active ? " checked" : ""}> Visible</label>
          <span class="chk">Stock <input type="number" min="0" style="width:90px" data-vp-chg="stock" data-id="${r.id}" value="${r.stock == null ? "" : r.stock}" aria-label="Stock"></span>
          <label class="btn alt">Photo<input type="file" accept="image/*" hidden data-vp-file="item" data-id="${r.id}"></label></div></div>`, delBtn("products", r.id, r.image_path))).join("") : '<p class="mu">Nothing yet. Add your first product or service above.</p>');
    },
    enquiries: async () => {
      const rows = await q(sb.from("enquiries").select("*,products(name)").eq("business_id", MY.biz.id).order("created_at", { ascending: false }).limit(100));
      return `<h2>Enquiries</h2>` + (rows.length ? rows.map(r => rowOf(`<div style="flex:1 1 220px"><p style="margin:0">${esc(r.message)}</p>
        <p class="mu">${r.products ? "About: " + esc(r.products.name) + " · " : ""}${r.name ? esc(r.name) + " · " : ""}${r.contact ? esc(r.contact) + " · " : "no contact given · "}${r.created_at.slice(0, 10)} · ${r.status === "new" ? "<b>New</b>" : "Done"}</p></div>`,
        `<div class="row" style="margin:0"><button class="btn alt" data-vp="enqstat" data-id="${r.id}" data-s="${r.status === "new" ? "done" : "new"}">${r.status === "new" ? "Mark done" : "Reopen"}</button>${delBtn("enquiries", r.id)}</div>`)).join("") : '<p class="mu">No enquiries yet.</p>');
    },
    tasks: async () => {
      const [rows, mem] = await Promise.all([q(sb.from("tasks").select("*").eq("business_id", MY.biz.id).order("created_at", { ascending: false })), own() ? q(sb.from("members").select("name,user_id").eq("business_id", MY.biz.id)) : Promise.resolve([])]);
      const who = new Map([[MY.biz.owner_id, own() ? "Me (owner)" : "Owner"]]);
      (mem || []).filter(m => m.user_id).forEach(m => who.set(m.user_id, m.name || "Team member"));
      if (!who.has(ME.id)) who.set(ME.id, "Me");
      return `<h2>Tasks</h2>` + (can("tasks") ? `<form data-vp-form="task" class="vf card"><input name="title" placeholder="What needs doing?" required maxlength="160"><input name="notes" placeholder="Notes (optional)" maxlength="600">
        <div class="two">${dsel("assigned", [["", "Not assigned yet"], ...who.entries()], "")}<input name="due" type="date"></div><button class="btn">Add task</button></form>` : "")
        + (rows.length ? rows.map(r => rowOf(`<div style="flex:1 1 220px"><b>${esc(r.title)}</b><p class="mu">${esc(r.notes)}${r.assigned_to ? " · " + esc(who.get(r.assigned_to) || "Team member") : ""}${r.due ? " · due " + r.due : ""}</p></div>`,
          `<div class="row" style="margin:0">${dsel("st", [["todo", "To do"], ["doing", "In progress"], ["done", "Done"]], r.status).replace("<select", `<select data-vp-chg="taskstatus" data-id="${r.id}" aria-label="Status"`)}${can("tasks") ? delBtn("tasks", r.id) : ""}</div>`)).join("") : '<p class="mu">No tasks yet.</p>');
    },
    sales: async () => {
      const rows = await q(sb.from("sales").select("*").eq("business_id", MY.biz.id).order("sold_on", { ascending: false }).limit(100));
      const mo = today().slice(0, 7), tot = rows.filter(r => r.sold_on.startsWith(mo)).reduce((a, r) => a + Number(r.amount), 0);
      return `<h2>Sales records</h2><div class="grid">${stat(money(tot), "Recorded this month")}</div>
        <form data-vp-form="sale" class="vf card"><input name="item" placeholder="What was sold?" required maxlength="160"><div class="two"><input name="qty" type="number" min="1" value="1" aria-label="Quantity"><input name="amount" type="number" min="0" placeholder="Amount (UGX)" required></div>
        <div class="two"><input name="sold_on" type="date" value="${today()}" required><input name="note" placeholder="Note (optional)" maxlength="300"></div><button class="btn">Record sale</button></form>`
        + (rows.length ? rows.map(r => rowOf(`<div style="flex:1 1 220px"><b>${esc(r.item)}</b> × ${r.qty}<p class="mu">${money(r.amount)} · ${r.sold_on}${r.note ? " · " + esc(r.note) : ""}</p></div>`, delBtn("sales", r.id))).join("") : '<p class="mu">No sales recorded yet.</p>');
    },
    designs: async () => {
      const [l, pubd] = await Promise.all([q(sb.storage.from("designs").list(MY.biz.id, { limit: 60, sortBy: { column: "created_at", order: "desc" } })), q(sb.from("business_designs").select("*").eq("business_id", MY.biz.id).order("created_at", { ascending: false }))]);
      const files = (l || []).filter(f => f.name && f.id);
      let urls = []; if (files.length) urls = await q(sb.storage.from("designs").createSignedUrls(files.map(f => `${MY.biz.id}/${f.name}`), 3600));
      return `<h2>My designs</h2><h3>On your public page</h3>` + (pubd.length ? `<div class="grid">${pubd.map(d => `<div class="card"><img class="thumb" src="${esc(pubUrl(d.path))}" alt="${esc(d.title)}"><p class="mu">${esc(d.title)}</p><button class="btn alt" data-vp="unpublish" data-id="${d.id}" data-path="${esc(d.path)}">Remove from my page</button></div>`).join("")}</div>` : '<p class="mu">Nothing published yet. Create one in Brochures & posters.</p>')
        + `<h3 style="margin-top:20px">Saved privately</h3>` + (files.length ? `<div class="grid">${files.map((f, i) => `<div class="card"><img class="thumb" src="${esc(urls[i].signedUrl)}" alt="${esc(f.name)}"><div class="row"><a class="btn alt" href="${esc(urls[i].signedUrl)}" target="_blank" rel="noopener">Open</a><button class="btn alt" data-vp="deldesign" data-name="${esc(f.name)}">Delete</button></div></div>`).join("")}</div>` : '<p class="mu">Nothing saved yet.</p>');
    },
    profile: async () => {
      const b = MY.biz, pp = own() ? ((await q(sb.from("account_private").select("phone").eq("business_id", b.id).maybeSingle())) || {}).phone || "" : "", f = (n, l, v, extra = "") => `<div><label for="pf_${n}">${l}</label><input id="pf_${n}" name="${n}" value="${esc(v)}" ${extra}></div>`;
      const photos = await q(sb.from("business_photos").select("*").eq("business_id", b.id).order("created_at"));
      return `<h2>Profile</h2><form data-vp-form="profile" class="vf card">${f("name", "Business name", b.name, "required maxlength=120")}${f("category", "Type of business", b.category, "required maxlength=80")}${f("about", "Short description", b.about, "maxlength=600")}
        <div class="two">${f("country", "Country", b.country)}${f("city", "City or town", b.city)}</div>${f("area", "Area or neighbourhood", b.area)}${f("address", "Street address (optional, shown publicly)", b.address)}
        <div class="two">${f("phone", "Phone (optional, shown publicly)", b.phone)}${f("whatsapp", "WhatsApp (optional, shown publicly)", b.whatsapp)}</div>${f("hours", "Opening hours (optional)", b.hours)}
        <h3>Current offer (optional)</h3>${f("offer_text", "Offer shown on your page", b.offer_text, "maxlength=200")}<div class="two">${f("offer_until", "Ends on", b.offer_until || "", "type=date")}${f("offer_areas", "Show it to people looking in (areas, separated by commas)", b.offer_areas)}</div>
        ${own() ? f("private_phone", "Private phone number (never shown publicly, used to help you recover your account)", pp) : ""}
        <label class="chk"><input type="checkbox" name="published"${b.published ? " checked" : ""}> Show my page publicly</label><button class="btn">Save profile</button>
        <p class="mu">Only publish details you are happy for everyone to see. Leave a field empty to keep it private.</p></form>
        <div class="card"><h3>Logo</h3>${b.logo_path ? `<img class="thumb" style="max-width:140px" src="${esc(pubUrl(b.logo_path))}" alt="Logo">` : '<p class="mu">No logo yet.</p>'}<label class="btn alt" style="margin-top:8px">Choose a logo<input type="file" accept="image/*" hidden data-vp-file="logo"></label></div>
        <div class="card"><h3>Cover photo</h3>${b.cover_path ? `<img class="thumb" style="max-width:320px" src="${esc(pubUrl(b.cover_path))}" alt="Cover photo">` : '<p class="mu">No cover photo yet.</p>'}
          <div class="row"><label class="btn alt">Choose a cover photo<input type="file" accept="image/*" hidden data-vp-file="cover"></label>${b.cover_path ? '<button class="btn alt" data-vp="rmcover">Remove</button>' : ""}</div></div>
        <div class="card"><h3>Photo gallery</h3>${photos.length ? `<div class="gal">${photos.map(p => `<div><img src="${esc(pubUrl(p.path))}" alt=""><button class="btn alt" style="margin-top:6px" data-vp="delphoto" data-id="${p.id}" data-path="${esc(p.path)}">Delete</button></div>`).join("")}</div>` : '<p class="mu">No photos yet.</p>'}
          <div class="row"><label class="btn alt">Add photos<input type="file" accept="image/*" multiple hidden data-vp-file="gallery"></label></div><p class="mu">Up to 8 photos.</p></div>
        ${own() ? `<div class="card"><h3>Delete my business</h3><p class="mu">Removes your page, products, enquiries, tasks, sales, team list and saved files for good.</p><button class="btn alt" data-vp="delbiz">Delete my business and all its data</button></div>` : ""}`;
    },
    team: async () => {
      const [mem, log] = await Promise.all([q(sb.from("members").select("*").eq("business_id", MY.biz.id).order("created_at")), q(sb.from("audit_log").select("action,created_at").eq("business_id", MY.biz.id).order("created_at", { ascending: false }).limit(15))]);
      const joinUrl = location.href.split("#")[0] + "#account/join";
      const share = m => `https://wa.me/?text=${encodeURIComponent(`Join ${MY.biz.name} on Quecto. Open ${joinUrl} and enter the invitation code ${m.invite_code}`)}`;
      return `<h2>Team</h2><form data-vp-form="member" class="vf card"><h3>Add a team member</h3><div class="two"><input name="name" placeholder="Their name" required maxlength="80">${dsel("role", [["staff", "Staff (only the tools you tick)"], ["manager", "Manager (everything except the team and deleting)"]], "staff")}</div>
        <div>${PERMS.map(p => `<label class="chk"><input type="checkbox" name="p_${p[0]}"> ${p[1]}</label>`).join("")}</div><button class="btn">Create invitation</button>
        <p class="mu">They join with a one-time code and choose their own passcode. Staff see only what you allow.</p></form>`
        + (mem.length ? mem.map(m => rowOf(`<div style="flex:1 1 220px"><b>${esc(m.name)}</b> <span class="pill">${m.role}</span>
          ${m.user_id ? '<p class="mu">Joined</p>' : `<p class="mu">Waiting to join. Invitation code: <b>${esc(m.invite_code)}</b></p><div class="row"><a class="btn alt" target="_blank" rel="noopener" href="${esc(share(m))}">Share on WhatsApp</a><button class="btn alt" data-act="copy" data-v="${esc(m.invite_code)}">Copy code</button><button class="btn alt" data-vp="recode" data-id="${m.id}">New code</button></div>`}
          ${m.role === "staff" ? `<div class="row">${PERMS.map(p => `<label class="chk"><input type="checkbox" data-vp-chg="perm" data-id="${m.id}" data-p="${p[0]}"${m.perms.includes(p[0]) ? " checked" : ""}> ${p[1]}</label>`).join("")}</div>` : '<p class="mu">Full access to the business tools.</p>'}</div>`, delBtn("members", m.id))).join("") : '<p class="mu">Just you so far.</p>')
        + `<h3 style="margin-top:20px">Recent activity</h3><div class="card">${log.length ? log.map(l => `<p class="mu" style="margin:4px 0">${l.created_at.slice(0, 16).replace("T", " ")} · ${esc(l.action)}</p>`).join("") : '<p class="mu">Nothing recorded yet.</p>'}</div>`;
    }
  };

  /* ===== Forms ===== */
  const FORMS = {
    signin: async d => {
      const ph = normPhone(d.phone); if (!ph) return toast(PHONE_MSG);
      const r = await sb.auth.signInWithPassword({ email: loginOf(ph), password: d.pass || "" });
      if (r.error) return toast("That phone number and passcode do not match.");
      await setUser(r.data.user); goto("#d/overview");
    },
    signup: async d => {
      const name = d.name.trim(), ph = normPhone(d.phone);
      if (!ph) return toast(PHONE_MSG); if (!passOk(d.pass, ph)) return toast(PASS_MSG);
      if (!(await newAccount(ph, d.pass))) return;
      if (!(await makeBusiness(name, "+" + ph, !!d.public))) return;
      await giveRecovery();
    },
    join: async d => {
      const code = String(d.code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (code.length < 10) return toast("Enter the invitation code from your owner.");
      let fresh = false;
      if (!ME) { const ph = normPhone(d.phone); if (!ph) return toast(PHONE_MSG); if (!passOk(d.pass, ph)) return toast(PASS_MSG); if (!(await newAccount(ph, d.pass))) return; fresh = true; }
      const r = await sb.rpc("claim_invite", { code: groups(code.slice(0, 12)) });
      if (r.error) { toast(r.error.message.includes("not valid") ? "That invitation code is not valid." : "Could not join. Please check the code and try again."); if (fresh) await giveRecovery(); return; }
      await reloadBiz(); toast("You have joined the team."); if (fresh) await giveRecovery(); else goto("#d/overview");
    },
    forgot: async d => {
      const ph = normPhone(d.phone); if (!ph) return toast(PHONE_MSG); if (!passOk(d.pass, ph)) return toast(PASS_MSG);
      const r = await sb.rpc("recover_account", { p_email: loginOf(ph), p_code: d.code || "", p_new: d.pass });
      if (r.error || r.data !== true) return toast("We could not reset the passcode. Check the phone number and recovery code, or contact us.");
      toast("Passcode changed. Sign in with your new passcode."); goto("#account/signin");
    },
    changepass: async d => { if (!passOk(d.pass, ME.login)) return toast(PASS_MSG); await q(sb.auth.updateUser({ password: d.pass })); toast("Passcode changed."); const f = $("#np"); if (f) f.value = ""; },
    createbiz: async d => {
      const ph = normPhone(d.phone); if (!ph) return toast(PHONE_MSG);
      if (await makeBusiness(d.name.trim(), "+" + ph, !!d.public)) { toast("Business created. Add the details, then publish."); goto("#d/overview"); }
    },
    profile: async d => {
      await q(sb.from("businesses").update({ name: d.name.trim(), category: d.category.trim(), about: d.about.trim(), country: d.country.trim(), city: d.city.trim(), area: d.area.trim(), address: d.address.trim(), phone: d.phone.trim(), whatsapp: d.whatsapp.trim(), hours: d.hours.trim(), offer_text: (d.offer_text || "").trim(), offer_until: d.offer_until || null, offer_areas: (d.offer_areas || "").trim(), published: !!d.published }).eq("id", MY.biz.id));
      if (own() && d.private_phone !== undefined) await q(sb.from("account_private").update({ phone: d.private_phone.trim() }).eq("business_id", MY.biz.id));
      await reloadBiz(); dirLoad(true); toast("Saved"); loadDash();
    },
    item: async d => { await q(sb.from("products").insert({ business_id: MY.biz.id, kind: d.kind, name: d.name.trim(), description: d.description.trim(), price: d.price === "" ? null : +d.price, stock: d.stock === "" ? null : +d.stock })); dirLoad(true); loadDash(); },
    task: async d => { await q(sb.from("tasks").insert({ business_id: MY.biz.id, title: d.title.trim(), notes: d.notes.trim(), assigned_to: d.assigned || null, due: d.due || null, created_by: ME.id })); loadDash(); },
    sale: async d => { await q(sb.from("sales").insert({ business_id: MY.biz.id, item: d.item.trim(), qty: +d.qty, amount: +d.amount, sold_on: d.sold_on, note: d.note.trim(), created_by: ME.id })); loadDash(); },
    member: async d => {
      const perms = PERMS.map(p => p[0]).filter(p => d["p_" + p]);
      await q(sb.from("members").insert({ business_id: MY.biz.id, name: d.name.trim(), role: d.role, perms, invite_code: genCode() })); toast("Invitation created. Give them the code."); loadDash();
    },
    enq: async d => {
      if (d.website) return toast("Enquiry sent");  // hidden field: bots fill it in
      const { error } = await sb.from("enquiries").insert({ business_id: d.bid, message: d.message.trim(), name: (d.name || "").trim(), contact: (d.contact || "").trim() });
      if (error) return toast(error.message.includes("Too many") ? error.message : "Could not send your enquiry. Please try again.");
      ENQ = ""; toast("Enquiry sent. Thank you!"); const m = $("#enq_m"); if (m) m.form.reset();
    }
  };

  /* ===== Events ===== */
  const fail = x => { if (!x.shown) toast("Something went wrong. Please try again."); };
  document.addEventListener("submit", async e => {
    const f = e.target.closest("[data-vp-form]"); if (!f) return; e.preventDefault();
    if (!sb) return toast("This feature is not available right now.");
    const btn = f.querySelector("button"); if (btn) btn.disabled = true;
    try { await FORMS[f.dataset.vpForm](Object.fromEntries(new FormData(f))); } catch (x) { fail(x); }
    if (btn) btn.disabled = false;
  });
  const VP = {
    signout: async () => { await sb.auth.signOut(); await setUser(null); location.hash = "#home"; draw(0); },
    keysaved: () => { if (!$("#keyok") || !$("#keyok").checked) return toast("Tick the box to confirm you have saved your recovery code."); PENDING = ""; goto("#d/overview"); },
    copykey: () => { try { navigator.clipboard.writeText(PENDING); toast("Copied. Now save it somewhere safe."); } catch (x) { toast("Select the code and copy it by hand."); } },
    dlkey: () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([`Quecto recovery code${MY ? " for " + MY.biz.name : ""}\n\n${PENDING}\n\nSign in number: +${ME ? ME.login : ""}\nKeep this private. It lets you set a new passcode if you forget yours.\n`], { type: "text/plain" })); a.download = "Quecto-recovery-code.txt"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); },
    newrecovery: async () => { await giveRecovery(); },
    recode: async b => { await q(sb.from("members").update({ invite_code: genCode() }).eq("id", b.dataset.id)); loadDash(); },
    publish: async () => { if (!MY.biz.published && (MY.biz.category === "Other" || !MY.biz.city)) return toast("Before publishing, add your type of business and city in Profile."); await q(sb.from("businesses").update({ published: !MY.biz.published }).eq("id", MY.biz.id)); await reloadBiz(); dirLoad(true); loadDash(); },
    ask: b => { ENQ = "I would like to ask about: " + b.dataset.n + ". "; const m = $("#enq_m"); if (m) { m.value = ENQ; m.focus(); m.scrollIntoView({ block: "center" }); } },
    enqstat: async b => { await q(sb.from("enquiries").update({ status: b.dataset.s }).eq("id", b.dataset.id)); loadDash(); },
    del: async b => {
      const t = b.dataset.t; if (!["products", "enquiries", "tasks", "sales", "members"].includes(t)) return;
      if (!window.confirm("Delete this? This cannot be undone.")) return;
      await q(sb.from(t).delete().eq("id", b.dataset.id));
      if (b.dataset.img) await sb.storage.from("business-media").remove([b.dataset.img]);
      if (t === "products") dirLoad(true); loadDash();
    },
    unpublish: async b => { await q(sb.from("business_designs").delete().eq("id", b.dataset.id)); await sb.storage.from("business-media").remove([b.dataset.path]); dirLoad(true); loadDash(); },
    rmcover: async () => { const p = MY.biz.cover_path; await q(sb.from("businesses").update({ cover_path: "" }).eq("id", MY.biz.id)); if (p) await sb.storage.from("business-media").remove([p]); await reloadBiz(); dirLoad(true); loadDash(); },
    delphoto: async b => { await q(sb.from("business_photos").delete().eq("id", b.dataset.id)); await sb.storage.from("business-media").remove([b.dataset.path]); loadDash(); },
    deldesign: async b => { if (!window.confirm("Delete this design?")) return; await q(sb.storage.from("designs").remove([`${MY.biz.id}/${b.dataset.name}`])); loadDash(); },
    delbiz: async () => {
      if (!own() || !window.confirm("Delete your business and all its data? This cannot be undone.")) return;
      const id = MY.biz.id;
      for (const bk of ["business-media", "designs"]) { const l = await sb.storage.from(bk).list(id, { limit: 1000 }); if (l.data && l.data.length) await sb.storage.from(bk).remove(l.data.map(f => `${id}/${f.name}`)); }
      await q(sb.from("businesses").delete().eq("id", id)); await reloadBiz(); dirLoad(true); toast("Your business and its data were deleted."); goto("#d/overview");
    }
  };
  document.addEventListener("click", async e => {
    const b = e.target.closest("[data-vp]"); if (!b || !VP[b.dataset.vp]) return; e.preventDefault();
    if (!sb) return; try { await VP[b.dataset.vp](b); } catch (x) { fail(x); }
  });
  document.addEventListener("change", async e => {
    const t = e.target;
    try {
      if (t.dataset.vpShow !== undefined) { const p = $("#vp_pw"); if (p) p.type = t.checked ? "text" : "password"; return; }
      if (t.dataset.vpChg) {
        const k = t.dataset.vpChg, id = t.dataset.id;
        if (k === "active") await q(sb.from("products").update({ active: t.checked }).eq("id", id));
        else if (k === "stock") await q(sb.from("products").update({ stock: t.value === "" ? null : Math.max(0, +t.value) }).eq("id", id));
        else if (k === "taskstatus") await q(sb.from("tasks").update({ status: t.value }).eq("id", id));
        else if (k === "perm") { const m = (await q(sb.from("members").select("perms").eq("id", id).single())).perms || [], p = t.dataset.p; await q(sb.from("members").update({ perms: t.checked ? [...new Set([...m, p])] : m.filter(x => x !== p) }).eq("id", id)); }
        if (k === "active" || k === "stock") dirLoad(true);
        toast("Saved");
      } else if (t.dataset.vpFile) {
        const f = t.files && t.files[0]; if (!f) return; toast("Uploading…");
        if (t.dataset.vpFile === "item") { const path = await upload("business-media", await shrink(f, 1200), "p", "image/jpeg"); await q(sb.from("products").update({ image_path: path }).eq("id", t.dataset.id)); }
        else if (t.dataset.vpFile === "logo") { const path = await upload("business-media", await shrink(f, 600), "logo", "image/jpeg"); await q(sb.from("businesses").update({ logo_path: path }).eq("id", MY.biz.id)); await reloadBiz(); }
        else if (t.dataset.vpFile === "cover") { const path = await upload("business-media", await shrink(f, 1600), "cover", "image/jpeg"); await q(sb.from("businesses").update({ cover_path: path }).eq("id", MY.biz.id)); await reloadBiz(); }
        else if (t.dataset.vpFile === "gallery") { for (const g of Array.from(t.files).slice(0, 8)) { const path = await upload("business-media", await shrink(g, 1400), "g", "image/jpeg"); await q(sb.from("business_photos").insert({ business_id: MY.biz.id, path })); } }
        dirLoad(true); toast("Photo saved"); loadDash();
      }
    } catch (x) { fail(x); if (x && !x.shown && x.message) toast(x.message); }
  });

  /* ===== Hooks for Quecto AI ===== */
  window.vaToken = async () => { if (!sb) return ""; const { data } = await sb.auth.getSession(); return data.session ? data.session.access_token : ""; };
  window.vaSignedIn = () => !!MY;
  window.vaPub = pubUrl;
  window.vaBiz = () => MY ? { biz: MY.biz, role: MY.role } : null;
  window.vaProducts = async () => (await q(sb.from("products").select("*").eq("business_id", MY.biz.id).eq("active", true).order("created_at", { ascending: false }))).map(p => ({ id: p.id, n: p.name, d: p.description, p: p.price, s: p.stock, k: p.kind, img: pubUrl(p.image_path) }));
  window.vaPublish = async (blob, title, kind) => { const path = await upload("business-media", blob, "d", "image/jpeg"); await q(sb.from("business_designs").insert({ business_id: MY.biz.id, path, title, kind })); dirLoad(true); };
  window.vaCanSave = () => !!MY && can("designs");
  window.vaSave = async (blob, name) => { const path = `${MY.biz.id}/${name}-${Date.now()}.png`; await q(sb.storage.from("designs").upload(path, blob, { contentType: "image/png", upsert: false })); toast("Saved to your business. Find it under Saved designs."); };

  /* ===== Styles ===== */
  const st = document.createElement("style");
  st.textContent = `.vf{display:grid;gap:12px;max-width:520px;margin-top:14px}.vf.card{max-width:none}.hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
.thumb{display:block;max-width:100%;max-height:150px;border-radius:10px;margin-bottom:8px;object-fit:cover}.logo-img{display:block;max-height:80px;max-width:180px;margin-bottom:10px;border-radius:10px}
select[data-vp-chg]{width:auto}.card .row{margin-top:8px}.strip{display:flex;gap:12px;overflow-x:auto;padding-bottom:8px}.stripi{flex:0 0 170px;text-decoration:none;color:inherit}.stripi img{width:170px;height:226px;object-fit:cover;border-radius:12px;border:1px solid var(--ln);display:block}.stripi span{display:block;font-size:14px;margin-top:4px}.keybox{font:700 21px/1.6 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.05em;word-break:break-all;padding:14px;background:var(--field);border:1.5px dashed var(--pr);border-radius:12px;text-align:center}`;
  document.head.appendChild(st);

  /* ===== Start ===== */
  if (sb) {
    sb.auth.onAuthStateChange((ev, session) => {
      if (ev === "SIGNED_OUT" && ME) setTimeout(async () => { await setUser(null); draw(0); }, 0);
    });
  }
  syncFlow();
  (async () => {
    try { if (sb) { const { data } = await sb.auth.getSession(); if (data.session) await setUser(data.session.user); } } catch (e) {}
    try { cur = idx(route()); } catch (e) {}
    draw(0); dirLoad();
  })();
})();
