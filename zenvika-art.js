"use strict";
/* zenvika imagery. Every picture slot tries a real photo first and falls back to generated artwork,
   so each page looks finished before any photos are added. Put photos in the images folder using the names in README.txt. */
(function () {
  const PALS = { food: ["#f97316", "#dc2626"], beauty: ["#ec4899", "#7c3aed"], fashion: ["#6366f1", "#0ea5e9"], tech: ["#0891b2", "#2563eb"], gen: ["#2563eb", "#7c3aed"] };
  const BANNER = { discover: "gen", list: "food", promote: "beauty", assistant: "fashion", apps: "tech", privacy: "gen", account: "tech" };
  const HERO = ["gen", "food", "beauty", "fashion", "tech", "gen"];

  /* Generated artwork: layered waves and circles, different for every seed */
  function svg(seed, pal, w, h) {
    const r = rng(seed), R = (a, b) => a + r() * (b - a);
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${pal[0]}"/><stop offset="1" stop-color="${pal[1]}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/>`;
    for (let i = 0; i < 5; i++) s += `<circle cx="${Math.round(R(0, w))}" cy="${Math.round(R(0, h))}" r="${Math.round(R(h * .06, h * .3))}" fill="#fff" opacity="${R(.05, .14).toFixed(2)}"/>`;
    for (let i = 0; i < 3; i++) {
      const y = Math.round(R(h * .4, h * .95)), a = Math.round(R(h * .08, h * .24));
      s += `<path d="M0 ${y} C ${w * .25} ${y - a}, ${w * .5} ${y + a}, ${w * .75} ${y - a / 2} S ${w} ${y} ${w} ${y} L ${w} ${h} L 0 ${h} Z" fill="#fff" opacity="${(.08 + i * .06).toFixed(2)}"/>`;
    }
    return s + "</svg>";
  }
  const uri = s => `url('data:image/svg+xml;utf8,${encodeURIComponent(s)}')`;
  const art = (seed, kind, w, h) => uri(svg(hash(String(seed)), PALS[kind] || PALS.gen, w, h));
  const layered = (file, seed, kind, w, h) => `url('images/${file}'), ${art(seed, kind, w, h)}`;   // a missing photo simply shows the artwork
  const initials = n => (String(n || "").match(/[A-Za-z0-9]+/g) || ["V"]).slice(0, 2).map(w => w[0].toUpperCase()).join("");
  const kindB = b => kindOf(b.type || "");
  const cover = b => (b.cover ? `url('${b.cover}'), ` : "") + layered(`cat-${kindB(b)}.jpg`, b.id || b.name, kindB(b), 700, 300);
  const badge = b => `<div class="bcover" style="background-image:${esc(cover(b))}">${b.logo ? `<img class="blogo" src="${esc(b.logo)}" alt="">` : `<span class="mono">${esc(initials(b.name))}</span>`}</div>`;

  /* Banners: the first heading and intro of a page become a photo banner */
  function banner(key, html) {
    const m = String(html).match(/^(\s*<div class="noprint">)?\s*<h1>([\s\S]*?)<\/h1>\s*(<p class="lead">[\s\S]*?<\/p>)?/);
    if (!m) return html;
    const bg = esc(layered(`banner-${key}.jpg`, "banner-" + key, BANNER[key] || "gen", 1400, 420));
    return (m[1] || "") + `<section class="banner noprint" style="background-image:${bg}"><div><h1>${m[2]}</h1>${m[3] || ""}</div></section>` + html.slice(m[0].length);
  }
  ["discover", "list", "promote", "assistant", "apps", "privacy", "account"].forEach(k => { const f = V[k]; if (f) V[k] = (...a) => banner(k, f(...a)); });

  /* Home page: a slideshow that uses whichever hero photos exist (hero1.jpg to hero6.jpg) */
  V.home = () => `<section class="hero photo" id="heroshow">${HERO.map((k, i) => `<div class="slide" style="background-image:${esc(layered(`hero${i + 1}.jpg`, "hero" + (i + 1), k, 1400, 700))}"></div>`).join("")}
    <div class="in"><h1>Build. Market. Grow.</h1><p class="lead">Find local businesses with their phone numbers and locations, and get free marketing tools.</p>
    <div class="row"><a class="btn" href="#discover">Find businesses</a><a class="btn alt" href="#list">Create your business page</a></div></div></section>
    <div class="grid">${[["find", "Find", "Search by type of business and where you are.", "gen"], ["contact", "Contact", "Call or message a business in one tap.", "food"], ["grow", "Grow", "Free brochures, plans and advice for owners.", "tech"]]
      .map(c => `<div class="card pc"><div class="pcimg" style="background-image:${esc(layered(`home-${c[0]}.jpg`, "home-" + c[0], c[3], 600, 300))}"></div><h3>${c[1]}</h3><p class="mu">${c[2]}</p></div>`).join("")}</div>`;

  function initSlides() {
    const box = $("#heroshow"); if (!box) return;
    const sl = Array.from(box.querySelectorAll(".slide")); let left = sl.length;
    const fin = () => {
      if (--left) return;
      const ok = sl.filter(s => s.dataset.ok); sl.forEach(s => { if (!s.dataset.ok && ok.length) s.remove(); });
      const use = ok.length ? ok : [sl[0]]; let i = 0; use[0].classList.add("on");
      if (use.length > 1 && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches))
        window.__hero = setInterval(() => { use[i].classList.remove("on"); i = (i + 1) % use.length; use[i].classList.add("on"); }, 6000);
    };
    sl.forEach((s, i) => { const im = new Image(); im.onload = () => { s.dataset.ok = "1"; fin(); }; im.onerror = fin; im.src = `images/hero${i + 1}.jpg`; });
  }
  const baseDraw = draw;
  draw = function (dir, quiet) { clearInterval(window.__hero); baseDraw(dir, quiet); setTimeout(initSlides, 0); };

  window.VArt = { cover, badge, banner, art };

  const st = document.createElement("style");
  st.textContent = `.banner{position:relative;overflow:hidden;border-radius:20px;color:#fff;padding:34px 24px;margin-bottom:18px;background-size:cover;background-position:center}
.banner::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(15,23,42,.74),rgba(15,23,42,.3))}
.banner>div{position:relative}.banner h1{color:#fff;margin:0 0 8px}.banner .lead{color:#e8eef7;margin:0;max-width:56ch}
.hero.photo .slide{animation:none;opacity:0;transition:opacity 1.2s ease}.hero.photo .slide.on{opacity:1}
.pc{padding:0;overflow:hidden}.pc h3{padding:12px 15px 0}.pc p{padding:0 15px 14px}.pcimg{height:130px;background-size:cover;background-position:center}
.card.bc{overflow:hidden}.bcover{position:relative;height:104px;margin:-15px -15px 26px;background-size:cover;background-position:center}
.bcover .mono,.bcover .blogo{position:absolute;left:14px;bottom:-20px;width:44px;height:44px;border-radius:50%;background:#fff;box-shadow:0 2px 8px rgba(15,23,42,.25);object-fit:cover}
.bcover .mono{color:var(--pri);font:800 17px/44px system-ui,sans-serif;text-align:center}
.hero.cover{position:relative;overflow:hidden;color:#fff;border:0;background-size:cover;background-position:center}
.hero.cover::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(15,23,42,.8),rgba(15,23,42,.38))}
.hero.cover>*{position:relative}.hero.cover h1{color:#fff}.hero.cover .lead,.hero.cover .mu{color:#e2e8f0}
.hero.cover .btn.alt{background:rgba(255,255,255,.14);color:#fff;border-color:rgba(255,255,255,.55)}
.gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.gal img{width:100%;height:120px;object-fit:cover;border-radius:10px;display:block}
@media print{.banner{display:none}}`;
  document.head.appendChild(st);
  try { draw(0); } catch (e) {}
})();
