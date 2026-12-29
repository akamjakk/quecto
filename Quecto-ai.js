"use strict";
/* Quecto AI: Create. Design. Advise. Grow.  A product of akorix.
   Plugs into the Quecto website without rebuilding it. Nothing is stored: photos and results stay on the user's device.
   AI wording comes from Google Gemini through the Worker (worker.js). Designs and 3D are drawn by this file, so they cost nothing. */
(function () {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const VT = { tab: "advise", hist: [], photo: "", small: "", bri: 1, con: 1, sat: 1, seed: 0, spec: null, note: "", last2d: null, d3: "prism", ok: false };
  let uid = 0;
  const aiOn = () => !!AI_URL && !!window.vaSignedIn && window.vaSignedIn();
  const num = id => parseFloat(val(id)) || 0;
  const f1 = (n, d = 1) => isFinite(n) ? n.toFixed(d) : "n/a";
  const slug = s => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "design";
  const setOut = h => { const o = $("#ai_out"); if (o) o.innerHTML = h; };
  const spin = '<div class="spin mid" role="progressbar" aria-label="Working"></div>';
  const priceFmt = x => /^[\d,\s]+$/.test(x) ? money(x.replace(/[^\d]/g, "")) : x;
  const filt = () => `brightness(${VT.bri}) contrast(${VT.con}) saturate(${VT.sat})`;
  const copyable = (title, text, note) => { const id = "vx" + (++uid); return `<div class="card"><h3>${esc(title)}</h3><pre class="pre" id="${id}">${esc(text)}</pre><button class="btn alt" data-act="copyblock" data-t="${id}">Copy</button>${note ? `<p class="mu">${esc(note)}</p>` : ""}</div>`; };
  const msgOf = e => e.message === "setup" ? "Gemini AI is not available right now." : e.message === "code" ? "Sign in to use Gemini AI." : e.message;
  const gate = () => { if (aiOn() && !($("#ai_ok") && $("#ai_ok").checked)) { toast("Tick the box to confirm you understand how Quecto AI uses your text"); return false; } return true; };

  /* ===== Talking to Gemini through the Worker ===== */
  async function gem(mode, extra = {}) {
    if (!AI_URL) throw new Error("setup");
    const tok = window.vaToken ? await window.vaToken() : ""; if (!tok) throw new Error("code");
    let r;
    try { r = await fetch(AI_URL, { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + tok }, body: JSON.stringify({ mode, biz: aiBiz(), ...extra }) }); }
    catch (x) { throw new Error("Could not reach Quecto AI. Check your connection."); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) { if (j.status) console.warn("Quecto AI status", j.status); throw new Error(j.error || "Quecto AI is busy. Please try again."); }
    return j;
  }

  /* ===== Built-in fallbacks (free, offline) ===== */
  const KINDS = { product: "Product description", advert: "Advertisement description", social: "Social media post", slogan: "Marketing slogans", promo: "Promotional message", campaign: "Campaign ideas" };
  function localContent(k, b, f) {
    const n = f || b.name, tl = b.type.toLowerCase(), pl = placeOf(b), d = b.different, ph = b.phone ? " Call or WhatsApp " + b.phone + "." : "";
    const tag = "#" + slug(b.type).replace(/-/g, "") + (pl ? " #" + slug(pl).replace(/-/g, "") : "");
    const L = {
      product: [`${n}: ${d ? cap(d) + ". " : ""}Made for ${b.customers || "everyday customers"}${pl ? " in " + pl : ""}. Ask us for today's price.`],
      advert: [`Looking for a ${tl}${pl ? " in " + pl : ""}? Visit ${b.name}. ${d ? cap(d) + "." : ""}${ph}`],
      social: [`New at ${b.name}! ${n}${d ? ", " + d : ""}. Come and see us${pl ? " in " + pl : ""}.${ph} ${tag}`],
      slogan: [...new Set([0, 1, 2, 3, 4, 5, 6, 7].map(i => engineCopy(b, i).tagline))].slice(0, 5),
      promo: [`Special at ${b.name}${b.special ? ": " + b.special : ""}! This week only.${b.phone ? " Call or WhatsApp " + b.phone + " to order." : " Visit us today."}`],
      campaign: ["1. Weekend offer: one simple deal, promoted on your WhatsApp status.", "2. Review drive: ask 5 happy customers for a Google review.", "3. Bring a friend: a small reward when a customer brings someone new.", `4. Behind the scenes: post photos of how your ${tl} is made or done.`]
    };
    return L[k].join("\n");
  }

  /* ===== Product photo: stays on this device ===== */
  function loadPhoto(file) {
    if (!file || !/^image\//.test(file.type)) return toast("Choose an image file");
    const rd = new FileReader();
    rd.onload = () => {
      const im = new Image();
      im.onload = () => {
        const enc = (m, q) => { const k = Math.min(1, m / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", q); };
        VT.photo = enc(1400, .88); VT.small = enc(640, .8); const b = $("#vai_photo"); if (b) b.innerHTML = photoBox(); toast("Photo ready. It stays on your device.");
      };
      im.onerror = () => toast("Could not read that photo"); im.src = rd.result;
    };
    rd.readAsDataURL(file);
  }
  const photoBox = () => `<label for="vp">Product photo (optional, stays on your device)</label><input type="file" id="vp" accept="image/*">
    ${VT.photo ? `<div class="row"><img id="vpv" src="${VT.photo}" alt="Your product photo" style="max-width:160px;max-height:160px;border-radius:10px;filter:${filt()}">
    <div style="flex:1 1 200px"><label for="e_b">Brightness</label><input type="range" id="e_b" min="0.7" max="1.4" step="0.05" value="${VT.bri}" data-e="bri">
    <label for="e_c">Contrast</label><input type="range" id="e_c" min="0.7" max="1.4" step="0.05" value="${VT.con}" data-e="con">
    <label for="e_s">Colour</label><input type="range" id="e_s" min="0" max="2" step="0.1" value="${VT.sat}" data-e="sat">
    <div class="row"><button class="btn alt" data-vai="rmphoto">Remove photo</button>${AI_URL ? '<button class="btn alt" data-vai="photo">AI photo tips</button>' : ""}</div></div></div>
    <p class="mu">Used exactly as it is. Hidden data such as GPS location is removed.</p>` : ""}`;

  /* ===== 2D design engine (SVG): posters, flyers, cards, social graphics, banners ===== */
  const FMT = { poster: [1080, 1350, "Poster"], flyer: [1240, 1754, "Flyer (A4/A5)"], social: [1080, 1080, "Social media post"], story: [1080, 1920, "Story"], card: [1050, 600, "Business card"], banner: [1200, 628, "Ad banner"] };
  const ZS = { poster: 1, flyer: 1.1, social: .95, story: 1, card: .56, banner: .72 };
  const MOODS = { bold: [6, 0, 7], elegant: [5, 3, 6], friendly: [1, 3, 4], fresh: [4, 1, 7], warm: [2, 5, 3] };
  const wrap = (t, max) => { const w = String(t || "").split(/\s+/).filter(Boolean), L = []; let c = ""; for (const x of w) { if (c && (c + " " + x).length > max) { L.push(c); c = x; } else c = c ? c + " " + x : x; } if (c) L.push(c); return L; };
  const inkOn = c => { const n = parseInt(c.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 > .6 ? "#111827" : "#ffffff"; };
  function tb(t, x, y, w, fs, o) {
    let f = fs, L;
    for (let i = 0; i < 6; i++) { L = wrap(t, Math.max(4, Math.floor(w / (f * .52)))); if (L.length <= o.lines) break; f = Math.round(f * .88); }
    L = L.slice(0, o.lines); const lh = 1.2;
    return { h: L.length * f * lh, svg: L.length ? `<text x="${x}" y="${Math.round(y + f)}" font-size="${Math.round(f)}" font-weight="${o.wt || 400}" fill="${o.fill}" text-anchor="${o.anchor}">${L.map((l, i) => `<tspan x="${x}" dy="${i ? Math.round(f * lh) : 0}">${esc(l)}</tspan>`).join("")}</text>` : "" };
  }
  function stack(items, x, w, anchor, maxH, z) {
    let sc = 1, out = "", h = 0;
    for (let t = 0; t < 8; t++) {
      out = ""; h = 0;
      for (const it of items) {
        if (it.cta) {
          const fs = Math.round(it.fs * z * sc), pw = Math.round(it.cta.length * fs * .58 + fs * 2.2), bh = Math.round(fs * 2.1), cx = anchor === "middle" ? x : x + pw / 2;
          out += `<rect x="${Math.round(cx - pw / 2)}" y="${Math.round(h)}" width="${pw}" height="${bh}" rx="${Math.round(bh / 2)}" fill="${it.bg}"/><text x="${Math.round(cx)}" y="${Math.round(h + bh / 2 + fs * .35)}" font-size="${fs}" font-weight="700" fill="${it.ink}" text-anchor="middle">${esc(it.cta)}</text>`;
          h += bh + it.gap * z * sc;
        } else { const r = tb(it.text, x, h, w, it.fs * z * sc, { fill: it.fill, wt: it.wt, anchor, lines: it.lines }); out += r.svg; h += r.h + it.gap * z * sc; }
      }
      if (h <= maxH) break; sc *= .88;
    }
    return { svg: out, h };
  }
  function svgDesign(s, fk, seed, b) {
    const [W, H] = FMT[fk], z = ZS[fk], r = rng(hash((s.headline || "x") + "|" + fk) + seed * 977), pick = a => a[Math.floor(r() * a.length)];
    const col = val("ai_col"), mi = MOODS[s.mood] ? pick(MOODS[s.mood]) : Math.floor(r() * PAL.length);
    const [p, a, soft] = PAL[/^\d+$/.test(col) ? +col : mi], aInk = inkOn(a);
    const font = pick(FONTS).replace(/"/g, "'"), ph = VT.photo, land = W > H * 1.2, full = H >= 1300;
    const lay = ph ? pick(land ? ["left", "bleed"] : ["top", "bleed", "circle"]) : pick(land ? ["typeL", "type"] : ["type", "type2"]);
    const contact = [b.phone, b.area && b.area.split(",").slice(-2).join(",").trim()].filter(Boolean).join("   ·   ");
    const items = (ink, sub) => [
      { text: s.headline, fs: 84, fill: ink, wt: 800, lines: land ? 2 : 3, gap: 18 },
      { text: s.subline, fs: 38, fill: sub, lines: 2, gap: 26 },
      ...(full && s.body ? [{ text: s.body, fs: 30, fill: sub, lines: 3, gap: 22 }] : []),
      ...(full ? (s.bullets || []).slice(0, 3).map(t => ({ text: "•  " + t, fs: 32, fill: ink, lines: 1, gap: 10 })) : []),
      ...(s.cta ? [{ cta: s.cta, fs: 34, bg: a, ink: aInk, gap: 26 }] : []),
      ...(contact ? [{ text: contact, fs: 28, fill: sub, wt: 600, lines: 1, gap: 0 }] : [])
    ];
    const filter = `<filter id="pf" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="${VT.sat}"/><feComponentTransfer><feFuncR type="linear" slope="${VT.con * VT.bri}" intercept="${(1 - VT.con) / 2}"/><feFuncG type="linear" slope="${VT.con * VT.bri}" intercept="${(1 - VT.con) / 2}"/><feFuncB type="linear" slope="${VT.con * VT.bri}" intercept="${(1 - VT.con) / 2}"/></feComponentTransfer></filter>`;
    const img = (x, y, w, h, clip) => `<image xlink:href="${ph}" x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.round(w)}" height="${Math.round(h)}" preserveAspectRatio="xMidYMid slice" filter="url(#pf)"${clip ? ` clip-path="url(#${clip})"` : ""}/>`;
    const dec = () => { const v = pick([0, 1, 2]); return v === 0 ? `<circle cx="${W * .88}" cy="${H * .12}" r="${W * .34}" fill="${a}" opacity=".22"/><circle cx="${W * .1}" cy="${H * .95}" r="${W * .28}" fill="#fff" opacity=".08"/>` : v === 1 ? `<rect x="${W * .55}" y="${-H * .1}" width="${W * .6}" height="${H * 1.3}" fill="${a}" opacity=".16" transform="rotate(18 ${W / 2} ${H / 2})"/>` : `<circle cx="${W * .15}" cy="${H * .1}" r="${W * .22}" fill="${a}" opacity=".25"/><circle cx="${W * .92}" cy="${H * .88}" r="${W * .3}" fill="#fff" opacity=".1"/>`; };
    let bg = "", txt = "";
    if (lay === "top") {
      const t = Math.round(H * (fk === "story" ? .45 : .5)), st = stack(items("#ffffff", "#e2e8f0"), W / 2, W * .84, "middle", H - t - 90 * z, z);
      bg = `<rect width="${W}" height="${H}" fill="${p}"/>${img(0, 0, W, t)}<rect y="${t}" width="${W}" height="${Math.round(14 * z)}" fill="${a}"/>`;
      txt = `<g transform="translate(0,${Math.round(t + 40 * z + Math.max(0, (H - t - 80 * z - st.h) / 2))})">${st.svg}</g>`;
    } else if (lay === "bleed") {
      const st = stack(items("#ffffff", "#e5e7eb"), 70 * z, W - 140 * z, "start", H * .62, z);
      bg = `${img(0, 0, W, H)}<defs><linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset=".25" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="${p}" stop-opacity=".96"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#gd)"/>`;
      txt = `<g transform="translate(0,${Math.round(H - st.h - 70 * z)})">${st.svg}</g>`;
    } else if (lay === "circle") {
      const cr = Math.round(Math.min(W * .3, H * .2)), cy = Math.round(cr + 90 * z), top = cy + cr + 50 * z, st = stack(items(p, "#475569"), W / 2, W * .84, "middle", H - top - 50 * z, z);
      bg = `<rect width="${W}" height="${H}" fill="${soft}"/><circle cx="${W / 2}" cy="${cy}" r="${Math.round(cr + 14 * z)}" fill="${a}"/><clipPath id="cc"><circle cx="${W / 2}" cy="${cy}" r="${cr}"/></clipPath>${img(W / 2 - cr, cy - cr, cr * 2, cr * 2, "cc")}`;
      txt = `<g transform="translate(0,${Math.round(top)})">${st.svg}</g>`;
    } else if (lay === "left") {
      const pw = Math.round(W * .42), x0 = pw + 50 * z, st = stack(items("#ffffff", "#e2e8f0"), x0, W - x0 - 40 * z, "start", H - 60 * z, z);
      bg = `<rect width="${W}" height="${H}" fill="${p}"/>${img(0, 0, pw, H)}<rect x="${pw}" width="${Math.round(10 * z)}" height="${H}" fill="${a}"/>`;
      txt = `<g transform="translate(0,${Math.round(Math.max(30 * z, (H - st.h) / 2))})">${st.svg}</g>`;
    } else if (lay === "type") {
      const st = stack(items("#ffffff", "#e2e8f0"), W / 2, W * .8, "middle", H * .84, z);
      bg = `<rect width="${W}" height="${H}" fill="${p}"/>${dec()}`;
      txt = `<g transform="translate(0,${Math.round(Math.max(30 * z, (H - st.h) / 2))})">${st.svg}</g>`;
    } else {
      const st = stack(items(p, "#475569"), 90 * z, W - 150 * z, "start", H * .84, z);
      bg = `<rect width="${W}" height="${H}" fill="${soft}"/><rect width="${Math.round(26 * z)}" height="${H}" fill="${p}"/><rect x="${Math.round(26 * z)}" width="${Math.round(8 * z)}" height="${H}" fill="${a}"/><circle cx="${W * .92}" cy="${H * .1}" r="${W * .18}" fill="${a}" opacity=".18"/>`;
      txt = `<g transform="translate(0,${Math.round(Math.max(30 * z, (H - st.h) / 2))})">${st.svg}</g>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="${font}"><defs>${filter}</defs>${bg}${txt}</svg>`;
  }
  function savePng(d, keep) {
    const img = new Image();
    img.onload = () => { const c = document.createElement("canvas"); c.width = d.W; c.height = d.H; c.getContext("2d").drawImage(img, 0, 0, d.W, d.H);
      c.toBlob(bl => { if (keep) return window.vaSave(bl, d.name).catch(() => {}); const a = document.createElement("a"); a.href = URL.createObjectURL(bl); a.download = d.name + ".png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); }, "image/png"); };
    img.onerror = () => toast("Could not export a PNG here. Use Print or save as PDF instead.");
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(d.svg);
  }

  /* ===== 3D showcase: a rotating prism or catalogue ring, exported as one standalone HTML file ===== */
  function html3d(cards, th, title) {
    const css = `*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:linear-gradient(160deg,${th[2]},#fff);font-family:system-ui,sans-serif;color:#0f172a;--cw:min(240px,64vw);--ch:calc(var(--cw)*1.4)}
.st{width:100%;height:calc(var(--ch) + 70px);perspective:1100px;display:flex;align-items:center;justify-content:center;touch-action:none;cursor:grab;overflow:hidden}
.ring{position:relative;width:var(--cw);height:var(--ch);transform-style:preserve-3d}
.c{position:absolute;inset:0;background:#fff;border-radius:16px;border-top:8px solid ${th[0]};box-shadow:0 10px 30px rgba(15,23,42,.18);padding:14px;display:flex;flex-direction:column;gap:6px;overflow:hidden;backface-visibility:hidden}
.c img{width:100%;height:52%;object-fit:cover;border-radius:10px}.c h3{margin:0;font-size:19px;color:${th[0]}}.c b{color:${th[1]};font-size:20px}.c p{margin:0;font-size:14px;line-height:1.45;white-space:pre-line;color:#334155}
.bt{display:flex;gap:10px}.bt button{border:0;border-radius:10px;padding:9px 16px;background:${th[0]};color:#fff;font:600 15px system-ui;cursor:pointer}.ft{margin:0;font-size:12px;color:#64748b}`;
    const faces = cards.map(c => `<div class="c">${c.img ? `<img src="${c.img}" alt="">` : ""}<h3>${esc(c.title)}</h3>${c.price ? `<b>${esc(c.price)}</b>` : ""}<p>${esc(c.body || "")}</p></div>`).join("");
    const js = `var R=document.getElementById("r"),C=[].slice.call(R.children),n=C.length,step=360/n,ang=0,tgt=0,auto=true,drag=false,lx=0,rad=0;
function lay(){var w=C[0].offsetWidth;rad=Math.round((w/2)/Math.tan(Math.PI/n))+8;C.forEach(function(c,i){c.style.transform="rotateY("+(i*step)+"deg) translateZ("+rad+"px)"})}
function fr(){if(!drag){if(auto)ang+=.3;else ang+=(tgt-ang)*.12}R.style.transform="translateZ(-"+rad+"px) rotateY("+ang+"deg)";requestAnimationFrame(fr)}
var S=document.getElementById("s");S.addEventListener("pointerdown",function(e){drag=true;auto=false;lx=e.clientX;document.getElementById("au").textContent="Play"});
addEventListener("pointermove",function(e){if(drag){ang+=(e.clientX-lx)*.4;lx=e.clientX}});
addEventListener("pointerup",function(){if(drag){drag=false;tgt=Math.round(ang/step)*step}});
function go(d){auto=false;document.getElementById("au").textContent="Play";tgt=Math.round(ang/step)*step+d*step}
document.getElementById("pv").onclick=function(){go(-1)};document.getElementById("nx").onclick=function(){go(1)};
document.getElementById("au").onclick=function(){auto=!auto;this.textContent=auto?"Pause":"Play";tgt=Math.round(ang/step)*step};
addEventListener("resize",lay);lay();fr();`;
    return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${css}</style></head><body><div class="st" id="s"><div class="ring" id="r">${faces}</div></div><div class="bt"><button id="pv" aria-label="Previous">&#8249;</button><button id="au">Pause</button><button id="nx" aria-label="Next">&#8250;</button></div><p class="ft">${esc(title)} &middot; made with Quecto AI</p><script>${js}<\/script></body></html>`;
  }

  /* ===== Design wording: Gemini if available, otherwise the built-in engine ===== */
  async function getSpec(kind) {
    const b = aiBiz(); let s = null, note = "";
    if (aiOn()) { if (!gate()) return null; try { s = (await gem("design", { kind, purpose: val("vd_p") })).spec; note = ""; } catch (e) { note = msgOf(e) + " Showing the standard version instead."; } }
    if (!s || !s.headline) { const c = engineCopy(b, VT.seed); s = { headline: val("vd_p") || c.headline, subline: c.tagline, body: c.about, bullets: c.why, cta: c.cta, mood: "" };  }
    if (!s.bullets || s.bullets.length < 3) s.bullets = engineCopy(b, VT.seed).why;
    return { s, note };
  }
  const need = () => { const b = aiBiz(); if (!b.name || !b.type) { toast("Add the business name and type first"); return null; } return b; };

  async function make2d(restyle) {
    const b = need(); if (!b) return;
    const fk = val("vd_f") || "poster";
    setOut(spin);
    if (!restyle || !VT.spec) { VT.seed = 0; const r = await getSpec(FMT[fk][2]); if (!r) { setOut(""); return; } VT.spec = r.s; VT.note = r.note; } else VT.seed++;
    const m = val("vd_m"); if (m) VT.spec.mood = m;
    const svg = svgDesign(VT.spec, fk, VT.seed, b);
    VT.last2d = { svg, W: FMT[fk][0], H: FMT[fk][1], name: slug(b.name) + "-" + fk };
    setOut(`<div class="dsg">${svg}</div><div class="row noprint" style="justify-content:center"><button class="btn" data-vai="restyle">New look</button><button class="btn alt" data-vai="png">Download PNG</button>${window.vaCanSave && window.vaCanSave() ? '<button class="btn alt" data-vai="savedesign">Save to my business</button>' : ""}<button class="btn alt" data-vai="print">Print or save as PDF</button></div>
      <p class="mu noprint" style="text-align:center">${esc(VT.note)} Check names, prices and phone numbers before you share.</p>`);
  }
  async function make3d() {
    const b = need(); if (!b) return;
    setOut(spin);
    const r = await getSpec("3D showcase"); if (!r) { setOut(""); return; }
    const s = r.s, offers = offersOf(b), kind = val("v3_k") || "prism";
    const th = /^\d+$/.test(val("ai_col")) ? PAL[+val("ai_col")] : PAL[hash(b.name) % PAL.length];
    const contact = [b.area, b.phone, b.hours, b.special && "Offer: " + b.special].filter(Boolean).join("\n");
    const cards = kind === "prism"
      ? [{ title: b.name, body: s.subline, img: VT.photo }, { title: "About us", body: s.body }, { title: "What we offer", body: offers.map(o => o.name + (o.price ? " · " + priceFmt(o.price) : "")).join("\n") || (s.bullets || []).join("\n") }, { title: s.cta || "Visit us", body: contact }]
      : [{ title: b.name, body: s.subline, img: VT.photo }, ...offers.slice(0, 8).map(o => ({ title: o.name, price: o.price ? priceFmt(o.price) : "", body: "" })), ...(b.special ? [{ title: "Special offer", body: b.special }] : []), { title: s.cta || "Visit us", body: contact }];
    while (cards.length < 3) cards.push({ title: b.name, body: s.body });
    const html = html3d(cards, th, b.name);
    VT.last3d = { html, name: slug(b.name) + "-3d" };
    setOut(`<iframe sandbox="allow-scripts" srcdoc="${esc(html)}" title="3D preview" style="width:100%;height:520px;border:1px solid var(--ln);border-radius:14px;background:#fff"></iframe>
      <div class="row noprint" style="justify-content:center"><button class="btn" data-vai="dl3">Download as a web page</button><button class="btn alt" data-vai="full3">Open full screen</button></div>
      <p class="mu noprint" style="text-align:center">${esc(r.note)} Drag the card to turn it. The downloaded file works offline and can be shared on WhatsApp or uploaded to any website.</p>`);
  }

  /* ===== Chat, content, ads ===== */
  const chatHtml = () => VT.hist.slice().reverse().map(x => `<div class="card"><p><b>You:</b> ${esc(x.q)}</p><div class="aitext">${esc(x.a)}</div><p class="mu">${esc(x.n)}</p></div>`).join("");
  async function ask() {
    const q = val("vq"); if (!q) return toast("Type your question first");
    const b = aiBiz(), name = b.name || "my business", type = b.type || "small business"; let a = "", n = "";
    if (aiOn()) {
      if (!gate()) return; setOut(spin + chatHtml());
      try { a = (await gem("chat", { question: q, biz: { ...b, name, type }, history: VT.hist.slice(-4).map(x => [x.q, x.a]) })).text; n = ""; } catch (e) { n = msgOf(e) + " Showing standard advice instead."; }
    }
    if (!a) a = engineAdvice(q);
    VT.hist.push({ q, a, n: (n ? n + " " : "") + "General guidance, not professional advice." }); if (VT.hist.length > 12) VT.hist.shift();
    $("#vq").value = ""; setOut(chatHtml());
  }
  async function content() {
    const b = need(); if (!b) return; const k = val("vc_k") || "product", f = val("vc_f"); let t = "", n = "";
    setOut(spin);
    if (aiOn()) { if (!gate()) { setOut(""); return; } try { t = (await gem("content", { kind: KINDS[k], focus: f })).text; n = ""; } catch (e) { n = msgOf(e) + " Showing the standard version instead."; } }
    if (!t) t = localContent(k, b, f);
    setOut(copyable(KINDS[k], t, (n ? n + " " : "") + "Check it before you post it."));
  }
  async function plan() {
    const b = need(); if (!b) return; let t = "", n = "";
    setOut(spin);
    if (aiOn()) { if (!gate()) { setOut(""); return; } try { t = (await gem("plan")).text; n = ""; } catch (e) { n = msgOf(e) + " Showing the standard plan instead."; } }
    if (!t) t = enginePlan(b, hash(b.name + Date.now()));
    setOut(copyable("30-day marketing plan", t, n));
  }
  async function photoTips() {
    if (!VT.small) return toast("Choose a photo first");
    if (!aiOn()) return toast("Enter your access code to use AI photo tips");
    if (!gate()) return;
    setOut(spin);
    try { const j = await gem("photo", { image: VT.small.split(",")[1] }); setOut(copyable("Photo tips", j.text, "The photo was sent to Gemini for this request only.")); }
    catch (e) { setOut(`<div class="card"><p>${esc(msgOf(e))}</p></div>`); }
  }

  /* ===== The Quecto AI page ===== */
  const IDEAS = [["More customers", "Give me 5 fresh ideas to get more customers this month, based on what I sell."], ["A promotion", "Suggest 3 simple promotions I can run this week, with the exact wording I can post."], ["Social media posts", "Write 5 social media post ideas for my business, one line each."], ["Pricing", "How should I think about pricing what I sell? Use my products."], ["New products", "Suggest 5 new products or services my customers might want."], ["Stand out", "How can I stand out from similar businesses near me?"]];
  const TABS = [["advise", "Ideas & advice"], ["content", "Content"], ["d2", "Cards & banners"], ["d3", "3D"]];
  const tabBar = () => `<div class="vt" role="tablist">${TABS.map(t => `<button role="tab" aria-selected="${VT.tab === t[0]}" data-vai="tab" data-t="${t[0]}">${t[1]}</button>`).join("")}</div>`;
  const micBtn = id => SR ? `<button class="btn alt" data-vai="mic" data-for="${id}" aria-label="Speak">Speak</button>` : "";
  const sel = (id, label, o) => `<div><label for="${id}">${label}</label><select id="${id}">${o}</select></div>`;
  const P = {
    advise: () => `<div class="card"><label for="vq">Ask a question or make a request</label>
      <div class="row" style="margin-top:0"><input id="vq" placeholder="e.g. How do I get more customers on weekdays?">${micBtn("vq")}<button class="btn" data-vai="ask">Ask</button></div>
      <div class="row">${IDEAS.map(i => `<button class="chip" data-vai="idea" data-q="${esc(i[1])}">${i[0]}</button>`).join("")}</div>
      <div class="row"><button class="btn alt" data-vai="plan">30-day marketing plan</button><button class="btn alt" data-vai="clear">Clear chat</button></div>
      ${SR ? '<p class="mu">Voice typing uses your browser\'s speech service.</p>' : ""}</div>`,
    content: () => `<div class="card"><div class="two">${sel("vc_k", "What do you need?", Object.entries(KINDS).map(([k, v]) => `<option value="${k}">${v}</option>`).join(""))}
      <div><label for="vc_f">Focus (optional)</label><input id="vc_f" placeholder="e.g. a product name or this weekend's offer"></div></div>
      <div class="row"><button class="btn" data-vai="content">Write it</button></div></div>`,
    d2: () => `<div class="card"><div class="two">${sel("vd_f", "Design type", Object.entries(FMT).filter(([k]) => k === "card" || k === "banner").map(([k, v]) => `<option value="${k}">${v[2]}</option>`).join(""))}
      <div><label for="vd_p">What is it for? (optional)</label><input id="vd_p" placeholder="e.g. Weekend offer: buy 2, get 1 free"></div></div>
      <div class="two" style="margin-top:10px">${sel("vd_m", "Mood", '<option value="">Let Quecto choose</option><option value="bold">Bold</option><option value="elegant">Elegant</option><option value="friendly">Friendly</option><option value="fresh">Fresh</option><option value="warm">Warm</option>')}<div></div></div>
      <div class="row"><button class="btn" data-vai="d2">Create design</button></div>
      <p class="mu">Your photo is used exactly as it is. Add it under Your business.</p></div>`,
    d3: () => `<div class="card"><div class="two">${sel("v3_k", "3D style", '<option value="prism">Product showcase (turning box)</option><option value="ring">Interactive catalogue (turning ring)</option>')}
      <div><label for="vd_p">What is it for? (optional)</label><input id="vd_p" placeholder="e.g. Our new cake range"></div></div>
      <div class="row"><button class="btn" data-vai="d3">Create 3D</button></div>
      <p class="mu">Drag the card to turn it. Download it as a web page to share.</p></div>`
  };
  const panel = () => P[VT.tab]();
  V.assistant = () => `<div class="noprint"><h2>Quecto AI</h2>
    <p class="lead">Ideas, advice and wording for your business. It already knows what you sell.</p>
    <details class="card" open><summary><b>Your business</b></summary>
    <div style="margin-top:10px">${fld("ai_name", "Business name", "e.g. a$k Fresh Bakery")}</div>
    <div class="two" style="margin-top:10px">${fld("ai_type", "Type of business", "e.g. Bakery")}${fld("ai_area", "Where are you?", "Street or landmark, area, city")}</div>
    <div class="two" style="margin-top:10px">${fld("ai_phone", "Phone or WhatsApp", "+256700000000")}${fld("ai_hours", "Opening hours (optional)", "Mon to Sat, 7am to 7pm")}</div>
    <div style="margin-top:10px"><label for="ai_sells">What you sell, one per line, with prices if you like</label><textarea id="ai_sells" placeholder="Sourdough loaf - 8000&#10;Butter croissant - 3500"></textarea></div>
    <div class="two" style="margin-top:10px">${fld("ai_cust", "Who are your customers?", "e.g. families and offices nearby")}${fld("ai_diff", "What makes you different?", "e.g. baked fresh every morning")}</div>
    <div class="two" style="margin-top:10px">${fld("ai_spec", "Special offer (optional)", "e.g. Buy 2 loaves, get a free bun")}
    <div><label for="ai_col">Colours</label><select id="ai_col"><option value="auto">Surprise me</option><option value="0">Blue and gold</option><option value="1">Green and yellow</option><option value="2">Red and teal</option><option value="3">Purple and orange</option><option value="4">Teal and pink</option></select></div></div>
    <div id="vai_photo" style="margin-top:12px">${photoBox()}</div>
    ${AI_URL ? `<div style="margin-top:12px">${fld("ai_lang", "Language", "English", 'value="English"')}</div>
    ${aiOn() ? "" : '<p class="mu">Sign in to your business account to use Gemini AI.</p>'}
    ${aiOn() ? `<label class="chk" style="margin-top:10px"><input type="checkbox" id="ai_ok"${VT.ok ? " checked" : ""}> <span>I understand that what I type, and any photo I send for tips, goes to Google's Gemini AI. On the free plan Google may use it to improve its products. I will not include personal details about other people.</span></label>` : ""}` : ""}
    </details>
    <div id="vai_tabs">${tabBar()}</div><div id="vai_panel">${panel()}</div></div><div id="ai_out">${VT.tab === "advise" ? chatHtml() : ""}</div>`;

  /* ===== Events ===== */
  document.addEventListener("click", async e => {
    const b = e.target.closest("[data-vai]"); if (!b) return; const k = b.dataset.vai;
    if (k === "tab") { VT.tab = b.dataset.t; $("#vai_panel").innerHTML = panel(); $("#vai_tabs").innerHTML = tabBar(); setOut(VT.tab === "advise" ? chatHtml() : ""); return; }
    if (k === "idea") { $("#vq").value = b.dataset.q; return ask(); }
    if (k === "print") return window.print();
    if (k === "png") return VT.last2d && savePng(VT.last2d);
    if (k === "savedesign") return VT.last2d && savePng(VT.last2d, true);
    if (k === "rmphoto") { VT.photo = VT.small = ""; $("#vai_photo").innerHTML = photoBox(); return; }
    if (k === "clear") { VT.hist = []; setOut(""); return; }
    if (k === "mic") { const el = $("#" + b.dataset.for), r = new SR(); r.lang = /swahili/i.test(val("ai_lang")) ? "sw-KE" : "en-US"; r.onresult = ev => { el.value = (el.value + " " + ev.results[0][0].transcript).trim(); }; r.onerror = () => toast("Voice input is not available here"); try { r.start(); toast("Listening…"); } catch (x) {} return; }
    if (k === "full3") { if (VT.last3d) window.open(URL.createObjectURL(new Blob([VT.last3d.html], { type: "text/html" })), "_blank"); return; }
    if (k === "dl3") { if (!VT.last3d) return; const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([VT.last3d.html], { type: "text/html" })); a.download = VT.last3d.name + ".html"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); return; }
    const run = { ask, content, plan, photo: photoTips, d2: () => make2d(false), restyle: () => make2d(true), d3: make3d, brochure: () => { if (!need()) return; if (aiOn() && !gate()) return; setOut(spin); return runAI("brochure", b); } }[k];
    if (!run) return; b.disabled = true;
    try { await run(); } catch (x) { setOut('<div class="card"><p>Something went wrong. Please try again.</p></div>'); }
    b.disabled = false;
  });
  document.addEventListener("input", e => { const k = e.target.dataset.e; if (k) { VT[k] = +e.target.value; const im = $("#vpv"); if (im) im.style.filter = filt(); } });
  document.addEventListener("change", e => { if (e.target.id === "vp") loadPhoto(e.target.files[0]); if (e.target.id === "ai_ok") VT.ok = e.target.checked; });
  document.addEventListener("keydown", e => { if (e.target.id === "vq" && e.key === "Enter") { e.preventDefault(); ask(); } });

  /* ===== Styles for the Quecto AI page ===== */
  const st = document.createElement("style");
  st.textContent = `.vt{display:flex;gap:6px;overflow-x:auto;margin:16px 0 10px;scrollbar-width:none}.vt::-webkit-scrollbar{display:none}
.vt button{white-space:nowrap;border:1.5px solid var(--fln);background:var(--bg);color:var(--ink);border-radius:99px;padding:7px 16px;font:inherit;cursor:pointer}
.vt button[aria-selected="true"]{background:var(--pr);color:var(--on);border-color:var(--pr)}
.dsg{max-width:520px;margin:16px auto;border:1px solid var(--ln);box-shadow:0 8px 24px rgba(15,23,42,.12)}.dsg svg{display:block;width:100%;height:auto}
details>summary{cursor:pointer}input[type=range]{padding:0}
@media print{.dsg{max-width:none;margin:0;border:0;box-shadow:none}.dsg svg{width:100%;max-height:277mm}}`;
  document.head.appendChild(st);

  /* Rename the tab and show the new page if it is already open */
  MAIN.forEach(m => { if (m[0] === "assistant") m[1] = "Quecto AI"; });
  window.vaiGem = gem; window.vaiOn = aiOn;
  /* Inside the dashboard the form fills itself from the business profile and products */
  async function prefill() {
    const vb = window.vaBiz && window.vaBiz(); if (!vb) return; const b = vb.biz; let prods = [];
    try { prods = await window.vaProducts(); } catch (e) {}
    const set = (id, x) => { const el = $("#" + id); if (el && !el.value) el.value = x || ""; };
    set("ai_name", b.name); set("ai_type", b.category === "Other" ? "" : b.category); set("ai_area", [b.address, b.area, b.city].filter(Boolean).join(", "));
    set("ai_phone", b.phone || b.whatsapp); set("ai_hours", b.hours); set("ai_sells", prods.map(p => p.p != null ? `${p.n} - ${p.p}` : p.n).join("\n")); set("ai_spec", b.offer_text);
  }
  window.VDASH.ai = async () => { setTimeout(prefill, 0); return V.assistant(); };
  window.VDASH.found = async () => {   // "Get found free" guide, filled in from the business profile
    setTimeout(() => {
      const vb = window.vaBiz && window.vaBiz(); if (!vb) return; const b = vb.biz, set = (id, x) => { const el = $("#" + id); if (el && !el.value) el.value = x || ""; };
      set("gn", b.name); set("gt", b.category === "Other" ? "" : b.category); set("ga", [b.area, b.city].filter(Boolean).join(", ")); set("gp", b.phone || b.whatsapp);
    }, 0);
    return V.promote().replace(/<div><label for="gb">[\s\S]*?<\/select><\/div>/, "").replace("<h1>Get found free</h1>", "<h2>Get found free</h2>");
  };
})();
