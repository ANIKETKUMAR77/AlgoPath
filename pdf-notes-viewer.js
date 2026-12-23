/* =====================================================================
   Shared Exact PDF Notes Viewer — AlgoPath
   Displays exact verbatim text + original rendered PDF pages/slides
   + handwritten chalkboard diagrams + embedded full PDF viewer.
   ===================================================================== */
(function () {
  function escHtml(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function highlightText(text, query) {
    const safe = escHtml(text);
    if (!query) return safe;
    const q = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    try {
      return safe.replace(new RegExp('(' + q + ')', 'gi'), '<mark class="pn-hl">$1</mark>');
    } catch (e) {
      return safe;
    }
  }

  function injectStyles() {
    if (document.getElementById('pdf-notes-styles')) return;
    const style = document.createElement('style');
    style.id = 'pdf-notes-styles';
    style.textContent = `
      .pn-wrap { display: flex; flex-direction: column; gap: 12px; }
      .w.pn-wide { max-width: 1280px !important; }
      .pn-hero {
        background: linear-gradient(135deg, rgba(6,182,212,.14), rgba(99,102,241,.14));
        border: 1px solid var(--bd);
        border-radius: 12px;
        padding: 14px 16px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }
      .pn-hero h2 { margin: 0 0 3px; font-size: 17px; }
      .pn-hero .pn-meta { font-size: 12.5px; color: var(--sub); }
      .pn-modes { display: flex; gap: 6px; flex-wrap: wrap; }
      .pn-mode-btn {
        border: 1px solid var(--bd);
        background: var(--card);
        color: var(--text);
        padding: 6px 11px;
        border-radius: 8px;
        font-size: 12.5px;
        cursor: pointer;
        font-weight: 600;
      }
      .pn-mode-btn.on {
        background: linear-gradient(135deg, #06b6d4, #6366f1);
        border-color: transparent;
        color: #fff;
      }
      .pn-controls { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
      .pn-controls input[type="search"] { flex: 1; min-width: 200px; }
      .pn-toc {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
        padding: 10px;
        background: var(--card);
        border: 1px solid var(--bd);
        border-radius: 10px;
      }
      .pn-toc-chip {
        font-size: 11.5px;
        padding: 4px 9px;
        border-radius: 999px;
        border: 1px solid var(--bd);
        background: var(--chip);
        color: var(--text);
        cursor: pointer;
        white-space: nowrap;
      }
      .pn-toc-chip:hover { border-color: var(--acc); color: var(--acc); }
      .pn-toc-chip.done { border-color: var(--ok); color: var(--ok); }
      .pn-toc-chip.hw { border-style: dashed; }
      .pn-lec {
        background: var(--card);
        border: 1px solid var(--bd);
        border-radius: 12px;
        margin: 0;
        overflow: hidden;
      }
      .pn-lec > summary {
        cursor: pointer;
        padding: 12px 14px;
        font-weight: 700;
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        list-style: none;
      }
      .pn-lec > summary::-webkit-details-marker { display: none; }
      .pn-lec-code {
        font-size: 11px;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 6px;
        background: rgba(6,182,212,.14);
        color: var(--acc);
      }
      .pn-lec-body { padding: 0 14px 14px; display: flex; flex-direction: column; gap: 14px; }
      .pn-page-card {
        border: 1px solid var(--bd);
        border-radius: 10px;
        padding: 10px 12px;
        background: rgba(0,0,0,.14);
      }
      :root[data-theme="light"] .pn-page-card { background: #f8fafc; }
      .pn-page-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 8px;
        font-size: 12px;
        color: var(--sub);
      }
      .pn-page-actions { display: flex; gap: 6px; flex-wrap: wrap; }
      .pn-mini-btn {
        font-size: 11.5px;
        padding: 3px 8px;
        border-radius: 6px;
        border: 1px solid var(--bd);
        background: var(--card);
        color: var(--text);
        cursor: pointer;
        text-decoration: none;
      }
      .pn-mini-btn:hover { border-color: var(--acc); color: var(--acc); }
      .pn-both-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
        align-items: start;
      }
      @media (max-width: 820px) { .pn-both-grid { grid-template-columns: 1fr; } }
      .pn-exact-pre {
        margin: 0;
        padding: 12px 14px;
        border-radius: 8px;
        background: #070a10 !important;
        color: #e2e8f0 !important;
        border: 1px solid #1e293b !important;
        font: 12.5px/1.6 ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace;
        white-space: pre-wrap;
        word-break: break-word;
        overflow-x: auto;
      }
      .pn-img {
        display: block;
        width: 100%;
        height: auto;
        border-radius: 8px;
        border: 1px solid var(--bd);
        background: #fff;
        cursor: zoom-in;
      }
      .pn-hl { background: #facc15; color: #111827; padding: 0 2px; border-radius: 3px; }
      .pn-pdf-frame {
        width: 100%;
        height: 78vh;
        min-height: 540px;
        border: 1px solid var(--bd);
        border-radius: 12px;
        background: #fff;
      }
      .pn-lb {
        position: fixed;
        inset: 0;
        z-index: 99999;
        background: rgba(0,0,0,.88);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 18px;
        gap: 10px;
      }
      .pn-lb img {
        max-width: 96vw;
        max-height: 86vh;
        border-radius: 8px;
        background: #fff;
        box-shadow: 0 18px 50px rgba(0,0,0,.6);
      }
      .pn-lb-bar {
        display: flex;
        align-items: center;
        gap: 12px;
        color: #f8fafc;
        font-size: 13px;
      }
    `;
    document.head.appendChild(style);
  }

  function openLightbox(src, caption) {
    const existing = document.getElementById('pn-lightbox');
    if (existing) existing.remove();
    const wrap = document.createElement('div');
    wrap.id = 'pn-lightbox';
    wrap.className = 'pn-lb';
    wrap.innerHTML =
      '<div class="pn-lb-bar"><span>' + escHtml(caption) + '</span>' +
      '<a class="pn-mini-btn" href="' + escHtml(src) + '" target="_blank" rel="noopener">Open image ↗</a>' +
      '<button class="pn-mini-btn" id="pn-lb-close">✕ Close (Esc)</button></div>' +
      '<img src="' + escHtml(src) + '" alt="' + escHtml(caption) + '">';
    document.body.appendChild(wrap);
    const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('click', e => { if (e.target === wrap) close(); });
    document.getElementById('pn-lb-close').addEventListener('click', close);
  }

  window.mountPdfNotes = function (containerId, data, storageKey) {
    const root = document.getElementById(containerId);
    if (!root || !data) return;
    injectStyles();

    let doneMap = {};
    try { doneMap = JSON.parse(localStorage.getItem(storageKey) || '{}') || {}; } catch (e) { doneMap = {}; }
    let mode = 'both'; // text | pages | both | pdf
    let query = '';
    let openSet = new Set([data.lectures[0] && data.lectures[0].id]);

    function saveDone() {
      try { localStorage.setItem(storageKey, JSON.stringify(doneMap)); } catch (e) {}
    }

    function pageRangeLabel(lec) {
      if (!lec.pages.length) return '';
      const a = lec.pages[0].page, b = lec.pages[lec.pages.length - 1].page;
      return a === b ? 'p.' + a : 'p.' + a + '–' + b;
    }

    function render() {
      const q = query.trim().toLowerCase();
      const totalLecs = data.lectures.length;
      const doneLecs = data.lectures.filter(l => doneMap[l.id]).length;
      const pct = totalLecs ? Math.round((doneLecs / totalLecs) * 100) : 0;

      const filtered = data.lectures.filter(lec => {
        if (!q) return true;
        if ((lec.code + ' ' + lec.title).toLowerCase().includes(q)) return true;
        return lec.pages.some(p => (p.text || '').toLowerCase().includes(q));
      });

      const tocHtml = data.lectures.map(lec =>
        '<button type="button" class="pn-toc-chip ' +
        (doneMap[lec.id] ? 'done ' : '') +
        (lec.handwritten ? 'hw ' : '') +
        '" data-jump="' + escHtml(lec.id) + '" title="' + escHtml(lec.title) + '">' +
        (doneMap[lec.id] ? '✓ ' : '') + escHtml(lec.code) +
        (lec.handwritten ? ' ✎' : '') +
        '</button>'
      ).join('');

      let bodyHtml = '';
      if (mode === 'pdf') {
        bodyHtml =
          '<div class="card" style="padding:10px;">' +
          '<div class="row" style="margin-bottom:8px;">' +
          '<span class="sub">Viewing original file: <b>' + escHtml(data.pdf) + '</b> (' + data.totalPages + ' pages)</span>' +
          '<a class="pn-mini-btn" href="' + encodeURI(data.pdf) + '" target="_blank" rel="noopener">Open / Download PDF ↗</a>' +
          '</div>' +
          '<iframe class="pn-pdf-frame" src="' + encodeURI(data.pdf) + '" title="' + escHtml(data.label) + '"></iframe>' +
          '</div>';
      } else if (!filtered.length) {
        bodyHtml = '<div class="card sub">No lectures or pages matched "' + escHtml(query) + '". Try searching another keyword or switch to Original Pages mode.</div>';
      } else {
        bodyHtml = filtered.map(lec => {
          const isOpen = !!q || openSet.has(lec.id);
          const pagesHtml = lec.pages.map(p => {
            const pdfHref = encodeURI(data.pdf) + '#page=' + p.page;
            const imgEl = '<img class="pn-img" loading="lazy" src="' + encodeURI(p.img) + '" alt="' +
              escHtml(lec.code + ' page ' + p.page) + '" data-zoom="' + encodeURI(p.img) +
              '" data-cap="' + escHtml(lec.code + ': ' + lec.title + ' — Page ' + p.page) + '">';
            const forceImg = p.handwritten || p.isDiagramOnly || !p.text.trim();

            let content = '';
            if (mode === 'pages' || forceImg) {
              const note = p.handwritten
                ? '<div class="sub" style="margin-bottom:6px;">✎ Handwritten chalkboard slide — shown verbatim as original page (click image to zoom).</div>'
                : (p.isDiagramOnly ? '<div class="sub" style="margin-bottom:6px;">📊 Diagram page — shown verbatim from PDF (click image to zoom).</div>' : '');
              content = note + imgEl;
            } else if (mode === 'text') {
              content = '<pre class="pn-exact-pre">' + highlightText(p.text, query.trim()) + '</pre>';
            } else {
              content = '<div class="pn-both-grid"><pre class="pn-exact-pre">' +
                highlightText(p.text, query.trim()) + '</pre>' + imgEl + '</div>';
            }

            return '<div class="pn-page-card">' +
              '<div class="pn-page-head">' +
              '<span><b>Page ' + p.page + '</b> of ' + data.totalPages +
              (p.handwritten ? ' · Handwritten slide' : p.isDiagramOnly ? ' · Diagram' : ' · Exact PDF text + image') +
              '</span>' +
              '<div class="pn-page-actions">' +
              (p.text && !p.handwritten ? '<button type="button" class="pn-mini-btn" data-copy="' + escHtml(lec.id + ':' + p.page) + '">Copy text</button>' : '') +
              '<a class="pn-mini-btn" href="' + pdfHref + '" target="_blank" rel="noopener">PDF p.' + p.page + ' ↗</a>' +
              '</div></div>' + content + '</div>';
          }).join('');

          return '<details class="pn-lec" id="pn-lec-' + escHtml(lec.id) + '" data-lid="' + escHtml(lec.id) + '"' + (isOpen ? ' open' : '') + '>' +
            '<summary>' +
            '<input type="checkbox" ' + (doneMap[lec.id] ? 'checked' : '') + ' data-done="' + escHtml(lec.id) + '" onclick="event.stopPropagation();">' +
            '<span class="pn-lec-code">' + escHtml(lec.code) + '</span>' +
            '<span>' + escHtml(lec.title) + '</span>' +
            '<span class="chip">' + escHtml(pageRangeLabel(lec)) + ' · ' + lec.pages.length + (lec.pages.length === 1 ? ' pg' : ' pgs') + '</span>' +
            (lec.handwritten ? '<span class="chip">Handwritten</span>' : '') +
            '</summary>' +
            '<div class="pn-lec-body">' + pagesHtml + '</div>' +
            '</details>';
        }).join('');
      }

      root.innerHTML =
        '<div class="pn-wrap">' +
        '<div class="pn-hero">' +
        '<div><h2>📄 ' + escHtml(data.label) + '</h2>' +
        '<div class="pn-meta">Exact verbatim data from <b>' + escHtml(data.pdf) + '</b> · ' +
        totalLecs + ' lectures · ' + data.totalPages + ' pages · Diagrams &amp; handwritten slides preserved · ' +
        '<b>' + doneLecs + '/' + totalLecs + '</b> revised (' + pct + '%)</div></div>' +
        '<div class="pn-modes">' +
        '<button type="button" class="pn-mode-btn ' + (mode === 'both' ? 'on' : '') + '" data-mode="both">Side-by-Side</button>' +
        '<button type="button" class="pn-mode-btn ' + (mode === 'text' ? 'on' : '') + '" data-mode="text">Exact Text</button>' +
        '<button type="button" class="pn-mode-btn ' + (mode === 'pages' ? 'on' : '') + '" data-mode="pages">Original Pages</button>' +
        '<button type="button" class="pn-mode-btn ' + (mode === 'pdf' ? 'on' : '') + '" data-mode="pdf">Full PDF</button>' +
        '</div></div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        (mode !== 'pdf'
          ? '<div class="pn-controls">' +
            '<input type="search" id="' + containerId + '-search" placeholder="Search exact text across all lectures (e.g. B+ tree, ACID, Banker, semaphore)..." value="' + escHtml(query) + '">' +
            '<button type="button" class="btn" id="' + containerId + '-exp">Expand all</button>' +
            '<button type="button" class="btn" id="' + containerId + '-col">Collapse all</button>' +
            '<a class="btn" href="' + encodeURI(data.pdf) + '" target="_blank" rel="noopener" style="text-decoration:none;">Download PDF ↗</a>' +
            '</div>' +
            '<div class="pn-toc">' + tocHtml + '</div>'
          : '') +
        bodyHtml +
        '</div>';

      root.querySelectorAll('[data-mode]').forEach(btn => {
        btn.addEventListener('click', () => { mode = btn.dataset.mode; render(); });
      });

      const sInp = document.getElementById(containerId + '-search');
      if (sInp) {
        sInp.addEventListener('input', e => {
          const pos = e.target.selectionStart;
          query = e.target.value;
          render();
          const ni = document.getElementById(containerId + '-search');
          if (ni) { ni.focus(); try { ni.setSelectionRange(pos, pos); } catch (err) {} }
        });
      }

      const expBtn = document.getElementById(containerId + '-exp');
      if (expBtn) expBtn.addEventListener('click', () => {
        data.lectures.forEach(l => openSet.add(l.id));
        render();
      });

      const colBtn = document.getElementById(containerId + '-col');
      if (colBtn) colBtn.addEventListener('click', () => {
        openSet.clear();
        render();
      });

      root.querySelectorAll('[data-jump]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.jump;
          openSet.add(id);
          render();
          const target = document.getElementById('pn-lec-' + id);
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });

      root.querySelectorAll('details.pn-lec').forEach(d => {
        d.addEventListener('toggle', () => {
          if (d.open) openSet.add(d.dataset.lid);
          else openSet.delete(d.dataset.lid);
        });
      });

      root.querySelectorAll('[data-done]').forEach(chk => {
        chk.addEventListener('change', () => {
          if (chk.checked) doneMap[chk.dataset.done] = 1;
          else delete doneMap[chk.dataset.done];
          saveDone();
          render();
        });
      });

      root.querySelectorAll('[data-zoom]').forEach(img => {
        img.addEventListener('click', () => openLightbox(img.dataset.zoom, img.dataset.cap));
      });

      root.querySelectorAll('[data-copy]').forEach(btn => {
        btn.addEventListener('click', () => {
          const [lid, pno] = btn.dataset.copy.split(':');
          const lec = data.lectures.find(l => l.id === lid);
          const pg = lec && lec.pages.find(p => String(p.page) === pno);
          if (!pg) return;
          navigator.clipboard?.writeText(pg.text).then(() => {
            const old = btn.textContent;
            btn.textContent = 'Copied ✓';
            setTimeout(() => { btn.textContent = old; }, 1400);
          });
        });
      });
    }

    render();
  };
})();
