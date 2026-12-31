"use strict";
/* Quecto Studio: attractive brochures and posters made from the business's own products and photos.
   Everything is drawn on the device and photos are used exactly as they are. Nothing is published until the owner says so. */
(function () {
  const FM = { brochure: ["Catalogue brochure (A4, several pages)", 1240, 1754, "brochure"], poster: ["Poster (A4)", 1240, 1754, "poster"], social: ["Social media post", 1080, 1080, "social"], story: ["Story", 1080, 1920, "story"] };
  const S = { type: "brochure", prods: [], pick: new Set(), extra: [], pages: [], spec: null, seed: 0, cache: new Map(), ok: false, meta: null };
  const spin = '<div class="spin mid" role="progressbar" aria-label="Working"></div>';
  const slug2 = s => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "design";
  const inkOn = c => { const n = parseInt(c.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 > .6 ? "#111827" : "#ffffff"; };
  const cut = (t, n) => { t = String(t || "").trim(); return t.length > n ? t.slice(0, Math.max(1, n - 1)).replace(/\s+\S*$/, "").replace(/[\s,.;:-]+$/, "") + "…" : t; };
  const wrapT = (t, n) => { const w = String(t || "").split(/\s+/).filter(Boolean), L = []; let c = ""; for (const x of w) { if (c && (c + " " + x).length > n) { L.push(c); c = x; } else c = c ? c + " " + x : x; } if (c) L.push(c); return L; };
  let U = 0; const uid = p => p + (++U);

  /* ---------- drawing kit ---------- */
  function lines(t, x, y, fs, o) {   // y is the baseline of the first line
    const per = Math.max(4, Math.floor(o.w / (fs * .53))), all = wrapT(t, per), max = o.max || 1; let L = all.slice(0, max);
    if (all.length > max) L[max - 1] = cut(all.slice(max - 1).join(" "), per);
    const lh = o.lh || 1.22;
    return { n: L.length, h: L.length * fs * lh, svg: L.length ? `<text x="${Math.round(x)}" y="${Math.round(y)}" font-size="${Math.round(fs)}" font-weight="${o.wt || 400}" fill="${o.fill}" text-anchor="${o.anchor || "start"}"${o.op ? ` opacity="${o.op}"` : ""}${o.ls ? ` letter-spacing="${o.ls}"` : ""}>${L.map((l, i) => `<tspan x="${Math.round(x)}" dy="${i ? Math.round(fs * lh) : 0}">${esc(l)}</tspan>`).join("")}</text>` : "" };
  }
  function stack(items, x, w, anchor, maxH, z) {   // stacks text blocks and a button, shrinking to fit
    let sc = 1, out = "", h = 0;
    for (let t = 0; t < 8; t++) {
      out = ""; h = 0;
      for (const it of items) {
        if (it.cta) {
          const fs = Math.round(it.fs * z * sc), pw = Math.round(it.cta.length * fs * .6 + fs * 2), bh = Math.round(fs * 2.1), cx = anchor === "middle" ? x : x + pw / 2;
          out += `<rect x="${Math.round(cx - pw / 2)}" y="${Math.round(h)}" width="${pw}" height="${bh}" rx="${Math.round(bh / 2)}" fill="${it.bg}"/><text x="${Math.round(cx)}" y="${Math.round(h + bh / 2 + fs * .35)}" font-size="${fs}" font-weight="700" fill="${it.ink}" text-anchor="middle">${esc(it.cta)}</text>`;
          h += bh + it.gap * z * sc;
        } else { const fs = it.fs * z * sc, r = lines(it.t, x, h + fs, fs, { w, fill: it.fill, wt: it.wt, anchor, max: it.lines }); out += r.svg; h += r.h + it.gap * z * sc; }
      }
      if (h <= maxH) break; sc *= .88;
    }
    return { svg: out, h };
  }
  const pic = (data, x, y, w, h, r, name, fill) => {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    if (data) { const c = uid("c"); return `<clipPath id="${c}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath><image xlink:href="${data}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${c})"/>`; }
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/><text x="${x + Math.round(w / 2)}" y="${Math.round(y + h / 2 + h * .17)}" font-size="${Math.round(Math.min(h, w) * .5)}" font-weight="800" fill="#ffffff" opacity=".55" text-anchor="middle">${esc((name || "V").trim().charAt(0).toUpperCase() || "V")}</text>`;
  };
  const circ = (data, cx, cy, r, name, fill) => {
    let s = `<circle cx="${cx}" cy="${cy}" r="${r + 8}" fill="#ffffff" filter="url(#sh)"/>`;
    if (data) { const c = uid("c"); return s + `<clipPath id="${c}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><image xlink:href="${data}" x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${c})"/>`; }
    return s + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/><text x="${cx}" y="${Math.round(cy + r * .35)}" font-size="${Math.round(r * 1.0)}" font-weight="800" fill="#ffffff" opacity=".6" text-anchor="middle">${esc((name || "V").trim().charAt(0).toUpperCase() || "V")}</text>`;
  };
  const pill = (t, x, y, fs, bg, ink) => { const w = Math.round(t.length * fs * .6 + fs * 1.7), h = Math.round(fs * 1.9); return { w, h, svg: `<rect x="${Math.round(x)}" y="${Math.round(y)}" width="${w}" height="${h}" rx="${Math.round(h / 2)}" fill="${bg}"/><text x="${Math.round(x + w / 2)}" y="${Math.round(y + h / 2 + fs * .35)}" font-size="${Math.round(fs)}" font-weight="700" fill="${ink}" text-anchor="middle">${esc(t)}</text>` }; };
  const SHADOW = `<defs><filter id="sh" x="-15%" y="-15%" width="130%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation="9"/><feOffset dy="8"/><feComponentTransfer><feFuncA type="linear" slope=".22"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
  function band(c, x, y, w, h, fill) {   // a coloured band with soft circles, kept inside the band
    const k = uid("b"); let s = `<clipPath id="${k}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/><g clip-path="url(#${k})">`;
    for (let i = 0; i < 4; i++) s += `<circle cx="${Math.round(x + c.r() * w)}" cy="${Math.round(y + c.r() * h)}" r="${Math.round(h * (.18 + c.r() * .4))}" fill="#ffffff" opacity="${(.06 + c.r() * .08).toFixed(2)}"/>`;
    return s + "</g>";
  }
  function waves(c, x, y, w, h) {   // artwork used when there is no photo
    const g = uid("g"); let s = `<defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.p}"/><stop offset="1" stop-color="${c.a}"/></linearGradient></defs><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${g})"/>`;
    const k = uid("b"); s += `<clipPath id="${k}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#${k})">`;
    for (let i = 0; i < 5; i++) s += `<circle cx="${Math.round(x + c.r() * w)}" cy="${Math.round(y + c.r() * h)}" r="${Math.round(h * (.08 + c.r() * .25))}" fill="#ffffff" opacity="${(.06 + c.r() * .1).toFixed(2)}"/>`;
    return s + "</g>";
  }
  const svgDoc = (W, H, font, body) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="${font}">${SHADOW}${body}</svg>`;
  const initials = n => (String(n || "").match(/[A-Za-z0-9]+/g) || ["V"]).slice(0, 2).map(w => w[0].toUpperCase()).join("");

  /* ---------- brochure pages (A4: 1240 x 1754) ---------- */
  function header(c, title) {
    const { W, p, a } = c; let s = band(c, 0, 0, W, 210, p) + `<rect y="200" width="${W}" height="10" fill="${a}"/>`;
    s += lines(c.biz.name, 70, 112, 58, { fill: "#ffffff", wt: 800, w: W - 420 }).svg + `<text x="70" y="162" font-size="25" font-weight="700" fill="${a}" letter-spacing="5">${esc(title.toUpperCase())}</text>`;
    return s + circ(c.logo, W - 130, 105, 52, c.biz.name, c.a) + (c.logo ? "" : "");
  }
  function footer(c, n, total) {
    const { W, H, p } = c;
    return `<rect y="${H - 90}" width="${W}" height="90" fill="${p}"/>` + lines(c.contact, 70, H - 36, 27, { fill: "#ffffff", w: W - 300 }).svg + `<text x="${W - 70}" y="${H - 36}" font-size="24" fill="#ffffff" opacity=".8" text-anchor="end">${n} / ${total}</text>`;
  }
  function coverPage(c) {
    const { W, H, p, a, s } = c, hh = 1000, hero = (c.items.find(i => i.data) || {}).data || c.extras[0] || "";
    let o = `<rect width="${W}" height="${H}" fill="${s}"/>`;
    if (hero) { const g = uid("g"); o += pic(hero, 0, 0, W, hh, 0, "", p) + `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stop-color="${p}" stop-opacity="0"/><stop offset="1" stop-color="${p}" stop-opacity=".7"/></linearGradient></defs><rect width="${W}" height="${hh}" fill="url(#${g})"/>`; }
    else o += waves(c, 0, 0, W, hh);
    const py = 790; let y = py + 80, t = "";
    t += `<text x="118" y="${y}" font-size="26" font-weight="700" fill="${p}" opacity=".75" letter-spacing="6">${esc("CATALOGUE " + c.year)}</text>`;
    const nm = lines(c.biz.name, 118, y + 96, 92, { fill: p, wt: 800, w: 1004, max: 2, lh: 1.06 }); t += nm.svg; y = y + 96 + (nm.n - 1) * 92 * 1.06 + 30;
    const tg = lines(c.spec.subline, 118, y + 38, 38, { fill: "#475569", w: 1004, max: 2 }); t += tg.svg; y = y + 38 + (tg.n - 1) * 38 * 1.22 + 36;
    t += `<rect x="118" y="${Math.round(y)}" width="140" height="10" rx="5" fill="${a}"/>`; y += 62;
    for (const ln of c.contactLines.slice(0, 3)) { t += `<circle cx="127" cy="${Math.round(y - 11)}" r="9" fill="${a}"/>` + lines(ln, 152, y, 31, { fill: "#334155", w: 960 }).svg; y += 52; }
    const pb = Math.round(y + 14);
    o += `<rect x="70" y="${py}" width="1100" height="${pb - py}" rx="38" fill="#ffffff" filter="url(#sh)"/>` + t;
    const pics = c.items.filter(i => i.data).map(i => ({ d: i.data, n: i.n })).concat(c.extras.map(d => ({ d, n: "" }))).slice(0, 4), cy = pb + 135;
    if (pics.length && cy + 105 <= H - 24) { const gap = (1100 - pics.length * 210) / (pics.length + 1); pics.forEach((q, i) => { o += circ(q.d, Math.round(70 + gap * (i + 1) + 105 * (2 * i + 1)), cy, 105, q.n, p); }); }
    return o;
  }
  function gridPage(c, chunk, n, total) {
    const { p, a } = c; let o = `<rect width="${c.W}" height="${c.H}" fill="${c.s}"/>` + header(c, "Our products");
    chunk.forEach((it, i) => {
      const x = 70 + (i % 2) * 575, y = 250 + Math.floor(i / 2) * 476, w = 525, h = 440, price = it.p != null && it.p !== "" ? money(it.p) : "";
      o += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="28" fill="#ffffff" filter="url(#sh)"/>` + pic(it.data, x + 12, y + 12, w - 24, 250, 20, it.n, p);
      o += lines(it.n, x + 28, y + 308, 32, { fill: "#0f172a", wt: 700, w: w - 56 }).svg + (it.d ? lines(it.d, x + 28, y + 342, 21, { fill: "#64748b", w: w - 56 }).svg : "");
      if (price) o += pill(price, x + 28, y + 368, 27, a, inkOn(a)).svg;
      if (it.s === 0) o += pill("Sold out", x + 30, y + 30, 22, "#dc2626", "#ffffff").svg;
    });
    return o + footer(c, n, total);
  }
  function listPage(c, chunk, n, total) {
    const { p, a } = c; let o = `<rect width="${c.W}" height="${c.H}" fill="${c.s}"/>` + header(c, "Our products");
    chunk.forEach((it, i) => {
      const x = 70, y = 250 + i * 278, w = 1100, h = 256, price = it.p != null && it.p !== "" ? money(it.p) : "";
      o += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="28" fill="#ffffff" filter="url(#sh)"/>` + pic(it.data, x + 12, y + 12, 232, 232, 20, it.n, p);
      const pw = price ? pill(price, 0, 0, 30, a, inkOn(a)).w : 0, tw = w - 280 - 30 - (pw ? pw + 30 : 0);
      o += lines(it.n, x + 272, y + 92, 38, { fill: "#0f172a", wt: 700, w: tw }).svg + (it.d ? lines(it.d, x + 272, y + 140, 23, { fill: "#64748b", w: tw, max: 3 }).svg : "");
      if (price) { const pl = pill(price, x + w - 30 - pw, y + h / 2 - 29, 30, a, inkOn(a)); o += pl.svg; }
      if (it.s === 0) o += pill("Sold out", x + 272, y + 190, 22, "#dc2626", "#ffffff").svg;
    });
    return o + footer(c, n, total);
  }
  function contactPage(c, n, total) {
    const { W, H, p, a } = c; let o = band(c, 0, 0, W, H, p), y = 400;
    o += `<rect x="70" y="240" width="1100" height="1260" rx="44" fill="#ffffff" filter="url(#sh)"/>` + `<text x="130" y="360" font-size="86" font-weight="800" fill="${p}">Visit us</text><rect x="130" y="384" width="140" height="10" rx="5" fill="${a}"/>`;
    const body = lines(c.spec.body, 130, 462, 34, { fill: "#475569", w: 980, max: 4 }); o += body.svg; y = 462 + (body.n - 1) * 34 * 1.22 + 70;
    for (const ln of c.contactLines.slice(0, 4)) { o += `<circle cx="144" cy="${Math.round(y - 14)}" r="14" fill="${a}"/>` + lines(ln, 180, y, 38, { fill: "#0f172a", wt: 600, w: 940 }).svg; y += 72; }
    if (c.offer) { const ot = lines("Offer: " + c.offer, 160, y + 62, 34, { fill: inkOn(a), wt: 700, w: 900, max: 2 }); o += `<rect x="130" y="${Math.round(y + 10)}" width="980" height="${Math.round(ot.h + 66)}" rx="26" fill="${a}"/>` + ot.svg; y += ot.h + 90; }
    if (c.spec.cta) { const pl = pill(c.spec.cta, 130, y + 10, 34, p, "#ffffff"); o += pl.svg; y += pl.h + 50; }
    const pics = c.items.filter(i => i.data).map(i => i.data).concat(c.extras).slice(0, 3), sy = Math.max(y + 20, 1180);
    if (pics.length && sy + 220 <= 1470) pics.forEach((d, i) => { o += pic(d, 130 + i * 330, sy, 320, 220, 22, "", p); });
    o += lines(c.link, W / 2, 1610, 28, { fill: "#ffffff", anchor: "middle", w: W - 160, max: 2, op: .9 }).svg + `<text x="${W / 2}" y="1680" font-size="26" fill="#ffffff" opacity=".7" text-anchor="middle">${n} / ${total}</text>`;
    return o;
  }
  function brochurePages(c) {
    const list = c.pick(["grid", "list"]) === "grid", per = list ? 6 : 5, items = c.items.slice(0, 20), chunks = [];
    for (let i = 0; i < items.length; i += per) chunks.push(items.slice(i, i + per));
    const total = chunks.length + 2, pages = [coverPage(c)];
    chunks.forEach((ch, i) => pages.push((list ? gridPage : listPage)(c, ch, i + 2, total)));
    pages.push(contactPage(c, total, total));
    return pages.map((b, i) => ({ svg: svgDoc(c.W, c.H, c.font, b), W: c.W, H: c.H, title: i === 0 ? "Catalogue cover" : i === pages.length - 1 ? "Catalogue · contact" : "Catalogue · page " + (i + 1) }));
  }

  /* ---------- poster, social post and story ---------- */
  function priceBadge(cx, cy, r, price, a) {
    const m = money(price).split(" "), cur = m[0], amt = m.slice(1).join(" "), fs2 = Math.round(Math.min(r * .52, (r * 1.5) / Math.max(3, amt.length) * 1.7));
    return `<circle cx="${Math.round(cx)}" cy="${Math.round(cy)}" r="${Math.round(r)}" fill="${a}" stroke="#ffffff" stroke-width="7" filter="url(#sh)"/><text x="${Math.round(cx)}" y="${Math.round(cy - r * .12)}" font-size="${Math.round(r * .3)}" font-weight="700" fill="${inkOn(a)}" text-anchor="middle">${esc(cur)}</text><text x="${Math.round(cx)}" y="${Math.round(cy + r * .42)}" font-size="${fs2}" font-weight="800" fill="${inkOn(a)}" text-anchor="middle">${esc(amt)}</text>`;
  }
  function frame(c, it, x, y, w, h, z, o = {}) {
    const { p, a } = c; let s = `<rect x="${x - 12}" y="${y - 12}" width="${w + 24}" height="${h + 24}" rx="34" fill="#ffffff" filter="url(#sh)"/>` + pic(it.data, x, y, w, h, 24, it.n, p);
    if (it.n && !o.noName) { const fs = 24 * z, mx = Math.max(6, Math.floor((w - 70) / (fs * .62))); s += pill(cut(it.n, mx), x + 18, y + 18, fs, "#ffffff", p).svg; }
    if (it.p != null && it.p !== "" && !o.noPrice) { const t = money(it.p), pl = pill(t, 0, 0, 27 * z, a, inkOn(a)); s += pill(t, x + w - 18 - pl.w, y + h - 18 - pl.h, 27 * z, a, inkOn(a)).svg; }
    return s;
  }
  function posterPage(c) {
    const { W, H, p, a, s } = c, z = Math.min(W, H) / 1080 * (c.type === "poster" ? 1.12 : 1), imgs = c.imgs.slice(0, 3), n = imgs.length;
    const stripH = Math.round(96 * z), bh = Math.round(H * (c.type === "social" ? .34 : .31)), ov = Math.round(H * .045), x0 = Math.round(W * .08), cw = W - 2 * x0;
    let o = `<rect width="${W}" height="${H}" fill="${s}"/>` + band(c, 0, 0, W, bh, p);
    const hs = stack([{ t: c.spec.headline, fs: 86, wt: 800, fill: "#ffffff", lines: 3, gap: 16 }, { t: c.spec.subline, fs: 36, fill: "#e2e8f0", lines: 2, gap: 0 }], x0, cw, "start", bh - ov - 60 * z, z);
    o += `<g transform="translate(0,${Math.round(46 * z)})">${hs.svg}</g>`;
    const fy = bh - ov, fh = Math.round(H * (n >= 3 ? .40 : n === 2 ? .34 : .40)); let frames = "";
    if (n === 1) { frames = frame(c, imgs[0], x0, fy, cw, fh, z, { noPrice: true }); if (imgs[0].p != null && imgs[0].p !== "") frames += priceBadge(x0 + cw - 20 * z, fy + 10 * z, W * .095, imgs[0].p, a); }
    else if (n === 2) { const w2 = Math.round((cw - 30) / 2); frames = frame(c, imgs[0], x0, fy, w2, fh, z) + frame(c, imgs[1], x0 + w2 + 30, fy, w2, fh, z); }
    else if (n >= 3) { const w1 = Math.round(cw * .58 - 12), w2 = cw - w1 - 30, h2 = Math.round((fh - 30) / 2); frames = frame(c, imgs[0], x0, fy, w1, fh, z) + frame(c, imgs[1], x0 + w1 + 30, fy, w2, h2, z * .8) + frame(c, imgs[2], x0 + w1 + 30, fy + h2 + 30, w2, h2, z * .8); }
    else {   // no photos: a clean price list
      const rows = c.items.slice(0, 6), rh = Math.round(fh / Math.max(rows.length, 3));
      frames = `<rect x="${x0 - 12}" y="${fy}" width="${cw + 24}" height="${fh}" rx="34" fill="#ffffff" filter="url(#sh)"/>`;
      if (rows.length) rows.forEach((it, i) => { const yy = fy + 30 + rh * i, pr = it.p != null && it.p !== "" ? money(it.p) : ""; frames += lines(it.n, x0 + 30, yy + rh * .55, 34 * z, { fill: "#0f172a", wt: 600, w: cw - 330 * z }).svg + (pr ? `<text x="${x0 + cw - 30}" y="${Math.round(yy + rh * .55)}" font-size="${Math.round(34 * z)}" font-weight="800" fill="${p}" text-anchor="end">${esc(pr)}</text>` : "") + `<line x1="${x0 + 30}" x2="${x0 + cw - 30}" y1="${Math.round(yy + rh * .8)}" y2="${Math.round(yy + rh * .8)}" stroke="#cbd5e1" stroke-dasharray="3 9" stroke-width="3"/>`; });
      else (c.spec.bullets || []).slice(0, 3).forEach((b, i) => { frames += `<circle cx="${x0 + 50}" cy="${Math.round(fy + 100 + i * rh * .9)}" r="16" fill="${a}"/>` + lines(b, x0 + 90, fy + 112 + i * rh * .9, 40 * z, { fill: "#0f172a", wt: 600, w: cw - 150 }).svg; });
    }
    o += frames;
    const below = fy + fh + Math.round(46 * z), items = [];
    if (H >= 1300 && n > 0) (c.spec.bullets || []).slice(0, 3).forEach(b => items.push({ t: "•  " + b, fs: 32, fill: "#0f172a", lines: 1, gap: 10 }));
    if (c.offer) items.push({ t: "Offer: " + c.offer, fs: 30, wt: 700, fill: p, lines: 2, gap: 14 });
    if (c.spec.cta) items.push({ cta: c.spec.cta, fs: 34, bg: a, ink: inkOn(a), gap: 0 });
    const bs = stack(items, W / 2, cw, "middle", H - stripH - below - 24 * z, z);
    o += `<g transform="translate(0,${below})">${bs.svg}</g>` + `<rect y="${H - stripH}" width="${W}" height="${stripH}" fill="${p}"/>` + lines(c.contact, W / 2, H - stripH / 2 + 10 * z, 30 * z, { fill: "#ffffff", wt: 600, anchor: "middle", w: W - 120 }).svg;
    return [{ svg: svgDoc(W, H, c.font, o), W, H, title: cut(c.spec.headline, 60) }];
  }

  /* ---------- building ---------- */
  function build(o) {   // o: { type, biz, spec, items, extras, logo, seed, col, link, offer }
    const [, W, H] = FM[o.type], r = rng(hash(o.biz.name + "|" + o.type) + o.seed * 977), pick = a => a[Math.floor(r() * a.length)];
    const [p, a, s] = PAL[/^\d+$/.test(o.col || "") ? +o.col : Math.floor(r() * PAL.length)], font = pick(FONTS).replace(/"/g, "'");
    const phone = o.biz.phone || o.biz.whatsapp || "", place = [o.biz.area, o.biz.city].filter(Boolean).join(", ");
    const contactLines = [phone && "Call or WhatsApp " + phone, o.biz.address && o.biz.address, place, o.biz.hours && "Open " + o.biz.hours].filter(Boolean);
    const c = { type: o.type, W, H, p, a, s, r, pick, font, biz: o.biz, spec: o.spec, items: o.items, extras: o.extras || [], logo: o.logo || "", year: new Date().getFullYear(), link: o.link || "", offer: o.offer || "",
      phone, contactLines: contactLines.length ? contactLines : [place || o.biz.name], contact: [o.biz.name, phone, place].filter(Boolean).join("   ·   ") };
    c.imgs = c.items.filter(i => i.data).concat(c.extras.map(d => ({ data: d, n: "", p: null })));
    return o.type === "brochure" ? brochurePages(c) : posterPage(c);
  }

  /* ---------- images and export ---------- */
  const shrinkData = (src, max) => new Promise(res => {
    const im = new Image(); if (/^https?:/.test(src)) im.crossOrigin = "anonymous";
    im.onload = () => { try { const k = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement("canvas"); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height); res(cv.toDataURL("image/jpeg", .82)); } catch (e) { res(""); } };
    im.onerror = () => res(""); im.src = src;
  });
  const fileData = (file, max) => new Promise(res => { if (!file || !/^image\//.test(file.type)) return res(""); const rd = new FileReader(); rd.onload = () => shrinkData(rd.result, max).then(res); rd.onerror = () => res(""); rd.readAsDataURL(file); });
  const getData = async url => { if (!S.cache.has(url)) S.cache.set(url, await shrinkData(url, 900)); return S.cache.get(url); };
  const toBlob = (pg, type, q) => new Promise((res, rej) => {
    const im = new Image(); im.onload = () => { const cv = document.createElement("canvas"); cv.width = pg.W; cv.height = pg.H; const g = cv.getContext("2d"); g.fillStyle = "#ffffff"; g.fillRect(0, 0, pg.W, pg.H); g.drawImage(im, 0, 0, pg.W, pg.H); cv.toBlob(b => b ? res(b) : rej(new Error("export")), type, q); };
    im.onerror = () => rej(new Error("export")); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(pg.svg);
  });
  const saveAs = (blob, name) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); };

  /* ---------- the Studio tab ---------- */
  const aiOn = () => !!AI_URL && !!window.vaSignedIn && window.vaSignedIn();
  const prodCard = p => `<label class="stpick"><input type="checkbox" data-st-pick="${p.id}"${S.pick.has(p.id) ? " checked" : ""}>${p.img ? `<img src="${esc(p.img)}" alt="">` : '<span class="nopic">No photo</span>'}<span>${esc(p.n)}</span></label>`;
  const extrasHtml = () => S.extra.length ? S.extra.map((d, i) => `<span class="stx"><img src="${d}" alt=""><button type="button" class="btn alt" data-st="rmextra" data-i="${i}" aria-label="Remove image">×</button></span>`).join("") : "";
  window.VDASH.studio = async () => {
    const prods = await window.vaProducts(); S.prods = prods;
    if (!S.pick.size) prods.slice(0, 12).forEach(p => S.pick.add(p.id));
    const withPic = prods.filter(p => p.img).length;
    return `<div class="noprint"><h2>Brochures and posters</h2><p class="lead">Attractive brochures and posters made from your products and photos.</p>
      <div class="card"><div class="two"><div><label for="st_type">What do you want to make?</label><select id="st_type">${Object.entries(FM).map(([k, v]) => `<option value="${k}"${S.type === k ? " selected" : ""}>${v[0]}</option>`).join("")}</select></div>
      <div><label for="st_col">Colours</label><select id="st_col"><option value="auto">Surprise me</option><option value="0">Blue and gold</option><option value="1">Green and yellow</option><option value="2">Red and teal</option><option value="3">Purple and orange</option><option value="4">Teal and pink</option></select></div></div>
      <div style="margin-top:10px"><label for="st_p">What is it for? (optional)</label><input id="st_p" placeholder="e.g. Weekend offer: buy 2, get 1 free"></div>
      <h3 style="margin-top:16px">Products to show</h3>${prods.length ? `<div class="stpicks">${prods.map(prodCard).join("")}</div>${withPic < prods.length ? '<p class="mu">Products with photos look best. Add photos under <a href="#d/items">Products &amp; services</a>.</p>' : ""}` : '<p class="mu">Add your products first under <a href="#d/items">Products &amp; services</a>.</p>'}
      <label for="st_files" style="margin-top:12px">Extra images (optional, stay on your device)</label><input type="file" id="st_files" accept="image/*" multiple><div class="stxs" id="st_extras">${extrasHtml()}</div>
      ${aiOn() ? `<label class="chk" style="margin-top:12px"><input type="checkbox" id="st_ok"${S.ok ? " checked" : ""}> <span>I understand that the words for my design are written by Google's Gemini AI, which may use what is sent to improve its products.</span></label>` : ""}
      <div class="row"><button class="btn" data-st="make">Create</button></div></div></div><div id="st_out"></div>`;
  };

  async function make(again) {
    const vb = window.vaBiz && window.vaBiz(), out = $("#st_out"); if (!vb || !out) return;
    const biz = vb.biz, type = val("st_type") || "brochure"; S.type = type;
    if (aiOn() && !($("#st_ok") && $("#st_ok").checked)) return toast("Tick the box to confirm how the AI wording works");
    out.innerHTML = spin;
    const max = type === "brochure" ? 20 : 3, chosen = S.prods.filter(p => S.pick.has(p.id)).slice(0, max), items = [];
    for (const p of chosen) items.push({ ...p, data: p.img ? await getData(p.img) : "" });
    const logo = biz.logo_path && window.vaPub ? await getData(window.vaPub(biz.logo_path)) : "";
    if (again) S.seed++; else { S.seed = 0; S.spec = null; }
    const purpose = val("st_p") || (again && S.purpose) || ""; S.purpose = purpose;
    const bz = { name: biz.name, type: biz.category === "Other" ? "business" : biz.category, area: [biz.area, biz.city].filter(Boolean).join(", "), phone: biz.phone, sells: chosen.map(p => p.p != null ? `${p.n} - ${p.p}` : p.n).join("\n"), customers: "", different: "", special: biz.offer_text || "", language: "English" };
    if (!S.spec) {
      let sp = null;
      if (aiOn()) { try { sp = (await window.vaiGem("design", { kind: FM[type][0], purpose, biz: bz })).spec; } catch (e) { toast("AI wording is unavailable right now, so standard wording was used."); } }
      if (!sp || !sp.headline) { const k = engineCopy(bz, S.seed); sp = { headline: purpose || k.headline, subline: k.tagline, body: k.about, bullets: k.why, cta: k.cta, mood: "" }; }
      if (!sp.bullets || sp.bullets.length < 3) sp.bullets = engineCopy(bz, S.seed).why;
      S.spec = sp;
    }
    const act = biz.offer_text && (!biz.offer_until || biz.offer_until >= today()) ? biz.offer_text : "";
    S.pages = build({ type, biz, spec: S.spec, items, extras: S.extra.slice(0, 6), logo, seed: S.seed, col: val("st_col"), link: location.host + location.pathname.replace(/index\.html$/, "") + "#b/" + biz.slug, offer: act });
    S.meta = { type, biz };
    out.innerHTML = `<div class="stp">${S.pages.map(pg => `<div class="stpage">${pg.svg}</div>`).join("")}</div>
      <div class="row noprint" style="justify-content:center"><button class="btn" data-st="again">New look</button><button class="btn alt" data-st="dl">Download images</button><button class="btn alt" data-st="print">Print or save as PDF</button><button class="btn alt" data-st="savepriv">Save privately</button><button class="btn" data-st="publish">Publish on my page</button></div>
      <p class="mu noprint" style="text-align:center">Check names, prices and phone numbers before you share. Publishing puts it on your public page for visitors to see.</p>`;
  }

  /* ---------- events ---------- */
  document.addEventListener("click", async e => {
    const b = e.target.closest("[data-st]"); if (!b) return; const k = b.dataset.st;
    if (k === "rmextra") { S.extra.splice(+b.dataset.i, 1); const x = $("#st_extras"); if (x) x.innerHTML = extrasHtml(); return; }
    if (k === "print") return window.print();
    if (!S.pages.length && k !== "make") return;
    b.disabled = true;
    try {
      const nm = slug2(S.meta ? S.meta.biz.name : "design");
      if (k === "make") await make(false);
      else if (k === "again") await make(true);
      else if (k === "dl") { for (let i = 0; i < S.pages.length; i++) saveAs(await toBlob(S.pages[i], "image/png"), `${nm}-${S.meta.type}-${i + 1}.png`); }
      else if (k === "savepriv") { if (!(window.vaCanSave && window.vaCanSave())) toast("You do not have permission to save designs."); else for (let i = 0; i < S.pages.length; i++) await window.vaSave(await toBlob(S.pages[i], "image/png"), `${nm}-${S.meta.type}-${i + 1}`); }
      else if (k === "publish") {
        if (!(window.vaCanSave && window.vaCanSave())) toast("You do not have permission to publish designs.");
        else if (!S.meta.biz.published && !window.confirm("Your business page is not public yet, so visitors will not see this until you publish your page. Publish the design anyway?")) { /* cancelled */ }
        else { for (const pg of S.pages) await window.vaPublish(await toBlob(pg, "image/jpeg", .88), pg.title, S.meta.type); toast("Published. Visitors can now see it on your page."); }
      }
    } catch (x) { if (!x || !x.shown) toast("Something went wrong. Please try again."); }
    b.disabled = false;
  });
  document.addEventListener("change", async e => {
    const t = e.target;
    if (t.dataset && t.dataset.stPick) { if (t.checked) S.pick.add(t.dataset.stPick); else S.pick.delete(t.dataset.stPick); }
    else if (t.id === "st_files") { for (const f of Array.from(t.files || []).slice(0, 6)) { const d = await fileData(f, 1000); if (d && S.extra.length < 6) S.extra.push(d); } const x = $("#st_extras"); if (x) x.innerHTML = extrasHtml(); }
    else if (t.id === "st_ok") S.ok = t.checked;
    else if (t.id === "st_type") S.type = t.value;
  });

  window.VStudio = { build, FM };
  const st = document.createElement("style");
  st.textContent = `.stpicks{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px}.stpick{display:block;position:relative;border:1.5px solid var(--ln);border-radius:12px;padding:6px;font-size:13px;cursor:pointer;color:var(--ink)}
.stpick input{position:absolute;top:10px;left:10px;width:18px;height:18px}.stpick img,.stpick .nopic{display:block;width:100%;height:90px;object-fit:cover;border-radius:8px;margin-bottom:4px;background:var(--field);text-align:center;line-height:90px;color:var(--mu)}
.stxs{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.stx{position:relative}.stx img{width:84px;height:84px;object-fit:cover;border-radius:10px;display:block}.stx button{position:absolute;top:-6px;right:-6px;padding:0 8px;border-radius:99px}
.stp{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px;margin:16px 0}.stpage{border:1px solid var(--ln);box-shadow:0 8px 24px rgba(15,23,42,.12);background:#fff}.stpage svg{display:block;width:100%;height:auto}
@media print{.stp{display:block;margin:0}.stpage{border:0;box-shadow:none;break-after:page}.stpage svg{width:100%;max-height:100vh}}`;
  document.head.appendChild(st);
})();
