(() => {
  const D = window.SPEECH_DATA;
  const YT = (sec) => `${D.videoUrl}&t=${sec}s`;
  const STORAGE_KEY = "lzy2027_checklist_v1";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const esc = (str) =>
    String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const highlight = (text, q) => {
    const safe = esc(text);
    if (!q) return safe;
    const escapedQ = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return safe.replace(new RegExp(`(${escapedQ})`, "gi"), "<mark>$1</mark>");
  };

  // Toast
  let toastTimer = null;
  function showToast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 2400);
  }

  // Copy text helper
  async function copyText(text, okMsg = "已复制到剪贴板") {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      showToast(okMsg);
    } catch {
      showToast("复制失败，请手动选中复制");
    }
  }

  // Lightbox collection (built dynamically from rendered image triggers)
  let lightboxItems = [];
  let lightboxIdx = 0;

  function openLightboxByEl(btn) {
    lightboxItems = $$(".img-trigger").map((el) => ({
      img: el.dataset.img,
      hms: el.dataset.hms || "",
      sec: Number(el.dataset.sec || 0),
      caption: el.dataset.caption || el.querySelector("img")?.alt || ""
    }));
    const targetSrc = btn.dataset.img;
    const targetCap = btn.dataset.caption || "";
    let idx = lightboxItems.findIndex((it) => it.img === targetSrc && it.caption === targetCap);
    if (idx < 0) idx = lightboxItems.findIndex((it) => it.img === targetSrc);
    lightboxIdx = Math.max(0, idx);
    renderLightbox();
    $("#lightbox").hidden = false;
    document.body.style.overflow = "hidden";
  }

  function openLightboxDirect(item) {
    lightboxItems = [item];
    lightboxIdx = 0;
    renderLightbox();
    $("#lightbox").hidden = false;
    document.body.style.overflow = "hidden";
  }

  function renderLightbox() {
    const it = lightboxItems[lightboxIdx];
    if (!it) return;
    const imgEl = $("#lightbox-img");
    imgEl.src = it.img;
    imgEl.alt = it.caption;
    $("#lightbox-text").textContent = it.caption;
    $("#lightbox-index").textContent = `${lightboxIdx + 1} / ${lightboxItems.length} · ${it.hms}`;
    const ytEl = $("#lightbox-yt");
    ytEl.href = YT(it.sec || 0);
    ytEl.style.display = it.hms ? "inline" : "none";
    const multi = lightboxItems.length > 1;
    $("#lightbox-prev").style.display = multi ? "grid" : "none";
    $("#lightbox-next").style.display = multi ? "grid" : "none";
  }

  function closeLightbox() {
    $("#lightbox").hidden = true;
    document.body.style.overflow = "";
  }

  function stepLightbox(delta) {
    if (lightboxItems.length <= 1) return;
    lightboxIdx = (lightboxIdx + delta + lightboxItems.length) % lightboxItems.length;
    renderLightbox();
  }

  // Bind lightbox events globally (delegation)
  document.addEventListener("click", (e) => {
    const trigger = e.target.closest(".img-trigger");
    if (trigger) {
      e.preventDefault();
      openLightboxByEl(trigger);
      return;
    }
    const extra = e.target.closest(".extra-shot-btn");
    if (extra) {
      openLightboxDirect({
        img: extra.dataset.img,
        hms: extra.dataset.hms,
        sec: Number(extra.dataset.sec || 0),
        caption: extra.dataset.caption
      });
    }
  });

  $("#lightbox-close").addEventListener("click", closeLightbox);
  $("#lightbox-backdrop").addEventListener("click", closeLightbox);
  $("#lightbox-prev").addEventListener("click", () => stepLightbox(-1));
  $("#lightbox-next").addEventListener("click", () => stepLightbox(1));

  document.addEventListener("keydown", (e) => {
    if ($("#lightbox").hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") stepLightbox(-1);
    if (e.key === "ArrowRight") stepLightbox(1);
  });

  // Render AI Case Filters & Grid
  let activeAiCat = "all";
  function renderAiFilters() {
    $("#ai-filters").innerHTML = D.aiCategories
      .map(
        (c) =>
          `<button type="button" class="filter-pill ${c.id === activeAiCat ? "active" : ""}" data-cat="${c.id}" role="tab" aria-selected="${c.id === activeAiCat}">${esc(c.label)}</button>`
      )
      .join("");
  }

  function renderAiCases() {
    const list =
      activeAiCat === "all"
        ? D.aiCases
        : D.aiCases.filter((c) => c.category === activeAiCat);

    $("#ai-cases-grid").innerHTML = list
      .map(
        (c) => `
      <article class="case-card">
        <button type="button" class="img-trigger" data-img="${esc(c.img)}" data-hms="${esc(c.hms)}" data-sec="${c.sec}" data-caption="${esc(c.caption)}">
          <img src="${esc(c.img)}" alt="${esc(c.caption)}" loading="lazy" />
          <span class="ts-chip">${esc(c.hms)}</span>
          <span class="img-zoom-hint">点击放大原屏 ↗</span>
        </button>
        <div class="case-body">
          <div class="case-meta-row">
            <div class="case-badges">
              <span class="mini-badge badge-blue">${esc(c.categoryLabel)}</span>
              ${c.neutralBadge ? `<span class="mini-badge badge-neutral">${esc(c.neutralBadge)}</span>` : ""}
            </div>
            <a class="yt-link" href="${YT(c.sec)}" target="_blank" rel="noopener noreferrer">原片 ${esc(c.hms)} ↗</a>
          </div>
          <h3 class="case-title">${esc(c.title)}</h3>
          <div class="case-metrics">
            ${c.metrics.map((m) => `<span class="metric-chip">${esc(m)}</span>`).join("")}
          </div>
          <p class="case-detail">${esc(c.summary)}</p>
          <ul class="case-points">
            ${c.points.map((p) => `<li>${esc(p)}</li>`).join("")}
          </ul>
          <div class="case-takeaway"><strong>启发与跃迁：</strong>${esc(c.takeaway)}</div>
          ${
            c.extraShots && c.extraShots.length
              ? `<div class="case-extra-shots">${c.extraShots
                  .map(
                    (s) =>
                      `<button type="button" class="extra-shot-btn" data-img="${esc(s.img)}" data-hms="${esc(s.hms)}" data-sec="${s.sec}" data-caption="${esc(s.caption)}">查看补充截图：${esc(s.hms)} ↗</button>`
                  )
                  .join("")}</div>`
              : ""
          }
        </div>
      </article>`
      )
      .join("");
  }

  $("#ai-filters").addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-pill");
    if (!btn) return;
    activeAiCat = btn.dataset.cat;
    renderAiFilters();
    renderAiCases();
  });

  // Render Personal Insights
  function renderInsights() {
    $("#insights-list").innerHTML = D.insights
      .map(
        (it) => `
      <article class="insight-card">
        <button type="button" class="img-trigger" data-img="${esc(it.img)}" data-hms="${esc(it.hms)}" data-sec="${it.sec}" data-caption="${esc(it.caption)}">
          <img src="${esc(it.img)}" alt="${esc(it.caption)}" loading="lazy" />
          <span class="ts-chip">${esc(it.hms)}</span>
          <span class="img-zoom-hint">放大原屏 ↗</span>
        </button>
        <div class="insight-body">
          <div class="case-meta-row">
            <span class="insight-num">INSIGHT ${esc(it.num)}</span>
            <a class="yt-link" href="${YT(it.sec)}" target="_blank" rel="noopener noreferrer">原片 ${esc(it.hms)} ↗</a>
          </div>
          <h3 class="insight-title">${esc(it.title)}</h3>
          <div class="insight-quote">${esc(it.quote)}</div>
          <p class="insight-text">${esc(it.text)}</p>
          ${
            it.extraShots && it.extraShots.length
              ? `<div class="case-extra-shots">${it.extraShots
                  .map(
                    (s) =>
                      `<button type="button" class="extra-shot-btn" data-img="${esc(s.img)}" data-hms="${esc(s.hms)}" data-sec="${s.sec}" data-caption="${esc(s.caption)}">原屏截图：${esc(s.hms)} ↗</button>`
                  )
                  .join("")}</div>`
              : ""
          }
          <div class="insight-action">→ ${esc(it.action)}</div>
        </div>
      </article>`
      )
      .join("");
  }

  // Prompt 2031
  $("#prompt-text").textContent = D.prompt2031;
  $("#copy-prompt-btn").addEventListener("click", () => {
    copyText(D.prompt2031, "已复制《来自 2031 年的一封信》完整提示词！");
    $("#copy-hint").textContent = "✓ 已复制！现在打开常用 AI 工具直接粘贴发送吧。";
  });

  // Checklist (localStorage)
  let checkedSet = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (Array.isArray(saved)) checkedSet = new Set(saved);
  } catch {
    checkedSet = new Set();
  }

  function saveChecklist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(checkedSet)));
    } catch {
      /* ignore storage quota */
    }
  }

  function updateChecklistProgress() {
    const total = D.checklist.length;
    const done = checkedSet.size;
    const pct = Math.round((done / total) * 100);
    $("#checklist-count").textContent = `${done} / ${total}`;
    $("#checklist-pct").textContent = `${pct}%`;
    $("#checklist-bar-fill").style.width = `${pct}%`;
  }

  function renderChecklist() {
    $("#checklist-grid").innerHTML = D.checklist
      .map((item) => {
        const isDone = checkedSet.has(item.id);
        return `
        <label class="check-item ${isDone ? "done" : ""}">
          <input type="checkbox" data-id="${esc(item.id)}" ${isDone ? "checked" : ""} />
          <span>
            <span class="check-item-title">${esc(item.title)}</span>
            <span class="check-item-desc">${esc(item.desc)}</span>
          </span>
        </label>`;
      })
      .join("");
    updateChecklistProgress();
  }

  $("#checklist-grid").addEventListener("change", (e) => {
    const cb = e.target.closest("input[type='checkbox']");
    if (!cb) return;
    if (cb.checked) checkedSet.add(cb.dataset.id);
    else checkedSet.delete(cb.dataset.id);
    cb.closest(".check-item").classList.toggle("done", cb.checked);
    saveChecklist();
    updateChecklistProgress();
  });

  $("#reset-checklist-btn").addEventListener("click", () => {
    checkedSet.clear();
    saveChecklist();
    renderChecklist();
    showToast("行动清单进度已重置");
  });

  // Chapters Accordion + Live Search
  function renderChapters(query = "") {
    const q = query.trim();
    const ql = q.toLowerCase();
    let matchedCount = 0;

    const html = D.chapters
      .map((ch) => {
        const hay = [
          ch.title,
          ch.subtitle,
          ...ch.blocks.map((b) => b.heading + " " + b.items.join(" ")),
          ...(ch.gallery || []).map((g) => g.caption)
        ]
          .join(" ")
          .toLowerCase();
        const matches = !q || hay.includes(ql);
        if (!matches) return "";
        matchedCount++;

        const isOpen = q ? true : ch.defaultOpen;
        return `
        <details class="chapter-item" ${isOpen ? "open" : ""} data-ch="${esc(ch.id)}">
          <summary class="chapter-summary">
            <span class="chapter-idx">${esc(ch.idx)}</span>
            <div class="chapter-head-text">
              <h3>${highlight(ch.title, q)}</h3>
              <p>${highlight(ch.subtitle, q)}</p>
            </div>
            <span class="chapter-time">${esc(ch.time)}</span>
          </summary>
          <div class="chapter-content">
            <div class="chapter-blocks">
              ${ch.blocks
                .map(
                  (b) => `
                <div class="ch-block">
                  <div class="ch-block-head">
                    <h4>${highlight(b.heading, q)}</h4>
                    <a class="yt-link" href="${YT(b.sec)}" target="_blank" rel="noopener noreferrer">${esc(b.hms)} 跳转 ↗</a>
                  </div>
                  <ul>
                    ${b.items.map((it) => `<li>${highlight(it, q)}</li>`).join("")}
                  </ul>
                </div>`
                )
                .join("")}
            </div>
            ${
              ch.gallery && ch.gallery.length
                ? `<div class="chapter-gallery">
                    ${ch.gallery
                      .map(
                        (g) => `
                      <figure class="gallery-fig">
                        <button type="button" class="img-trigger" data-img="${esc(g.img)}" data-hms="${esc(g.hms)}" data-sec="${g.sec}" data-caption="${esc(g.caption)}">
                          <img src="${esc(g.img)}" alt="${esc(g.caption)}" loading="lazy" />
                          <span class="ts-chip">${esc(g.hms)}</span>
                          <span class="img-zoom-hint">放大 ↗</span>
                        </button>
                        <figcaption>${highlight(g.caption, q)}</figcaption>
                      </figure>`
                      )
                      .join("")}
                  </div>`
                : ""
            }
          </div>
        </details>`;
      })
      .join("");

    $("#chapters-accordion").innerHTML =
      html || `<p style="color:var(--ink-muted);padding:20px 0;">未找到包含 “${esc(q)}” 的篇章内容，请尝试其他关键词。</p>`;

    const status = $("#search-status");
    if (q) {
      status.hidden = false;
      status.textContent = `共匹配到 ${matchedCount} 个篇章包含 “${q}”（已自动展开）`;
    } else {
      status.hidden = true;
    }
  }

  const searchInput = $("#chapter-search");
  const clearBtn = $("#clear-search");
  searchInput.addEventListener("input", () => {
    const val = searchInput.value;
    clearBtn.hidden = !val;
    renderChapters(val);
  });
  clearBtn.addEventListener("click", () => {
    searchInput.value = "";
    clearBtn.hidden = true;
    renderChapters("");
    searchInput.focus();
  });

  $("#expand-all-btn").addEventListener("click", () => {
    $$(".chapter-item").forEach((d) => (d.open = true));
  });
  $("#collapse-all-btn").addEventListener("click", () => {
    $$(".chapter-item").forEach((d) => (d.open = false));
  });

  // Commercial Footnote
  $("#commercial-body").innerHTML = D.commercialNotes
    .map((n) => `<div>• ${esc(n)}</div>`)
    .join("");

  // Books
  function renderBooks() {
    $("#books-grid").innerHTML = D.books
      .map(
        (b) => `
      <article class="book-card">
        ${
          b.img
            ? `<button type="button" class="img-trigger" data-img="${esc(b.img)}" data-hms="${esc(b.hms)}" data-sec="${b.sec}" data-caption="${esc(b.title + " · " + b.author)}">
                <img src="${esc(b.img)}" alt="${esc(b.title)}" loading="lazy" />
                <span class="ts-chip">${esc(b.hms)}</span>
                <span class="img-zoom-hint">放大原屏 ↗</span>
              </button>`
            : `<div class="book-cover-fallback">
                <span class="bf-num">${esc(b.num)}</span>
                <span class="bf-title">${esc(b.title)}</span>
                <span class="bf-author">${esc(b.author)}</span>
              </div>`
        }
        <div class="book-body">
          <span class="mini-badge badge-red">${esc(b.num)}</span>
          <h3 class="book-title">${esc(b.title)}</h3>
          <span class="book-author">${esc(b.author)}</span>
          <p class="book-desc">${esc(b.desc)}</p>
          <div class="book-core">${esc(b.core)}</div>
        </div>
      </article>`
      )
      .join("");
  }

  // Quotes
  let activeQuoteCat = "all";
  function renderQuoteFilters() {
    $("#quote-filters").innerHTML = D.quoteCategories
      .map(
        (c) =>
          `<button type="button" class="filter-pill ${c.id === activeQuoteCat ? "active" : ""}" data-cat="${c.id}">${esc(c.label)}</button>`
      )
      .join("");
  }

  function renderQuotes() {
    const list =
      activeQuoteCat === "all"
        ? D.quotes
        : D.quotes.filter((q) => q.cat === activeQuoteCat);
    $("#quotes-grid").innerHTML = list
      .map(
        (q) => `
      <article class="quote-card">
        <p class="quote-text">“${esc(q.text)}”</p>
        <div class="quote-foot">
          <a class="yt-link" href="${YT(q.sec)}" target="_blank" rel="noopener noreferrer">${esc(q.tag)} · ${esc(q.hms)} ↗</a>
          <button type="button" class="quote-copy" data-quote="${esc(q.text)}">复制</button>
        </div>
      </article>`
      )
      .join("");
  }

  $("#quote-filters").addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-pill");
    if (!btn) return;
    activeQuoteCat = btn.dataset.cat;
    renderQuoteFilters();
    renderQuotes();
  });

  $("#quotes-grid").addEventListener("click", (e) => {
    const btn = e.target.closest(".quote-copy");
    if (!btn) return;
    copyText(`“${btn.dataset.quote}” —— 罗振宇 2027 跨年演讲`, "金句已复制！");
  });

  // Reference Tabs
  function renderRefTab(tab) {
    const panel = $("#ref-panel");
    if (tab === "data-table") {
      panel.innerHTML = `<div class="table-scroll"><table class="data-table">
        <thead><tr><th>主体 / 指标</th><th>领域</th><th>关键事实与精确数据</th></tr></thead>
        <tbody>${D.refTables.data
          .map((r) => `<tr><td><strong>${esc(r[0])}</strong></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`)
          .join("")}</tbody></table></div>`;
    } else if (tab === "books-table") {
      panel.innerHTML = `<div class="table-scroll"><table class="data-table">
        <thead><tr><th>类别</th><th>名称 / 出处</th><th>作者 / 人物</th><th>对应观点 / 用途</th></tr></thead>
        <tbody>${D.refTables.books
          .map((r) => `<tr><td>${esc(r[0])}</td><td><strong>${esc(r[1])}</strong></td><td>${esc(r[2])}</td><td>${esc(r[3])}</td></tr>`)
          .join("")}</tbody></table></div>`;
    } else if (tab === "timeline-table") {
      panel.innerHTML = `<div class="table-scroll"><table class="data-table">
        <thead><tr><th>时间区间</th><th>篇章</th><th>核心内容概述</th></tr></thead>
        <tbody>${D.refTables.timeline
          .map((r) => `<tr><td><code>${esc(r[0])}</code></td><td><strong>${esc(r[1])}</strong></td><td>${esc(r[2])}</td></tr>`)
          .join("")}</tbody></table></div>`;
    } else {
      panel.innerHTML = `<ul class="notes-list">${D.refTables.notes
        .map((n) => `<li>${esc(n)}</li>`)
        .join("")}</ul>`;
    }
  }

  $(".ref-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".ref-tab");
    if (!btn) return;
    $$(".ref-tab").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderRefTab(btn.dataset.tab);
  });

  // Reading progress & active nav
  const navLinks = $$(".nav-links a");
  const sections = navLinks.map((a) => $(a.getAttribute("href"))).filter(Boolean);
  window.addEventListener(
    "scroll",
    () => {
      const st = window.scrollY;
      const dh = document.documentElement.scrollHeight - window.innerHeight;
      $("#progress-bar").style.width = `${dh > 0 ? Math.min(100, (st / dh) * 100) : 0}%`;
      let currentId = "";
      for (const sec of sections) {
        if (st + 130 >= sec.offsetTop) currentId = sec.id;
      }
      navLinks.forEach((a) => {
        a.classList.toggle("active", a.getAttribute("href") === `#${currentId}`);
      });
    },
    { passive: true }
  );

  // Mobile Menu
  const toggle = $("#nav-toggle");
  const mobileMenu = $("#mobile-menu");
  toggle.addEventListener("click", () => {
    const expanded = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!expanded));
    mobileMenu.hidden = expanded;
  });
  mobileMenu.addEventListener("click", (e) => {
    if (e.target.tagName === "A") {
      toggle.setAttribute("aria-expanded", "false");
      mobileMenu.hidden = true;
    }
  });

  // Initial render
  renderAiFilters();
  renderAiCases();
  renderInsights();
  renderChecklist();
  renderChapters("");
  renderBooks();
  renderQuoteFilters();
  renderQuotes();
  renderRefTab("data-table");
})();
