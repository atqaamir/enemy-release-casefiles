(() => {
  "use strict";

  const COLORS = { dace: "#1d7a6a", goby: "#c0522b", amphipod: "#6a5fc1" };
  const LENSES = [
    { key: "H", name: "Claim", full: "Hypothesis", desc: "What exactly does each study claim? Same hypothesis name, but watch what the invader is compared against." },
    { key: "O", name: "Method", full: "Operationalization", desc: "How is the claim turned into something measurable? Which variables, which samples, which statistics?" },
    { key: "C", name: "Scene", full: "Context", desc: "Which ecological conditions frame each result: place, species, enemies, time since invasion?" },
    { key: "E", name: "Verdict", full: "Evidence", desc: "Does the evidence support, contradict or only partly support the hypothesis, and with what caveats?" }
  ];
  const SANKEY_PATHS = {
    dace: [["home", "kinds"], ["time", "kinds"], ["time", "rate"]],
    goby: [["neigh", "kinds"], ["neigh", "load"], ["neigh", "rate"], ["time", "kinds"], ["time", "load"]],
    amphipod: [["neigh", "rate"], ["neigh", "load"], ["neigh", "harm"]]
  };
  const SANKEY_REF = {
    dace: { kinds: 0, rate: 2 },
    goby: { kinds: 0, load: 1, rate: 2 },
    amphipod: { rate: 0, load: 1, harm: 2 }
  };
  const MID_NODES = {
    home: { label: "Itself, back home", def: "Compared with itself back home: the invader in its new range vs. the same species in its original (native) range. Example: Irish dace vs. dace in Britain and mainland Europe.", col: 1 },
    neigh: { label: "Native neighbours", def: "Compared with native neighbours: the invader vs. local species living in the same place today. Example: round goby vs. native logperch in the same river.", col: 1 },
    time: { label: "Itself, over time", def: "Compared with itself over time: recently arrived vs. long-established populations of the invader. Asks whether the escape from enemies fades.", col: 1 },
    kinds: { label: "Parasite kinds", term: "richness", def: "Parasite kinds (richness): how many different types of parasite were found, not how many worms.", col: 2 },
    load: { label: "Parasites per host", term: "abundance", def: "Parasites per host (abundance): the average number of parasite individuals per animal, counting uninfected ones as zero.", col: 2 },
    rate: { label: "Infection rate", term: "prevalence", def: "Infection rate (prevalence): the percentage of animals carrying at least one parasite.", col: 2 },
    harm: { label: "Harm & resistance", term: "parasite-induced mortality", def: "Harm & resistance: whether parasites kill the host, and whether the host fights infection off after contact.", col: 2 }
  };
  const STAMP_TIP = {
    supports: "Case closed: the evidence answers the question. The results support the enemy release hypothesis.",
    supports_fading: "Case reopened: supported at first, but later evidence shows the effect fading as the invader picks up local parasites.",
    partial: "Case open: the evidence is mixed. Some predictions hold (less harm), others do not (infection rate), so the question is not settled."
  };
  const VERDICT_POS = { supports: 86, supports_fading: 62, partial: 47 };

  let D = null;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const study = (id) => D.studies.find((s) => s.id === id);

  /* ---------- glossary terms ---------- */
  function termify(text) {
    let out = esc(text);
    const keys = Object.keys(D.glossary).sort((a, b) => b.length - a.length);
    const done = new Set();
    for (const k of keys) {
      if (done.size > 3) break;
      const re = new RegExp(`\\b(${k.replace(/[-]/g, "\\-")})(s?)\\b`, "i");
      if (re.test(out) && !done.has(k)) {
        out = out.replace(re, (m) => `<span class="term" tabindex="0" data-term="${esc(k)}">${m}</span>`);
        done.add(k);
      }
    }
    return out;
  }
  function bindTerms(root) {
    const tip = $("#tip");
    $$(".term", root).forEach((t) => {
      const show = () => {
        const k = t.dataset.term;
        tip.innerHTML = `<b>${esc(k)}</b><br>${esc(D.glossary[k])}`;
        tip.hidden = false;
        const r = t.getBoundingClientRect();
        const left = Math.min(window.innerWidth - 300, Math.max(8, r.left));
        tip.style.left = left + "px";
        tip.style.top = r.bottom + 8 + "px";
      };
      const hide = () => (tip.hidden = true);
      t.addEventListener("mouseenter", show);
      t.addEventListener("focus", show);
      t.addEventListener("mouseleave", hide);
      t.addEventListener("blur", hide);
    });
  }

  /* ---------- source drawer ---------- */
  function srcBtn(studyId, ref) {
    const label = ref.page && ref.page !== "TBC" ? ref.page : ref.loc;
    return `<button class="src" data-study="${studyId}" data-ref='${esc(JSON.stringify(ref))}'>${esc(label)}</button>`;
  }
  function openSource(studyId, ref) {
    const s = study(studyId);
    const src = D.sources[s.source];
    const url = src.url + (ref.anchor || "");
    $("#drawer-title").textContent = ref.title || ref.finding || ref.measure || ref.text || s.codename;
    $("#drawer-body").innerHTML = `
      <dl>
        <dt>Case</dt><dd>${s.case_no} · ${esc(s.codename)}</dd>
        <dt>Where</dt><dd>${esc(ref.loc || "")}</dd>
        ${ref.page && ref.page !== "TBC" ? `<dt>Page / item</dt><dd>${esc(ref.page)}</dd>` : ""}
        ${ref.quote ? `<dt>Passage</dt><dd><em>“${esc(ref.quote)}”</em></dd>` : ""}
      </dl>
      <div class="cite">${esc(src.citation)}<br><small>${esc(src.access)}</small></div>
      <a class="btn" href="${esc(url)}" target="_blank" rel="noopener">Open the paper${ref.anchor ? " at this item" : ""} ↗</a>`;
    const d = $("#drawer");
    d.classList.add("open");
    d.setAttribute("aria-hidden", "false");
    $(".drawer-close").focus();
  }
  function closeDrawer() {
    const d = $("#drawer");
    d.classList.remove("open");
    d.setAttribute("aria-hidden", "true");
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".src");
    if (b) { openSource(b.dataset.study, JSON.parse(b.dataset.ref)); return; }
    if (e.target.closest(".drawer-close")) closeDrawer();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });

  /* ---------- nav dropdown ---------- */
  function closeMenu() {
    const d = $(".nav-drop"); if (!d) return;
    d.classList.remove("open"); $("button", d).setAttribute("aria-expanded", "false");
  }
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".nav-drop > button");
    if (btn) { const d = btn.parentElement, open = !d.classList.contains("open"); d.classList.toggle("open", open); btn.setAttribute("aria-expanded", open); return; }
    if (!e.target.closest(".nav-drop")) closeMenu();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });
  document.addEventListener("click", (e) => { if (!e.target.closest(".stamp, [data-tip], .term")) $("#tip").hidden = true; });

  /* ---------- routing ---------- */
  function route() {
    const h = location.hash.replace(/^#\/?/, "");
    const [page, arg, step] = h.split("/");
    closeDrawer();
    $$(".nav a").forEach((a) => a.classList.remove("active"));
    let key = "home";
    if (page === "case" && study(arg)) { renderCase(arg, step); key = arg; }
    else if (page === "briefing") { renderBriefing(); key = "briefing"; }
    else if (page === "method") { renderMethod(); key = "method"; }
    else if (page === "lab") { renderLab(); key = "lab"; }
    else renderHome();
    const active = $(`.nav a[data-route="${key}"]`);
    if (active) active.classList.add("active");
    const inMenu = ["home", "briefing", "lab", "method"].includes(key);
    $(".nav-drop > button").classList.toggle("active", inMenu);
    closeMenu();
    window.scrollTo({ top: 0, behavior: "instant" });
    bindTerms($("#main"));
  }

  /* ---------- HOME / DASHBOARD ---------- */
  function renderHome() {
    const H = D.hypothesis;
    $("#main").innerHTML = `
      <section class="hero">
        <div>
          <p class="kicker">One hypothesis · three freshwater studies</p>
          <h1>Do invaders win because they left their enemies behind?</h1>
          <p class="lede">Some animals and plants moved by people take over their new home. The <strong>enemy release hypothesis</strong> says they succeed because they left their parasites and predators behind: with fewer enemies holding them back, they can grow, spread and outcompete local species. Three studies of rivers and lakes put this idea to the test. They share a name but ask different questions, measure different things and reach different verdicts.</p>
          <svg class="hypo-mini" viewBox="0 0 320 70" aria-hidden="true">
            <text x="4" y="12" fill="#8a7f69" font-size="10" font-family="Special Elite">HOME</text>
            <text x="262" y="12" fill="#8a7f69" font-size="10" font-family="Special Elite">NEW PLACE</text>
            <g transform="translate(40,42)"><ellipse rx="22" ry="10" fill="#1d7a6a"/><path d="M20 0 L32 -9 L32 9 Z" fill="#1d7a6a"/>${[[-10,-17],[4,-19],[-18,14],[8,16],[22,-14]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.5" fill="#c0522b"/>`).join("")}</g>
            <path d="M90 42 H220" stroke="#c9a55c" stroke-dasharray="4 4" fill="none"/><path d="M214 37 L222 42 L214 47" stroke="#c9a55c" fill="none"/>
            <g transform="translate(272,42)"><ellipse rx="22" ry="10" fill="#1d7a6a"/><path d="M20 0 L32 -9 L32 9 Z" fill="#1d7a6a"/><circle cx="2" cy="-17" r="3.5" fill="#c0522b"/></g>
          </svg>
          <div class="hero-actions">
            <a class="btn" href="#/briefing">New to this? 2-minute briefing</a>
            <button class="btn ghost" data-scroll="compare">Jump to the comparison</button>
          </div>
        </div>
        <div class="hypo-card">
          <p class="kicker">What is being tested</p>
          <h2 class="hypo-name">The enemy release hypothesis</h2>
          <blockquote>“${esc(H.network_definition)}”</blockquote>
          <small>Hypothesis “Enemy release (ER)” in the <a href="${esc(H.network_url)}" target="_blank" rel="noopener">Hi Knowledge invasion biology hypothesis network</a>. Definition as published in <a href="${esc(H.network_definition_url)}" target="_blank" rel="noopener">Enders et al. 2020</a> (Global Ecology and Biogeography 29:978-991, Table 1).</small>
        </div>
      </section>

      <section class="section" aria-labelledby="cases-h">
        <div class="section-head"><div><p class="kicker">The evidence</p><h2 id="cases-h">Three case files</h2></div></div>
        <div class="cards">${D.studies.map(cardHTML).join("")}</div>
      </section>

      <section class="section" aria-labelledby="lens-h">
        <div class="section-head"><div><p class="kicker">H · O · C · E</p><h2 id="lens-h">Compare through one lens at a time</h2></div>
          <p>Pick a lens to line up the three studies on the same question.</p></div>
        <div class="lens-tabs" role="tablist">${LENSES.map((l, i) => `<button role="tab" aria-selected="${i === 0}" data-lens="${l.key}"><b>${l.key}</b>${l.name} <span class="pill">${l.full}</span></button>`).join("")}</div>
        <p class="lens-desc" id="lens-desc"></p>
        <div class="matrix" id="matrix"></div>
      </section>

      <section class="section panel" id="sankey-section" aria-labelledby="sankey-h">
        <div class="section-head"><div><p class="kicker">Same name, three meanings</p><h2 id="sankey-h">Trace each study from comparison to verdict</h2></div>
</div>
        <div class="sankey-desktop sankey-wrap">
          <div class="sankey-cols">
            <span><b>The study</b>case file</span>
            <span><b>Compared against</b><span class="tag meaning">Meaning</span></span>
            <span><b>What was measured</b><span class="tag measurement">Measurement</span></span>
            <span><b>Verdict</b>evidence</span>
          </div>
          <svg id="sankey" viewBox="0 0 1000 400" role="img" aria-labelledby="sankey-title sankey-desc">
            <title id="sankey-title">Flow of three studies through comparison baseline and measurement to verdict</title>
            <desc id="sankey-desc">Dace: compared with itself at home and over time, measured parasite kinds and infection rate, verdict supports. Round goby: compared with native neighbours and over time, measured parasite kinds, parasites per host and infection rate, verdict supports but fading. Amphipods: compared with native neighbours, measured infection rate, parasites per host, and harm and resistance, verdict partly supports.</desc>
          </svg>
          <div class="sankey-legend">
            <span>Highlight:</span>
            ${D.studies.map((s) => `<button aria-pressed="false" data-hl="${s.id}"><span class="dot" style="background:${COLORS[s.id]}"></span>${s.case_no} ${esc(s.invader_short)}</button>`).join("")}
          </div>
          <p class="sankey-note">Band width carries no quantity here: all bands are equal. Follow the paths, not the thickness. Hover over any box for an explanation; click a band for its source.</p>
          <div class="sankey-info" id="sankey-info" aria-live="polite">Hover or tap a study to trace its path.</div>
        </div>
        <div class="sankey-mobile">${D.studies.map(mobilePath).join("")}</div>
      </section>

      <section class="section panel" id="map-section" aria-labelledby="map-h">
        <div class="section-head"><div><p class="kicker">The same picture, simplified</p><h2 id="map-h">The meaning map</h2></div>
          <p>Each study asks a slightly different version of “enemy release”.</p></div>
        ${meaningMap()}
        <div class="sankey-info" id="map-info" aria-live="polite">Tap or click any box or heading for an explanation. Hover or tap a grey code (HA, AN, I, D) to see what it means.</div>
        
      </section>

      <section class="section" aria-labelledby="diff-h">
        <div class="section-head"><div><p class="kicker">Explaining the differences</p><h2 id="diff-h">Different rulers, or different questions?</h2></div>
          <p>Some differences are only in <em>how</em> enemy release was measured. Others change <em>what</em> the hypothesis claims.</p></div>
        <div class="diffs">
          ${["meaning", "measurement"].map((k) => `
            <div class="diff-col">
              <h3><span class="tag ${k}">${k === "meaning" ? "Meaning" : "Measurement"}</span>${k === "meaning" ? "The hypothesis itself changes" : "Same idea, different ruler"}</h3>
              ${D.differences.filter((d) => d.kind === k).map((d) => `
                <div class="diff"><h4>${esc(d.title)}</h4><p>${termify(d.text)}</p>
                <div class="dots">${d.studies.map((id) => `<a href="#/case/${id}" title="Case ${study(id).case_no}" class="dot" style="background:${COLORS[id]}"></a>`).join("")}</div></div>`).join("")}
            </div>`).join("")}
        </div>
      </section>

      <section class="section panel" aria-labelledby="meter-h">
        <div class="section-head"><div><p class="kicker">The verdicts</p><h2 id="meter-h">How strongly does each case support enemy release?</h2></div>
          <p>A qualitative placement based on each paper's own results, not a statistical score.</p></div>
        <div class="meter">
          ${D.studies.map((s) => `<a class="meter-pin c-${s.id}" style="left:${VERDICT_POS[s.verdict]}%" href="#/case/${s.id}/4"><span>${s.case_no} ${esc(s.verdict_label)}</span><i></i></a>`).join("")}
          <div class="meter-bar"></div>
          <div class="meter-labels"><span>Contradicts</span><span>Neutral / mixed</span><span>Supports</span></div>
        </div>
        <div class="meter-explain">${D.studies.map((s) => `<div class="c-${s.id}"><strong>${s.case_no} ${esc(s.invader_short)}:</strong> ${esc(s.one_liner)}</div>`).join("")}</div>
      </section>
      <section class="section" aria-labelledby="refs-h">
        <div class="section-head"><div><p class="kicker">Sources</p><h2 id="refs-h">The three publications</h2></div></div>
        <div class="refs-list">${D.studies.map((s) => { const src = D.sources[s.source]; return `<div class="ref-item c-${s.id}" data-case="${s.id}" role="link" tabindex="0" aria-label="Open case file ${s.case_no}">
          <span class="case-no">CASE ${s.case_no}</span>
          <p>${esc(src.authors_year)} <a class="ref-title" href="https://doi.org/${esc(src.doi)}" target="_blank" rel="noopener">${esc(src.title)}</a> ${esc(src.journal)}</p></div>`; }).join("")}</div>
      </section>`;

    initLens("H");
    $$(".lens-tabs button").forEach((b) => b.addEventListener("click", () => initLens(b.dataset.lens)));
    drawSankey();
    initMap();
    $$(".ref-item").forEach((box) => {
      const open = () => (location.hash = `#/case/${box.dataset.case}`);
      box.addEventListener("click", (e) => { if (!e.target.closest("a")) open(); });
      box.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.target.closest("a")) open(); });
    });
    $$('[data-scroll="compare"]').forEach((b) => b.addEventListener("click", () => {
      const target = window.matchMedia("(max-width: 900px)").matches ? "#map-section" : "#sankey-section";
      $(target).scrollIntoView({ behavior: "smooth", block: "start" });
    }));
  }

  function cardHTML(s) {
    return `<article class="card c-${s.id}">
      <span class="case-no">CASE ${s.case_no}</span>
      <h3>${esc(s.codename)}</h3>
      <span class="meta">${esc(s.invader)} · ${esc(s.habitat)}</span>
      <dl>
        <dt>Compared with</dt><dd>${s.compared_against.map((x) => `<span class="li">${esc(x)}</span>`).join("")}</dd>
        <dt>Measured</dt><dd>${s.measures.map((x) => `<span class="li">${esc(x)}</span>`).join("")}</dd>
        <dt>Enemies</dt><dd>${esc(s.enemies)}</dd>
        <dt>Verdict</dt><dd><span class="verdict ${s.verdict}">${esc(s.verdict_label)}</span></dd>
      </dl>
      <span class="spacer"></span>
      <span class="meta">${esc(D.sources[s.source].short)}</span>
      <a class="btn" href="#/case/${s.id}">Open the case file →</a>
    </article>`;
  }

  function initLens(key) {
    const lens = LENSES.find((l) => l.key === key);
    $$(".lens-tabs button").forEach((b) => b.setAttribute("aria-selected", b.dataset.lens === key));
    $("#lens-desc").textContent = lens.desc;
    $("#matrix").innerHTML = D.studies.map((s) => {
      const block = s[key];
      let list = "";
      if (key === "H") list = (block.evidence || []).map((e) => `<li>${esc(e.text)} ${srcBtn(s.id, e)}</li>`).join("");
      if (key === "O") list = block.items.map((it) => `<li><strong>${termify(it.measure)}</strong> ${srcBtn(s.id, it)}</li>`).join("");
      if (key === "C") list = block.items.map((it) => `<li><strong>${esc(it.label)}:</strong> ${esc(it.text)} ${srcBtn(s.id, it)}</li>`).join("");
      if (key === "E") list = block.items.map((it) => `<li>${esc(it.finding)} ${srcBtn(s.id, it)}</li>`).join("");
      return `<div class="cell c-${s.id}">
        <h4><span class="dot" style="background:${COLORS[s.id]}"></span>${s.case_no} · ${esc(s.invader_short)}${key === "E" ? ` <span class="verdict ${s.verdict}">${esc(s.verdict_label)}</span>` : ""}</h4>
        <p>${termify(block.plain)}</p>
        <ul>${list}</ul>
        <a href="#/case/${s.id}/${LENSES.indexOf(lens) + 1}">Read this in the case file →</a>
      </div>`;
    }).join("");
    bindTerms($("#matrix"));
  }

  /* ---------- MEANING MAP ---------- */
  const MAP_CHIPS = [
    { id: "dace", col: 0, row: 0, res: "supports", resLabel: "Supported", clock: true, code: "HAI",
      text: "Irish dace carry 3 helminth species vs 24 in Great Britain and 84 in continental Europe; the newest populations carry fewest.", ref: 0 },
    { id: "goby", col: 1, row: 0, res: "supports_fading", resLabel: "Supported, fading", clock: true, code: "ANI", hik: "Listed in the Hi Knowledge sheet as ANI, Supported.",
      text: "Gobies: 8 parasite kinds vs 25 and 24 in two native fish, but kinds rose from 6 to 15 in Lake St. Clair within 15 years.", ref: 0 },
    { id: "amphipod", col: 1, row: 0, res: "against", resLabel: "Not supported", clock: false, code: "ANI",
      text: "Infection rate: the invader was less infected than 4 native lineages, similar to 2 and more infected than 1.", ref: 0 },
    { id: "amphipod", col: 1, row: 1, res: "supports", resLabel: "Partly supported", clock: false, code: "AND",
      text: "Harm: no sign of parasite-caused deaths in the invader, unlike 5 native lineages; but 2 native lineages did just as well.", ref: 1 }
  ];
  const CODE_PARTS = {
    HA: "home vs. away: the invader in its native vs. invaded range",
    AN: "aliens vs. natives living in the same place",
    I: "measured by infestation (enemy numbers, parasite loads)",
    D: "measured by damage (harm the enemies cause)"
  };
  function codeTip(code) {
    const one = (c) => {
      if (CODE_PARTS[c]) return `${c} = ${CODE_PARTS[c]}`;
      const cmp = c.slice(0, 2), ind = c.slice(2);
      return `${c} = ${CODE_PARTS[cmp]}, ${CODE_PARTS[ind]}`;
    };
    return `Hi Knowledge code. ${code.split(/\s*\+\s*/).map(one).join("; ")}. These codes come from the network's expert-annotated sheet (see Data lab).`;
  }
  const codeSpan = (code) => `<span class="code" data-tip="${esc(codeTip(code))}" tabindex="0">${code}</span>`;
  function meaningMap() {
    const cols = ["Compared with itself in its home range", "Compared with native species living alongside it"];
    const colTag = ["Biogeographic", "Community"];
    const colCode = ["HA", "AN"];
    const colShort = ["vs. itself at home", "vs. native neighbours"];
    const rows = ["Fewer enemies", "Less harm from enemies"];
    const rowSub = ["counts: kinds, worms, % infected", "deaths, resistance"];
    const colTip = [
      "Biogeographic comparison: does the invader carry fewer enemies in its new range than the same species does back in its native range? Example: Irish dace vs. dace in Britain and mainland Europe.",
      "Community comparison: does the invader carry fewer enemies than the native species it lives and competes with today? Example: round goby vs. native logperch in the same river."];
    const rowTip = [
      "Release as fewer enemies: tested by counting parasites, i.e. how many kinds, how many worms per host, or what share of animals is infected.",
      "Release as less harm: the invader may still get infected, but suffers less from it, e.g. fewer parasite-caused deaths or better resistance. Fewer enemies only matter if they would have hurt the invader."];
    const emptyTip = "Hi Knowledge code HAD: does the invader suffer less damage from enemies than in its home range? None of our three studies measured this, but the Hi Knowledge sheet lists 26 annotations that do (17 supporting).";
    let cells = "";
    rows.forEach((r, ri) => {
      cells += `<div class="mm-row r${ri}" data-tip="${esc(rowTip[ri])}"><strong>${r} ${codeSpan(["I", "D"][ri])}</strong><span>${rowSub[ri]}</span></div>`;
      cols.forEach((c, ci) => {
        const chips = MAP_CHIPS.map((ch, i) => ({ ...ch, i })).filter((ch) => ch.col === ci && ch.row === ri);
        cells += `<div class="mm-cell c${ci} r${ri}" data-label="${esc(r)}" data-tip="${esc(rowTip[ri])}">${chips.length ? chips.map((ch) => { const s = study(ch.id); return `<button class="mm-chip c-${ch.id}" data-chip="${ch.i}" data-tip="${esc(`Case ${s.case_no} · Hi Knowledge code ${ch.code} · ${ch.resLabel}: ${ch.text}${ch.clock ? " Also tests whether release lasts over time." : ""}${ch.hik ? " " + ch.hik : ""} Click for the source.`)}">
            <span class="mm-case">${s.case_no} ${esc(s.invader_short)} ${codeSpan(ch.code)}</span>
            <span class="mm-res ${ch.res}">${ch.resLabel}</span></button>`; }).join("")
          : `<p class="mm-empty" data-tip="${esc(emptyTip)}"><span class="mm-long">Not tested by these three studies.<br><small>Code HAD: 26 annotations in the Hi Knowledge sheet test it.</small></span><span class="mm-short">Not tested here · HAD</span></p>`}</div>`;
      });
    });
    return `<div class="mm"><div class="mm-corner"></div>
      ${cols.map((c, i) => `<div class="mm-head c${i}" data-tip="${esc(colTip[i])}"><span class="mm-long">${c}</span><span class="mm-short">${colShort[i]}</span><span class="mm-tags"><span class="pill">${colTag[i]}</span>${codeSpan(colCode[i])}</span></div>`).join("")}${cells}</div>`;
  }
  function initMap() {
    const tip = $("#tip");
    const sec = $("#map-section");
    const tipEl = (t) => { const el = t.closest("[data-tip]"); return el && sec.contains(el) && !el.classList.contains("mm-cell") ? el : null; };
    sec.addEventListener("mouseover", (e) => { const el = tipEl(e.target); if (el) { tip.textContent = el.dataset.tip; tip.hidden = false; } else tip.hidden = true; });
    sec.addEventListener("mousemove", (e) => { tip.style.left = Math.min(window.innerWidth - 300, e.clientX + 14) + "px"; tip.style.top = e.clientY + 16 + "px"; });
    sec.addEventListener("mouseleave", () => (tip.hidden = true));
    $$("#map-section .code").forEach((c) => c.addEventListener("click", (e) => {
      e.stopPropagation(); $("#map-info").textContent = c.dataset.tip;
    }));
    $$("#map-section [data-tip]").forEach((el) => {
      if (el.classList.contains("mm-chip") || el.classList.contains("code")) return;
      el.addEventListener("click", (e) => {
        if (el.classList.contains("mm-cell") && e.target.closest(".mm-chip, .mm-empty")) return;
        $$(".mm-chip").forEach((x) => x.classList.remove("on"));
        $("#map-info").textContent = el.dataset.tip;
      });
    });
    $$(".mm-chip").forEach((b) => b.addEventListener("click", () => {
      $$(".mm-chip").forEach((x) => x.classList.remove("on"));
      b.classList.add("on");
      const ch = MAP_CHIPS[+b.dataset.chip], s = study(ch.id);
      const meas = s.O.items.map((it) => it.measure).join(" · ");
      $("#map-info").innerHTML = `<strong>Case ${s.case_no} · ${esc(s.codename)}</strong><br>${esc(ch.text)} ${srcBtn(s.id, s.E.items[ch.ref])}<br><small>Measured: ${esc(meas)}</small> <a href="#/case/${s.id}">Open case file →</a>`;
    }));
  }
  /* ---------- SANKEY ---------- */
  function drawSankey() {
    const svg = $("#sankey");
    if (!svg) return;
    const NS = "http://www.w3.org/2000/svg";
    const X = [10, 270, 530, 790], W = 200, H = 46;
    const nodes = {};
    D.studies.forEach((s, i) => (nodes[s.id] = { x: X[0], y: 40 + i * 120, label: `${s.case_no} ${s.invader_short}`, study: s.id, def: s.one_liner }));
    ["home", "neigh", "time"].forEach((k, i) => (nodes[k] = { x: X[1], y: 40 + i * 120, ...MID_NODES[k] }));
    ["kinds", "load", "rate", "harm"].forEach((k, i) => (nodes[k] = { x: X[2], y: 15 + i * 98, ...MID_NODES[k] }));
    const vlabel = { supports: "Supports", supports_fading: "Supports, but fading", partial: "Partly supports" };
    ["supports", "supports_fading", "partial"].forEach((k, i) => (nodes["v_" + k] = { x: X[3], y: 40 + i * 120, label: vlabel[k], verdict: k, def: { supports: "Supports: the results match what the enemy release hypothesis predicts.", supports_fading: "Supports, but fading: supported now, but the advantage shrinks as the invader picks up local parasites over time.", partial: "Partly supports: some predictions hold (less harm), others do not (infection rate)." }[k] }));
    const links = [];
    const off = { dace: -9, goby: 0, amphipod: 9 };
    D.studies.forEach((s) => {
      const mids = [...new Set(SANKEY_PATHS[s.id].map((p) => p[0]))];
      const meas = [...new Set(SANKEY_PATHS[s.id].map((p) => p[1]))];
      mids.forEach((m) => links.push({ s: s.id, a: s.id, b: m }));
      SANKEY_PATHS[s.id].forEach(([m, me]) => links.push({ s: s.id, a: m, b: me, meas: me }));
      meas.forEach((me) => links.push({ s: s.id, a: me, b: "v_" + s.verdict, meas: me }));
    });
    const g = (tag, attrs) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); return el; };
    const lg = g("g", {}), ng = g("g", {});
    svg.append(lg, ng);
    links.forEach((l) => {
      const A = nodes[l.a], B = nodes[l.b];
      const x1 = A.x + W, y1 = A.y + H / 2 + off[l.s], x2 = B.x, y2 = B.y + H / 2 + off[l.s], m = (x1 + x2) / 2;
      const p = g("path", { d: `M${x1},${y1} C${m},${y1} ${m},${y2} ${x2},${y2}`, class: "link", stroke: COLORS[l.s], "stroke-width": 8, opacity: .5 });
      p.dataset.s = l.s;
      p.setAttribute("tabindex", "0");
      const title = g("title", {}); title.textContent = `${study(l.s).invader_short}: ${nodes[l.a].label} → ${nodes[l.b].label}`; p.append(title);
      if (l.meas !== undefined) {
        p.addEventListener("click", () => {
          const s = study(l.s); const it = s.O.items[SANKEY_REF[l.s][l.meas]];
          openSource(l.s, { ...it, title: `${s.invader_short}: ${MID_NODES[l.meas].label}` });
        });
      }
      lg.append(p);
    });
    Object.entries(nodes).forEach(([k, n]) => {
      const grp = g("g", { class: "node", tabindex: "0" });
      const fill = n.study ? COLORS[n.study] : n.verdict ? { supports: "#2f6b3a", supports_fading: "#a2650f", partial: "#8a3d6e" }[n.verdict] : "#fffdf8";
      grp.append(g("rect", { x: n.x, y: n.y, width: W, height: H, rx: 8, fill, stroke: n.study || n.verdict ? fill : "#c9bfa6" }));
      const t = g("text", { x: n.x + W / 2, y: n.y + H / 2 + 4, "text-anchor": "middle", fill: n.study || n.verdict ? "#fff" : "#2b2418" });
      t.textContent = n.label; grp.append(t);
      const info = () => {
        if (n.study) highlight(n.study);
        const box = $("#sankey-info");
        if (n.study) box.innerHTML = `<strong>Case ${study(n.study).case_no}:</strong> ${esc(n.def)} <a href="#/case/${n.study}">Open case file →</a>`;
        else if (n.verdict) box.innerHTML = `${esc(n.def)}<br><small>${D.studies.filter((s) => s.verdict === n.verdict).map((s) => esc(s.E.plain)).join(" ")}</small>`;
        else box.innerHTML = esc(n.def);
      };
      grp.addEventListener("click", info);
      grp.addEventListener("keydown", (e) => { if (e.key === "Enter") info(); });
      const tip = $("#tip");
      grp.addEventListener("mouseenter", () => {
        if (n.study) highlight(n.study);
        tip.innerHTML = n.study ? `<b>Case ${study(n.study).case_no}</b><br>${esc(n.def)}` : esc(n.def);
        tip.hidden = false;
      });
      grp.addEventListener("mousemove", (e) => {
        tip.style.left = Math.min(window.innerWidth - 300, e.clientX + 14) + "px";
        tip.style.top = e.clientY + 16 + "px";
      });
      grp.addEventListener("mouseleave", () => { if (n.study) highlight(null); tip.hidden = true; });
      ng.append(grp);
    });
    function highlight(id) {
      $$("path.link", svg).forEach((p) => p.setAttribute("opacity", !id ? .5 : p.dataset.s === id ? .95 : .07));
      $$(".sankey-legend button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.hl === id));
    }
    $$(".sankey-legend button").forEach((b) => b.addEventListener("click", () => {
      const on = b.getAttribute("aria-pressed") !== "true";
      highlight(on ? b.dataset.hl : null);
      if (on) { const s = study(b.dataset.hl); $("#sankey-info").innerHTML = `<strong>Case ${s.case_no}:</strong> ${esc(s.differs)}`; }
    }));
  }

  function mobilePath(s) {
    const mids = [...new Set(SANKEY_PATHS[s.id].map((p) => MID_NODES[p[0]].label))];
    const meas = [...new Set(SANKEY_PATHS[s.id].map((p) => MID_NODES[p[1]].label))];
    return `<div class="diff c-${s.id}" style="border-left:4px solid ${COLORS[s.id]}">
      <h4>${s.case_no} ${esc(s.invader_short)}</h4>
      <p><span class="tag meaning">Meaning</span> ${mids.map(esc).join(" + ")}</p>
      <p><span class="tag measurement">Measurement</span> ${meas.map(esc).join(", ")}</p>
      <p><span class="verdict ${s.verdict}">${esc(s.verdict_label)}</span></p></div>`;
  }

  /* ---------- CASE FILE ---------- */
  const STEPS = [
    { key: "brief", label: "The case" },
    { key: "H", label: "The claim" },
    { key: "O", label: "The method" },
    { key: "C", label: "The scene" },
    { key: "E", label: "The verdict" },
    { key: "x", label: "Cross-examination" }
  ];

  function renderCase(id, stepArg) {
    const s = study(id);
    const src = D.sources[s.source];
    const idx = D.studies.indexOf(s);
    $("#main").innerHTML = `
      <div class="folder-nav"><a href="#/">← Back to overview</a></div>
      <div class="folder c-${s.id}" data-tab="CASE FILE ${s.case_no}">
        <div class="sheet">
          <div class="case-head">
            <div>
              <p class="typed">CASE ${s.case_no} · ${esc(s.habitat.toUpperCase())}</p>
              <h1>${esc(s.codename)}</h1>
              <dl class="facts">
                <div><dt>Suspect (invader)</dt><dd>${esc(s.invader)}</dd></div>
                <div><dt>Location</dt><dd>${esc(s.place)}</dd></div>
                <div><dt>Enemies</dt><dd>${esc(s.enemies)}</dd></div>
                <div><dt>Investigators</dt><dd>${esc(src.short)} · <a href="${esc(src.url)}" target="_blank" rel="noopener">paper ↗</a></dd></div>
              </dl>
            </div>
            <div class="stamp ${s.verdict}" tabindex="0" data-tip="${esc(STAMP_TIP[s.verdict])}" aria-label="Status: ${esc(s.stamp)}. ${esc(STAMP_TIP[s.verdict])}">${esc(s.stamp)}</div>
          </div>
          <div class="steps" role="tablist">${STEPS.map((st, i) => `<button role="tab" data-step="${i}" aria-selected="false"><b>${st.key.length === 1 && st.key !== "x" ? st.key : i === 0 ? "•" : "?"}</b>${st.label}</button>`).join("")}</div>
          <div id="step-body"></div>
        </div>
      </div>`;
    const go = (i) => {
      $$(".steps button").forEach((b) => b.setAttribute("aria-selected", +b.dataset.step === i));
      $("#step-body").innerHTML = stepHTML(s, i);
      bindTerms($("#step-body"));
      initExhibit(s);
      $$("[data-go]", $("#step-body")).forEach((b) => b.addEventListener("click", () => go(+b.dataset.go)));
      history.replaceState(null, "", `#/case/${s.id}/${i}`);
    };
    $$(".steps button").forEach((b) => b.addEventListener("click", () => go(+b.dataset.step)));
    const stamp = $(".stamp"), tip = $("#tip");
    const showTip = () => { const r = stamp.getBoundingClientRect(); tip.textContent = stamp.dataset.tip; tip.hidden = false;
      tip.style.left = Math.max(8, Math.min(window.innerWidth - 300, r.left + r.width / 2 - 140)) + "px"; tip.style.top = r.bottom + 10 + "px"; };
    stamp.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") showTip(); });
    stamp.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") tip.hidden = true; });
    stamp.addEventListener("click", (e) => { if (e.pointerType === "mouse") return; tip.hidden ? showTip() : (tip.hidden = true); });
    stamp.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tip.hidden ? showTip() : (tip.hidden = true); } });
    stamp.addEventListener("blur", () => (tip.hidden = true));
    const start = Math.max(0, Math.min(5, parseInt(stepArg, 10) || 0));
    go(start);
    window.scrollTo({ top: 0 });
  }

  function stepNav(i) {
    return `<div class="step-nav">
      ${i > 0 ? `<button class="btn ghost" data-go="${i - 1}">← ${STEPS[i - 1].label}</button>` : "<span></span>"}
      ${i < 5 ? `<button class="btn" data-go="${i + 1}">${STEPS[i + 1].label} →</button>` : `<a class="btn" href="#/">Back to overview</a>`}
    </div>`;
  }

  function stepHTML(s, i) {
    const k = STEPS[i].key;
    const src = D.sources[s.source];
    if (k === "brief") {
      return `<div class="step"><div class="step-grid">
        <div><p class="kicker">Case summary</p><h2>${esc(s.one_liner)}</h2>
          <p class="plain">${termify(s.H.plain)}</p>
          <p>This file walks through the case in four steps, the <strong>H-O-C-E</strong> lenses: what the investigators claimed, how they tested it, the scene, and the verdict. Every note links to the page, table or figure it comes from.</p>
          <p><span class="verdict ${s.verdict}">${esc(s.verdict_label)}</span></p></div>
        <div>${exhibitHTML(s)}</div></div>${stepNav(i)}</div>`;
    }
    if (k === "x") {
      const others = D.studies.filter((o) => o.id !== s.id);
      return `<div class="step"><p class="kicker">Cross-examination</p><h2>How does this case differ from the others?</h2>
        <p class="plain">${termify(s.differs)}</p>
        <div class="crossref">${others.map((o) => `<div class="panel c-${o.id}" style="border-top:4px solid ${COLORS[o.id]}">
          <h3>vs. Case ${o.case_no}: ${esc(o.invader_short)}</h3>
          <p><strong>Their comparison:</strong><br>${o.compared_against.map((x) => `<span class="li">${esc(x)}</span>`).join("")}</p>
          <p><strong>Their measures:</strong><br>${o.measures.map((x) => `<span class="li">${esc(x)}</span>`).join("")}</p>
          <p><strong>Their verdict:</strong> <span class="verdict ${o.verdict}">${esc(o.verdict_label)}</span></p>
          <a href="#/case/${o.id}">Open case ${o.case_no} →</a></div>`).join("")}</div>
        <div class="caveats" style="margin-top:1.4rem"><h3>Meaning or measurement?</h3>
          <ul>${D.differences.filter((d) => d.studies.includes(s.id)).map((d) => `<li><strong>${d.kind === "meaning" ? "Meaning" : "Measurement"} · ${esc(d.title)}:</strong> ${termify(d.text)}</li>`).join("")}</ul></div>
        ${stepNav(i)}</div>`;
    }
    const lens = LENSES.find((l) => l.key === k);
    const b = s[k];
    let notes = "";
    if (k === "H") notes = (b.evidence || []).map((e) => `<li><strong>${esc(e.text)}</strong>${esc(e.loc)} ${srcBtn(s.id, e)}</li>`).join("");
    if (k === "O") notes = b.items.map((it) => `<li><strong>${termify(it.measure)}</strong>${esc(it.detail)} ${srcBtn(s.id, it)}</li>`).join("");
    if (k === "C") notes = b.items.map((it) => `<li><strong>${esc(it.label)}</strong>${esc(it.text)} ${srcBtn(s.id, it)}</li>`).join("");
    if (k === "E") notes = b.items.map((it) => `<li class="${it.direction}"><strong>${it.direction === "supports" ? "Supports" : it.direction === "against" ? "Does not support" : "Mixed / neutral"}</strong>${termify(it.finding)} ${srcBtn(s.id, it)}</li>`).join("");
    const quote = b.quote ? `<blockquote class="quote">“${esc(b.quote)}”<cite>${esc(src.short)}, ${esc(b.quote_loc || (k === "H" ? (b.evidence[0] || {}).page || "" : ""))}</cite></blockquote>` : "";
    return `<div class="step"><div class="step-grid">
      <div><p class="kicker">${k} · ${lens.full}</p><h2>${STEPS[i].label}</h2>
        <p class="plain">${termify(b.plain)}</p>
        ${b.detail ? `<p>${termify(b.detail)}</p>` : ""}
        ${quote}
        ${k === "E" ? `<p><span class="verdict ${s.verdict}">${esc(s.verdict_label)}</span></p>` : ""}
        ${k === "E" && b.caveats ? `<div class="caveats"><h3>Investigator's caveats</h3><ul>${b.caveats.map((c) => `<li>${termify(c)}</li>`).join("")}</ul></div>` : ""}
      </div>
      <div><p class="kicker">Case notes · click § for the source</p><ul class="notes">${notes}</ul>
        ${k === "E" ? exhibitHTML(s) : ""}</div>
    </div>${stepNav(i)}</div>`;
  }

  /* ---------- EXHIBITS ---------- */
  function exhibitHTML(s) {
    const ex = s.exhibit;
    const ref = { loc: ex.loc, page: ex.loc, title: ex.title, anchor: s.id === "amphipod" ? "#fig4" : "" };
    let body = "";
    if (ex.type === "regions") {
      body = `<div class="ex-controls" role="group" aria-label="View">
          <button aria-pressed="true" data-view="regions">Across Europe</button>
          <button aria-pressed="false" data-view="sites">Inside Ireland</button></div>
        <div class="bars" id="ex-bars"></div>`;
    } else if (ex.type === "timeline") {
      body = `<div class="ex-controls" role="group" aria-label="View">
          <button aria-pressed="true" data-view="neigh">vs. neighbours (St. Lawrence)</button>
          <button aria-pressed="false" data-view="time">over time (Lake St. Clair)</button></div>
        <div id="ex-goby"></div>`;
    } else {
      body = `<div class="ex-controls" role="group" aria-label="Question">
          <button aria-pressed="true" data-view="infection">Is the invader less infected?</button>
          <button aria-pressed="false" data-view="harm">Is it less harmed?</button></div>
        <div id="ex-amph"></div>`;
    }
    return `<div class="exhibit c-${s.id}" data-ex="${s.id}"><h3>${esc(ex.title)}</h3>${body}
      <p class="ex-note">${esc(ex.note)} ${srcBtn(s.id, ref)}</p></div>`;
  }

  function initExhibit(s) {
    const box = $(`.exhibit[data-ex="${s.id}"]`);
    if (!box) return;
    const ex = s.exhibit;
    const buttons = $$(".ex-controls button", box);
    const set = (view) => {
      buttons.forEach((b) => b.setAttribute("aria-pressed", b.dataset.view === view));
      if (ex.type === "regions") drawRegions(box, ex, view);
      if (ex.type === "timeline") drawGoby(box, ex, view);
      if (ex.type === "toggle") drawAmph(box, ex, view);
      bindTerms(box);
    };
    buttons.forEach((b) => b.addEventListener("click", () => set(b.dataset.view)));
    set(buttons[0].dataset.view);
  }

  function bars(rows, max) {
    const html = rows.map((r) => `<div class="bar-row"><span>${esc(r.name)}<small>${esc(r.sub || "")}</small></span>
      <div class="track"><div class="fill ${r.muted ? "muted" : ""}" data-w="${(r.value / max) * 100}"></div></div><span class="val">${r.value}</span></div>`).join("");
    return html;
  }
  function animateBars(root) {
    requestAnimationFrame(() => requestAnimationFrame(() => $$(".fill", root).forEach((f) => (f.style.width = f.dataset.w + "%"))));
  }

  function drawRegions(box, ex, view) {
    const el = $("#ex-bars", box);
    if (view === "regions") {
      el.innerHTML = bars(ex.regions.map((r) => ({ name: r.name, sub: r.status, value: r.value, muted: r.status !== "invaded range" })), 84)
        + `<p class="ex-note">Helminth species recorded in dace (systematic review). The further from home, the fewer parasite kinds.</p>`;
    } else {
      el.innerHTML = bars(ex.sites.map((r) => ({ name: r.name.split(" (")[0], sub: r.name.match(/\((.*)\)/)?.[1], value: r.value })), 4)
        + `<p class="ex-note">Helminth taxa found in the field survey. The newest populations (front) carry the fewest: one species in 2015, none in 2017.</p>`;
    }
    animateBars(el);
  }

  function drawGoby(box, ex, view) {
    const el = $("#ex-goby", box);
    if (view === "neigh") {
      el.innerHTML = `<div class="bars">${bars(ex.neighbours.map((n) => ({ name: n.name.split(" (")[0], sub: `${n.invader ? "invader" : "native"} · infected: ${n.prevalence}`, value: n.taxa, muted: !n.invader })), 25)}</div>
        <p class="ex-note">Total helminth taxa per fish species, three river sites combined (Table 2).</p>`;
      animateBars(el);
    } else {
      const [a, b] = ex.years;
      el.innerHTML = `<div class="slider"><span>${a.year}</span><input type="range" min="0" max="1" step="1" value="0" aria-label="Year"><span>${b.year}</span></div>
        <div class="fishbowl" aria-live="polite"></div>`;
      const input = $("input", el), bowl = $(".fishbowl", el);
      const paint = () => {
        const y = +input.value ? b : a;
        const worms = Math.round(y.per_fish * 4);
        bowl.innerHTML = `<figure><div class="worms">${'<span class="worm"></span>'.repeat(y.taxa)}</div><figcaption><strong>${y.taxa} parasite kinds</strong><br>${y.year} · ${esc(y.label)} · n = ${y.n}</figcaption></figure>
          <figure><div class="worms">${'<span class="worm" style="background:#a2650f"></span>'.repeat(worms)}</div><figcaption><strong>${y.per_fish.toFixed(2)} kinds per fish</strong><br>(each dot = 0.25)</figcaption></figure>`;
      };
      input.addEventListener("input", paint);
      paint();
    }
  }

  function drawAmph(box, ex, view) {
    const el = $("#ex-amph", box);
    const cls = (m) => view === "infection"
      ? (m.infection === "more" ? "win" : m.infection === "similar" ? "tie" : "lose")
      : (m.mortality ? "win" : "tie");
    const lab = (m) => view === "infection"
      ? (m.infection === "more" ? "natives more infected" : m.infection === "similar" ? "about equal" : "invader more infected")
      : (m.mortality ? "natives die from it" : "no deaths either");
    const winCount = ex.lineup.filter((m) => cls(m) === "win").length;
    el.innerHTML = `<p style="font-size:.88rem;margin:.2rem 0 .6rem">Each tile is a hidden native lineage compared with the invader <strong>G. roeseli</strong>. Green = the invader does better.</p>
      <div class="lineup">${ex.lineup.map((m) => `<div class="motu ${cls(m)}"><b>${m.name}</b>${lab(m)}</div>`).join("")}
        <div class="motu inv"><b>G. roeseli</b>${view === "infection" ? "invader" : "no parasite deaths"}</div></div>
      <p style="font-size:.9rem;margin:.8rem 0 0"><strong>Invader ahead in ${winCount} of 7 comparisons.</strong> ${view === "infection" ? "On infection rate, it is in the middle of the pack: weak support." : "On harm, it does better than most natives, but two lineages match it: partial support."}</p>
      ${view === "harm" ? `<div class="curve-box">${curve(true)}${curve(false)}</div>` : ""}`;
  }
  function curve(bell) {
    const d = bell ? "M10,80 C40,75 55,18 80,18 C105,18 120,70 150,78" : "M10,80 C50,70 100,40 150,14";
    return `<figure><svg viewBox="0 0 160 95" width="100%" aria-hidden="true"><line x1="10" y1="85" x2="155" y2="85" stroke="#b9ae95"/><line x1="10" y1="85" x2="10" y2="8" stroke="#b9ae95"/>
      <path d="${d}" fill="none" stroke="${bell ? "#b8442f" : "#6a5fc1"}" stroke-width="3"/></svg>
      <figcaption>${bell ? "Bell curve: heavily infected adults disappear → parasites kill" : "Rising curve: load keeps growing with size → no detectable deaths"}<br><small>schematic · x = body size, y = parasites</small></figcaption></figure>`;
  }

  /* ---------- BRIEFING ---------- */
  function renderBriefing() {
    const H = D.hypothesis;
    $("#main").innerHTML = `<article class="story">
      <p class="kicker">Briefing · 2 minutes</p>
      <h1>Why do some invaders take over?</h1>
      <p>People move plants and animals around the world, on ships, as bait, in aquariums. Most of these newcomers die out or stay rare. A few spread fast and push native species aside. Invasion biology asks why. The <em>enemy release hypothesis</em> is one of the best-known answers.</p>
      <section>
        <svg class="journey" viewBox="0 0 700 220" role="img" aria-label="A fish travels from its home range to a new range, leaving its parasites behind">
          <rect x="0" y="0" width="230" height="220" fill="#d7e6df"/><rect x="470" y="0" width="230" height="220" fill="#e6eef6"/>
          <text x="20" y="30" font-family="Special Elite" font-size="16" fill="#2b2418">HOME RANGE</text>
          <text x="490" y="30" font-family="Special Elite" font-size="16" fill="#2b2418">NEW RANGE</text>
          <path d="M230 140 Q350 60 470 140" stroke="#c9a55c" stroke-width="2" stroke-dasharray="6 6" fill="none"/>
          <g transform="translate(90,120)"><ellipse rx="34" ry="16" fill="#1d7a6a"/><path d="M30 0 L50 -14 L50 14 Z" fill="#1d7a6a"/><circle cx="-20" cy="-4" r="3" fill="#fff"/>
            ${[[-10, -24], [6, -26], [-30, 20], [14, 22], [-4, 26], [30, -22]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#b8442f"/>`).join("")}</g>
          <g transform="translate(580,120)"><ellipse rx="34" ry="16" fill="#1d7a6a"/><path d="M30 0 L50 -14 L50 14 Z" fill="#1d7a6a"/><circle cx="-20" cy="-4" r="3" fill="#fff"/>
            <circle cx="8" cy="-25" r="5" fill="#b8442f"/></g>
          ${[[260, 160], [300, 170], [330, 180], [380, 175], [420, 165]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#b8442f" opacity=".45"/>`).join("")}
          <text x="350" y="210" text-anchor="middle" font-family="Inter" font-size="13" fill="#5c5240">parasites left behind on the way</text>
        </svg>
      </section>
      <section>
        <h2>The idea in one sentence</h2>
        <blockquote class="quote">“${esc(H.network_definition)}”<cite>${esc(H.network_definition_source)}</cite></blockquote>
        <p>${esc(H.plain)} A more recent, more careful wording says that <em>reduced</em> enemy pressure <em>contributes to</em> success, since enemies are rarely gone completely (<a href="${esc(H.refined_definition_url)}" target="_blank" rel="noopener">Heger et al. 2024</a>).</p>
      </section>
      <section>
        <h2>One name, several questions</h2>
        <p>"Fewer enemies" sounds simple, but you have to say <em>fewer than what</em>, and <em>does it matter</em>. Researchers have split the broad hypothesis into narrower versions. The three case files touch four of them:</p>
        <div class="subtree">${H.sub_hypotheses.map((sh) => `<div><strong>${esc(sh.label)}</strong>${esc(sh.comparison)}<br><span class="pill">${esc(sh.approach)}</span>
          <div class="dots">${D.studies.filter((s) => s.sub_hypotheses.includes(sh.id)).map((s) => `<a href="#/case/${s.id}" class="dot" style="background:${COLORS[s.id]}" title="Case ${s.case_no}"></a>`).join("")}</div></div>`).join("")}</div>
        <p style="font-size:.85rem;color:var(--ink-3);margin-top:.6rem">${esc(H.sub_hypotheses_note)}</p>
      </section>
      <section>
        <h2>How each case file is read: H-O-C-E</h2>
        <div class="hoce">
          <div><b>H</b><strong>The claim</strong><br>What does the study claim, exactly?</div>
          <div><b>O</b><strong>The method</strong><br>How is it tested? Which variables and measures?</div>
          <div><b>C</b><strong>The scene</strong><br>Which ecological conditions matter?</div>
          <div><b>E</b><strong>The verdict</strong><br>Does the evidence support it, contradict it, or neither?</div>
        </div>
      </section>
      <section>
        <h2>The three cases</h2>
        <div class="cards">${D.studies.map(cardHTML).join("")}</div>
      </section>
      <p style="text-align:center"><a class="btn" href="#/">Go to the overview →</a></p>
    </article>`;
  }

  /* ---------- METHOD ---------- */
  function renderMethod() {
    $("#main").innerHTML = `<article class="method">
      <p class="kicker">Method & sources</p>
      <h1>How this was built</h1>
      <h2>1. Hypothesis</h2>
      <p>The enemy release hypothesis was chosen from the <a href="${esc(D.hypothesis.network_url)}" target="_blank" rel="noopener">Hi Knowledge invasion biology hypothesis network</a> (published as Enders et al. 2020) because its freshwater literature is large and its studies differ in both <em>measurement</em> and <em>meaning</em>. Its narrower versions follow the hierarchy-of-hypotheses approach (Heger & Jeschke 2014).</p>
      <h2>Hi Knowledge expert annotations</h2>
      <p>The network's <a href="${esc(D.hi_knowledge.url)}" target="_blank" rel="noopener">expert-annotated sheet for enemy release</a> (${D.hi_knowledge.rows_total} annotation rows, literature search up to ${esc(D.hi_knowledge.last_search)}) codes each study by sub-hypothesis: what is compared (HA = native vs invaded range, AN = aliens vs natives) and what is measured (I = infestation, D = damage, P = performance). We used these codes as the axes of the meaning map and coded our three cases the same way. Case 002 (Gendron et al. 2012) is in the sheet as ANI, Supported, which matches our own reading. Cases 001 and 003 were published after the sheet's last search. Two things the scheme has no code for appear in our cases: release changing over time (002) and invasion age within the invaded range (001). See the <a href="#/lab">Data lab</a>, section 4.</p>
      <h2>2. Study selection</h2>
      <p>Three freshwater studies were chosen to differ on each H-O-C-E dimension: comparison baseline (home range, native neighbours, harm), measures (richness, abundance, prevalence, mortality, resistance), context (Irish rivers, St. Lawrence-Great Lakes, Burgundy rivers; fish vs crustacean hosts) and verdict (supports, supports-but-fading, partly supports).</p>
      <h2>3. Extraction</h2>
      <p>Each paper was read in full. For every H, O, C and E statement we recorded a plain-language summary and its location (section, page, table or figure). Short verbatim passages are kept under 15 words. The verdict reflects each paper's own results, including findings that cut against the hypothesis. All extracted material is in <a href="data/studies.json">data/studies.json</a>, which the app reads directly.</p>
      <table><thead><tr><th>Case</th><th>Comparison (meaning)</th><th>Measures</th><th>Verdict</th></tr></thead><tbody>
        ${D.studies.map((s) => `<tr><td>${s.case_no} ${esc(s.invader_short)}</td><td>${s.compared_against.map((x) => `<span class="li">${esc(x)}</span>`).join("")}</td><td>${s.measures.map((x) => `<span class="li">${esc(x)}</span>`).join("")}</td><td>${esc(s.verdict_label)}</td></tr>`).join("")}
      </tbody></table>
      <h2>4. Separating measurement from meaning</h2>
      <p>A difference counts as <em>measurement</em> when studies test the same claim with different variables or methods. It counts as <em>meaning</em> when the claim itself changes: a different comparison baseline, a claim about harm rather than enemy numbers, or an added claim about duration.</p>
      <h2>Publications</h2>
      <ol class="refs">${Object.values(D.sources).map((s) => `<li>${esc(s.citation)} <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.doi)}</a> <span class="pill">${esc(s.access.split(" (")[0])}</span></li>`).join("")}
        <li>Hi Knowledge: expert-annotated sheet for the enemy release hypothesis (Hi-K_Enemy_release.xlsx). <a href="${esc(D.hi_knowledge.url)}" target="_blank" rel="noopener">v2020.hi-knowledge.org</a></li>
        <li>Hi Knowledge: Invasion Biology hypothesis network. <a href="${esc(D.hypothesis.network_url)}" target="_blank" rel="noopener">v2020.hi-knowledge.org/invasion-biology</a></li>
        <li>Enders, M. et al. (2020). A conceptual map of invasion biology: integrating hypotheses into a consensus network. Global Ecology and Biogeography 29, 978-991. <a href="https://doi.org/10.1111/geb.13082" target="_blank" rel="noopener">10.1111/geb.13082</a></li>
        <li>Heger, T. & Jeschke, J.M. (2014). The enemy release hypothesis as a hierarchy of hypotheses. Oikos 123, 741-750.</li>
        <li>Heger, T. et al. (2024). Hypothesis Description: Enemy Release Hypothesis. Research Ideas and Outcomes 10, e107393. <a href="https://doi.org/10.3897/rio.10.e107393" target="_blank" rel="noopener">10.3897/rio.10.e107393</a></li></ol>
      <p>See the repository <a href="https://github.com/atqaamir/enemy-release-casefiles#readme" target="_blank" rel="noopener">README</a> for the full methodology and the disclosure of AI-assisted tools.</p>
    </article>`;
  }

  /* ---------- DATA LAB ---------- */
  const SVGW = 520;
  function axisY(h, top, bottom, max, ticks, fmt, left) {
    let s = "";
    for (let i = 0; i <= ticks; i++) {
      const v = (max / ticks) * i, y = bottom - ((bottom - top) * v) / max;
      s += `<line class="grid" x1="${left}" x2="${SVGW - 10}" y1="${y}" y2="${y}"/><text x="${left - 6}" y="${y + 4}" text-anchor="end">${fmt(v)}</text>`;
    }
    return s + `<line class="axis" x1="${left}" x2="${left}" y1="${top}" y2="${bottom}"/>`;
  }
  function groupedBars(cats, series, max, opts = {}) {
    const H = 250, top = 14, bottom = 205, left = 44, inner = SVGW - left - 14;
    const gw = inner / cats.length, bw = Math.min(34, (gw - 20) / series.length);
    let s = axisY(H, top, bottom, max, 4, opts.fmt || ((v) => v), left);
    cats.forEach((c, ci) => {
      const gx = left + ci * gw + (gw - bw * series.length) / 2;
      series.forEach((se, si) => {
        const v = se.v[ci], x = gx + si * bw, y = bottom - ((bottom - top) * v) / max;
        s += `<rect x="${x + 2}" y="${y}" width="${bw - 4}" height="${bottom - y}" rx="3" fill="${se.color}"><title>${esc(se.name)} · ${esc(c)}: ${v}</title></rect>`;
        s += `<text x="${x + bw / 2}" y="${y - 4}" text-anchor="middle" style="font-size:10px">${v}</text>`;
      });
      s += `<text x="${left + ci * gw + gw / 2}" y="${bottom + 16}" text-anchor="middle">${esc(c)}</text>`;
    });
    if (opts.ylab) s += `<text x="12" y="${top + 4}" style="font-size:10px">${esc(opts.ylab)}</text>`;
    return `<svg viewBox="0 0 ${SVGW} ${H}" role="img">${s}</svg>`;
  }
  function legend(series) {
    return `<div class="legend-inline">${series.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join("")}</div>`;
  }
  function dotCI(rows, max) {
    const H = 230, top = 14, bottom = 180, left = 44, inner = SVGW - left - 14, gw = inner / rows.length;
    let s = axisY(H, top, bottom, max, 4, (v) => v + "%", left);
    rows.forEach((r, i) => {
      const x = left + i * gw + gw / 2, Y = (v) => bottom - ((bottom - top) * v) / max;
      const col = r.g.startsWith("Core") ? COLORS.dace : "#8fc7bb";
      s += `<line x1="${x}" x2="${x}" y1="${Y(r.hi)}" y2="${Y(r.lo)}" stroke="${col}" stroke-width="2"/>`;
      s += `<line x1="${x - 8}" x2="${x + 8}" y1="${Y(r.hi)}" y2="${Y(r.hi)}" stroke="${col}" stroke-width="2"/><line x1="${x - 8}" x2="${x + 8}" y1="${Y(r.lo)}" y2="${Y(r.lo)}" stroke="${col}" stroke-width="2"/>`;
      s += `<circle cx="${x}" cy="${Y(r.v)}" r="6" fill="${col}"><title>${esc(r.g)}: ${r.v}% (95% CI ${r.lo}-${r.hi})</title></circle>`;
      s += `<text x="${x + 12}" y="${Y(r.v) + 4}">${r.v}%</text>`;
      s += `<text x="${x}" y="${bottom + 16}" text-anchor="middle">${esc(r.g)}</text><text x="${x}" y="${bottom + 30}" text-anchor="middle" style="font-size:10px;fill:#8a7f69">n = ${r.n} fish</text>`;
    });
    return `<svg viewBox="0 0 ${SVGW} ${H}" role="img">${s}</svg>`;
  }
  function barsSD(rows, max) {
    const H = 230, top = 14, bottom = 180, left = 44, inner = SVGW - left - 14, gw = inner / rows.length, bw = 46;
    let s = axisY(H, top, bottom, max, 4, (v) => v.toFixed(1), left);
    const Y = (v) => bottom - ((bottom - top) * Math.min(v, max)) / max;
    rows.forEach((r, i) => {
      const x = left + i * gw + gw / 2, col = r.g.startsWith("Core") ? COLORS.dace : "#8fc7bb";
      s += `<rect x="${x - bw / 2}" y="${Y(r.v)}" width="${bw}" height="${bottom - Y(r.v)}" rx="3" fill="${col}"><title>${esc(r.g)}: ${r.v} ± ${r.sd}</title></rect>`;
      if (r.sd) s += `<line x1="${x}" x2="${x}" y1="${Y(r.v + r.sd)}" y2="${Y(Math.max(0, r.v - r.sd))}" stroke="#2b2418"/><line x1="${x - 6}" x2="${x + 6}" y1="${Y(r.v + r.sd)}" y2="${Y(r.v + r.sd)}" stroke="#2b2418"/>`;
      s += `<text x="${x + bw / 2 + 4}" y="${Y(r.v) + 12}" style="font-size:10px">${r.v}</text>`;
      s += `<text x="${x}" y="${bottom + 16}" text-anchor="middle">${esc(r.g)}</text><text x="${x}" y="${bottom + 30}" text-anchor="middle" style="font-size:10px;fill:#8a7f69">n = ${r.n}</text>`;
    });
    return `<svg viewBox="0 0 ${SVGW} ${H}" role="img">${s}</svg>`;
  }
  function dumbbell(rows) {
    const W = 1040, rowH = 22, top = 30, left = 190, right = W - 40, H = top + rows.length * rowH + 20;
    const X = (v) => left + ((right - left) * v) / 100;
    let s = "";
    [0, 25, 50, 75, 100].forEach((v) => (s += `<line class="grid" x1="${X(v)}" x2="${X(v)}" y1="${top - 10}" y2="${H - 14}"/><text x="${X(v)}" y="${top - 14}" text-anchor="middle">${v}%</text>`));
    rows.forEach(([name, a, b], i) => {
      const y = top + i * rowH + 6;
      s += `<text x="${left - 10}" y="${y + 4}" text-anchor="end" style="font-style:italic">${esc(name)}</text>`;
      const xa = X(a ?? 0), xb = X(b ?? 0);
      s += `<line x1="${xa}" x2="${xb}" y1="${y}" y2="${y}" stroke="#d8cdb3" stroke-width="3"/>`;
      s += `<circle cx="${xa}" cy="${y}" r="6" fill="${a == null ? "#fff" : "#b9ae95"}" stroke="#b9ae95" stroke-width="1.5"><title>1994: ${a ?? "not found"}</title></circle>`;
      s += `<circle cx="${xb}" cy="${y}" r="6" fill="${b == null ? "#fff" : COLORS.goby}" stroke="${COLORS.goby}" stroke-width="1.5"><title>2009: ${b ?? "not found"}</title></circle>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" role="img">${s}</svg>`;
  }
  function hbars(rows) {
    const W = 520, rowH = 26, top = 24, left = 90, right = W - 70, H = top + rows.length * rowH + 10;
    const X = (v) => left + (right - left) * v;
    let s = "";
    [0, .25, .5, .75, 1].forEach((v) => (s += `<line class="grid" x1="${X(v)}" x2="${X(v)}" y1="${top - 8}" y2="${H - 8}"/><text x="${X(v)}" y="${top - 12}" text-anchor="middle">${v}</text>`));
    rows.forEach((r, i) => {
      const y = top + i * rowH;
      s += `<text x="${left - 8}" y="${y + 14}" text-anchor="end" style="${r.invader ? "font-weight:600" : ""}">${esc(r.g)}</text>`;
      s += `<rect x="${left}" y="${y + 3}" width="${Math.max(1, X(r.v) - left)}" height="16" rx="3" fill="${r.invader ? COLORS.amphipod : "#b9ae95"}"><title>${esc(r.g)}: ${r.v} (P = ${r.p})</title></rect>`;
      s += `<text x="${X(r.v) + 6}" y="${y + 15}">${r.v.toFixed(2)}${r.p.startsWith("<") ? " *" : ""}</text>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" role="img">${s}</svg>`;
  }
  function csvLink(name, rows) {
    const csv = rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    return `<a class="dl" download="${name}.csv" href="data:text/csv;charset=utf-8,${encodeURIComponent(csv)}">CSV ↓</a>`;
  }
  function chartBox(title, sub, svg, studyId, ref, csv, wide) {
    return `<div class="chart${wide ? " wide" : ""}"><h3>${title}</h3><p class="sub">${sub}</p><div class="chart-scroll">${svg}</div>
      <div class="foot"><span>Source: ${esc(D.sources[study(studyId).source].short)} ${srcBtn(studyId, ref)}</span>${csv || ""}</div></div>`;
  }

  function hikSection() {
    const K = D.hypothesis && D.hi_knowledge;
    if (!K) return "";
    const H = D.hi_knowledge;
    const max = Math.max(...H.by_code.map((r) => r.Supported + r.Questioned + r.Undecided));
    const col = { Supported: "#2f6b3a", Undecided: "#cbb37a", Questioned: "#b8442f" };
    const stack = H.by_code.map((r) => {
      const tot = r.Supported + r.Questioned + r.Undecided;
      const seg = ["Supported", "Undecided", "Questioned"].map((k) => `<span style="width:${(r[k] / max) * 100}%;background:${col[k]}" title="${k}: ${r[k]}">${r[k] >= 5 ? r[k] : ""}</span>`).join("");
      return `<div class="stack-row"><span class="stack-label"><span class="code">${r.code}</span> ${esc(r.label)}</span><div class="sbar">${seg}</div><span class="stack-n">${tot}</span></div>`;
    }).join("");
    return `<section class="section"><h2>4 · Hi Knowledge expert annotations</h2>
      <p style="color:var(--ink-2);max-width:780px">The <a href="${esc(H.url)}" target="_blank" rel="noopener">expert-annotated sheet</a> for enemy release from the Hi Knowledge network: ${H.rows_total} annotation rows from a Web of Science search (last search ${esc(H.last_search)}). Each row codes one study by sub-hypothesis, verdict, taxon, continent and habitat. The codes match the axes of the meaning map: <span class="code">HA</span>/<span class="code">AN</span> = what is compared, <span class="code">I</span>/<span class="code">D</span>/<span class="code">P</span> = what is measured.</p>
      <div class="lab-grid">
        <div class="chart"><h3>Code legend</h3><p class="sub">Sub-hypothesis code = comparison + indicator, e.g. ANI = aliens vs natives, measured by infestation.</p>
          <table class="tbl"><tbody>${H.legend.map((l) => `<tr><td><span class="code">${esc(l.code)}</span></td><td>${esc(l.meaning)}</td></tr>`).join("")}</tbody></table></div>
        <div class="chart"><h3>Our three cases, coded</h3><p class="sub">Only Gendron et al. 2012 is in the sheet; the other two were published after its last search (${esc(H.last_search)}).</p>
          <table class="tbl"><thead><tr><th>Case</th><th>Code</th><th>In sheet?</th><th>Verdict</th></tr></thead><tbody>
          ${H.our_cases.map((c) => { const st = study(c.study); return `<tr><td><span class="dot" style="background:${COLORS[st.id]}"></span> ${st.case_no} ${esc(st.invader_short)}</td><td><span class="code">${esc(c.code)}</span></td><td>${c.in_sheet ? `Yes: ${esc(c.sheet_verdict)}` : "No (newer)"}</td><td>${esc(c.our_verdict)}<br><small style="color:var(--ink-3)">${esc(c.note)}</small></td></tr>`; }).join("")}
          </tbody></table></div>
        <div class="chart wide"><h3>Verdicts in the sheet for the four meaning-map codes</h3>
          <p class="sub">Annotation rows per code, all habitats (suffixes g/s merged). <span class="legend-inline" style="display:inline-flex"><span><i style="background:${col.Supported}"></i>Supported</span><span><i style="background:${col.Undecided}"></i>Undecided</span><span><i style="background:${col.Questioned}"></i>Questioned</span></span></p>
          <div class="stacks">${stack}</div>
          <div class="foot"><span>${esc(H.by_code_note)} Source: <a href="${esc(H.url)}" target="_blank" rel="noopener">${esc(H.file)}</a></span>${csvLink("hi_knowledge_by_code", [["code", "label", "supported", "questioned", "undecided"], ...H.by_code.map((r) => [r.code, r.label, r.Supported, r.Questioned, r.Undecided])])}</div></div>
        <div class="chart wide"><h3>The 19 freshwater rows in the sheet</h3>
          <p class="sub">Freshwater studies are only ${H.rows_freshwater} of ${H.rows_total} annotation rows. Our case 002 is highlighted.</p>
          <div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Study</th><th>Code</th><th>Verdict</th><th>Species</th></tr></thead><tbody>
          ${H.freshwater.map((r) => `<tr${/Gendron/.test(r.authors) ? ' class="hl"' : ""}><td data-label="Study">${esc(r.authors.split(",")[0].split(" ")[0])} et al. ${r.year}<br><small style="color:var(--ink-3)">${esc(r.title)}</small></td><td data-label="Code"><span class="code">${esc(r.code)}</span></td><td data-label="Verdict">${esc(r.verdict)}</td><td data-label="Species"><em>${esc(r.species)}</em></td></tr>`).join("")}
          </tbody></table></div>
          <div class="foot"><span>Source: <a href="${esc(H.url)}" target="_blank" rel="noopener">${esc(H.file)}</a>, sheet "Relevant papers".</span><a class="dl" href="data/hi-knowledge-freshwater.csv" download>CSV ↓</a></div></div>
      </div></section>`;
  }

  function renderLab() {
    const L = D.datalab;
    const gser = (block) => block.series.map((s) => ({ ...s, color: s.invader ? COLORS.goby : s.name === "Logperch" ? "#b9ae95" : "#d8cdb3" }));
    $("#main").innerHTML = `
      <section class="lab-intro">
        <div><p class="kicker">Data lab · for researchers</p><h1>The numbers behind the case files</h1>
          <p class="lede">Study designs, the variables each study measured, and key results re-plotted from the papers' own tables. Every chart links to its source table and can be downloaded as CSV.</p></div>
        <div class="panel" style="font-size:.88rem"><strong>Reading note.</strong> Values are transcribed from the publications, not re-analysed from raw data. Scales differ between studies, so compare <em>patterns</em> across case files, not absolute numbers.</div>
      </section>
      <div class="case-key" aria-label="Case key">
        ${D.studies.map((s) => `<a class="key-item c-${s.id}" href="#/case/${s.id}"><span class="case-no">CASE ${s.case_no}</span><strong>${esc(s.invader)}</strong><span>${esc(s.place)} · ${esc(D.sources[s.source].short)}</span></a>`).join("")}
      </div>

      <section class="section"><h2>1 · Study designs</h2>
        <div class="panel tbl-wrap"><table class="tbl stack"><thead><tr><th>Case</th><th>Design</th><th>Hosts examined</th><th>Sites</th><th>Period</th><th>Statistics</th><th>Comparison data</th></tr></thead><tbody>
          ${L.design.map((d) => { const s = study(d.study); return `<tr><td data-label="Case"><span class="dot" style="background:${COLORS[s.id]}"></span> ${s.case_no} ${esc(s.invader_short)}<br>${srcBtn(s.id, d.ref)}</td><td data-label="Design">${esc(d.design)}</td><td data-label="Hosts examined">${esc(d.hosts)}</td><td data-label="Sites">${esc(d.sites)}</td><td data-label="Period">${esc(d.period)}</td><td data-label="Statistics">${esc(d.stats)}</td><td data-label="Comparison data">${esc(d.review)}</td></tr>`; }).join("")}
        </tbody></table></div></section>

      <section class="section"><h2>2 · Operationalization matrix</h2>
        <p style="color:var(--ink-2);max-width:760px">Which variables each study used to test enemy release. Rows shaded by role: <strong>central</strong> to the study's conclusion, or <strong>secondary</strong> (reported, but not the main test). Comparison-baseline rows are where the <em>meaning</em> of the hypothesis differs.</p>
        <div class="panel tbl-wrap"><table class="tbl heat"><thead><tr><th>Variable</th>${D.studies.map((s) => `<th style="text-align:center"><span class="dot" style="background:${COLORS[s.id]}"></span> ${s.case_no} ${esc(s.invader_short)}</th>`).join("")}</tr></thead><tbody>
          ${L.variables.map((v) => `<tr><td>${termify(v.var)}</td>${D.studies.map((s) => `<td class="cell h${v[s.id]}">${["–", "secondary", "central"][v[s.id]]}</td>`).join("")}</tr>`).join("")}
        </tbody></table></div></section>

      <section class="section"><h2>3 · Key results, re-plotted</h2>
        <div class="lab-grid">
          ${chartBox(`<span class="dot" style="background:${COLORS.dace}"></span> 001 · ${esc(L.dace_prev.title)}`, "Invasion front (recent) vs core (since 1889). Whiskers: 95% confidence intervals as reported.", dotCI(L.dace_prev.rows, 70), "dace", L.dace_prev.ref, csvLink("dace_prevalence", [["group", "n_fish", "prevalence_pct", "ci_low", "ci_high"], ...L.dace_prev.rows.map((r) => [r.g, r.n, r.v, r.lo, r.hi])]))}
          ${chartBox(`<span class="dot" style="background:${COLORS.dace}"></span> 001 · ${esc(L.dace_rich.title)}`, "Mean taxonomic richness per fish. Error bars: ± 1 SD (truncated at 0).", barsSD(L.dace_rich.rows, 1.2), "dace", L.dace_rich.ref, csvLink("dace_richness", [["group", "n_fish", "mean", "sd"], ...L.dace_rich.rows.map((r) => [r.g, r.n, r.v, r.sd])]))}
          ${chartBox(`<span class="dot" style="background:${COLORS.goby}"></span> 002 · ${esc(L.goby_prev.title)}`, "Recently invaded St. Lawrence River sites; ~30 fish per species and site." + legend(gser(L.goby_prev)), groupedBars(L.goby_prev.sites, gser(L.goby_prev), 100, { fmt: (v) => v + "%" }), "goby", L.goby_prev.ref, csvLink("goby_prevalence", [["species", ...L.goby_prev.sites], ...L.goby_prev.series.map((s) => [s.name, ...s.v])]))}
          ${chartBox(`<span class="dot" style="background:${COLORS.goby}"></span> 002 · ${esc(L.goby_k.title)}`, "K = weight/length³ × 10⁵. Gobies are heavier for their length; the paper found no link between K and parasite load in gobies." + legend(gser(L.goby_k)), groupedBars(L.goby_k.sites, gser(L.goby_k), 3, { fmt: (v) => v.toFixed(1) }), "goby", L.goby_k.ref, csvLink("goby_condition", [["species", ...L.goby_k.sites], ...L.goby_k.series.map((s) => [s.name, ...s.v])]))}
          ${chartBox(`<span class="dot" style="background:${COLORS.goby}"></span> 002 · ${esc(L.goby_taxa.title)}`, `<span class="legend-inline" style="display:inline-flex"><span><i style="background:#b9ae95;border-radius:50%"></i>1994 (n = 62)</span><span><i style="background:${COLORS.goby};border-radius:50%"></i>2009 (n = 42)</span><span><i style="border:1.5px solid #b9ae95;border-radius:50%"></i>open = not found that year</span></span> Component richness rose from 6 to 15 taxa; 1994 data from Muzzall et al. (1995).`, dumbbell(L.goby_taxa.rows), "goby", L.goby_taxa.ref, csvLink("goby_lake_st_clair_taxa", [["taxon", "prev_1994_pct", "prev_2009_pct"], ...L.goby_taxa.rows]), true)}
          ${chartBox(`<span class="dot" style="background:${COLORS.amphipod}"></span> 003 · ${esc(L.amph_zero.title)}`, esc(L.amph_zero.note) + " * P < 0.05.", hbars(L.amph_zero.rows), "amphipod", L.amph_zero.ref, csvLink("amphipod_false_zero", [["lineage", "p_false_zero", "p_value"], ...L.amph_zero.rows.map((r) => [r.g, r.v, r.p])]))}
          <div class="chart"><h3><span class="dot" style="background:${COLORS.amphipod}"></span> 003 · Pairwise outcome vs. G. roeseli</h3><p class="sub">Qualitative results from Fig. 2 (prevalence, all parasites) and Fig. 4 / Table 1 (size-abundance curve shape).</p>
            <table class="tbl"><thead><tr><th>Native lineage</th><th>Infection vs invader</th><th>Parasite-induced mortality</th></tr></thead><tbody>
            ${study("amphipod").exhibit.lineup.map((m) => `<tr><td>${m.name}</td><td>${m.infection === "more" ? "more infected" : m.infection === "similar" ? "similar" : "less infected"}</td><td>${m.mortality ? "yes (bell-shaped)" : "not detected"}</td></tr>`).join("")}
            <tr><td><strong>G. roeseli</strong></td><td>reference</td><td>not detected (rising)</td></tr></tbody></table>
            <div class="foot"><span>Source: ${esc(D.sources.galipaud2017.short)} ${srcBtn("amphipod", { loc: "3. Results; Fig. 2; Fig. 4; Table 1", page: "Fig. 2, Fig. 4, Table 1", anchor: "#fig4" })}</span></div></div>
        </div></section>

      ${hikSection()}
      <section class="section panel"><h2>5 · Data and reproducibility</h2>
        <p>All extracted values, source locations and H-O-C-E statements are in one file. The charts on this page are drawn from its <code>datalab</code> and <code>hi_knowledge</code> blocks. The 19 freshwater rows of the Hi Knowledge sheet are also saved as CSV.</p>
        <p><a class="btn" href="data/studies.json" download>Download studies.json</a> <a class="btn ghost" href="data/hi-knowledge-freshwater.csv" download>Hi Knowledge freshwater rows (CSV)</a> <a class="btn ghost" href="#/method">Extraction method</a></p></section>`;
  }

  /* ---------- boot ---------- */
  fetch("data/studies.json")
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((json) => { D = json; window.addEventListener("hashchange", route); route(); })
    .catch((err) => { $("#main").innerHTML = `<p>Could not load the case data (${esc(err.message)}). If you opened the file directly, serve the folder over HTTP, e.g. <code>python3 -m http.server</code>.</p>`; });
})();
