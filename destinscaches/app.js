(() => {
  const dossierList = document.getElementById('dossierList');
  const dossierCount = document.getElementById('dossierCount');
  const heroLatest = document.getElementById('heroLatest');
  const screenFrame = document.getElementById('screenFrame');
  const monMeta = document.getElementById('monMeta');
  const monDesc = document.getElementById('monDesc');
  const monWatch = document.getElementById('monWatch');
  const podcastList = document.getElementById('podcastList');
  const cycleMeta = document.getElementById('cycleMeta');

  let activeItem = null;

  function formatDateFr(iso) {
    if (!iso) return '—';
    const [y, m, d] = iso.split('-').map(Number);
    const months = ['JAN.', 'FÉV.', 'MAR.', 'AVR.', 'MAI', 'JUIN', 'JUIL.', 'AOÛT', 'SEP.', 'OCT.', 'NOV.', 'DÉC.'];
    if (!y || !m || !d) return iso;
    return `${String(d).padStart(2, '0')} ${months[m - 1]} ${y}`;
  }

  function renderMonitor(item, autoplay = false) {
    if (!item) return;
    activeItem = item;
    if (autoplay) {
      screenFrame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(item.id)}?autoplay=1&rel=0" title="${item.title.replace(/"/g, '&quot;')}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
    } else {
      screenFrame.innerHTML = `
        <img id="monImg" src="${item.thumb_max}" alt="${item.title.replace(/"/g, '&quot;')}" />
        <button type="button" class="play-overlay" id="playInlineBtn" aria-label="Lire la vidéo ici">
          <span class="play-pill mono"><span class="rec-dot"></span>LIRE LE FILM</span>
        </button>
      `;
      const img = document.getElementById('monImg');
      img.addEventListener('error', () => {
        if (img.src !== item.thumb_hq) img.src = item.thumb_hq;
      });
      document.getElementById('playInlineBtn').addEventListener('click', () => renderMonitor(item, true));
    }

    monMeta.innerHTML = `
      <span>PUBLICATION : <strong>${formatDateFr(item.published)}</strong></span>
      <span>FLUX : <strong>YOUTUBE RSS</strong></span>
    `;
    monDesc.textContent = item.summary || item.title;
    monWatch.href = item.url;
  }

  async function init() {
    try {
      const res = await fetch('./data/feed.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const dossiers = Array.isArray(data.dossiers) && data.dossiers.length ? data.dossiers : (data.channel || []);
      const total = dossiers.length;

      dossierCount.textContent = `${String(total).padStart(2, '0')} DOSSIERS · FLUX YOUTUBE RSS`;
      if (dossiers[0]) {
        const shortTitle = dossiers[0].title.split(':')[0].trim();
        heroLatest.textContent = `N°${String(total).padStart(2, '0')} · ${shortTitle.toUpperCase()}`;
      }

      dossierList.innerHTML = '';
      dossiers.forEach((item, idx) => {
        const num = String(total - idx).padStart(2, '0');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'd-row' + (idx === 0 ? ' active' : '');
        btn.setAttribute('role', 'option');
        btn.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
        btn.innerHTML = `
          <span class="d-num mono">N°${num}</span>
          <span class="d-name serif">${item.title}</span>
          <span class="d-date mono">${formatDateFr(item.published)}</span>
        `;
        const activate = () => {
          dossierList.querySelectorAll('.d-row').forEach(el => {
            el.classList.remove('active');
            el.setAttribute('aria-selected', 'false');
          });
          btn.classList.add('active');
          btn.setAttribute('aria-selected', 'true');
          renderMonitor(item, false);
        };
        btn.addEventListener('mouseenter', activate);
        btn.addEventListener('focus', activate);
        btn.addEventListener('click', () => {
          activate();
          renderMonitor(item, true);
        });
        dossierList.appendChild(btn);
      });

      if (dossiers[0]) renderMonitor(dossiers[0], false);

      // Populate Podcast list dynamically from RSS
      podcastList.innerHTML = '';
      dossiers.slice(0, 4).forEach((item, idx) => {
        const num = String(total - idx).padStart(2, '0');
        const li = document.createElement('li');
        const shortName = item.title.length > 54 ? item.title.slice(0, 52) + '…' : item.title;
        li.innerHTML = `<a href="${item.url}" target="_blank" rel="noopener"><span>${shortName}</span><span class="mono">N°${num}</span></a>`;
        podcastList.appendChild(li);
      });

      if (Array.isArray(data.cycle) && data.cycle.length) {
        cycleMeta.textContent = `${data.cycle.length} ÉPISODES LIÉS · FLUX RSS`;
      }
    } catch (err) {
      dossierList.innerHTML = `<div class="loading-state mono">Flux temporairement indisponible. <a href="https://www.youtube.com/@DestinsCachesDocs/videos" target="_blank" style="color:var(--linen)">Voir sur YouTube →</a></div>`;
    }
  }

  // Story proposal form (mailto fallback, zero cost)
  const form = document.getElementById('proposalForm');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const artist = document.getElementById('fArtist').value.trim();
      const lead = document.getElementById('fLead').value.trim();
      const email = document.getElementById('fEmail').value.trim();
      const subject = encodeURIComponent(`[Destins Cachés] Proposition : ${artist}`);
      const body = encodeURIComponent(`Artiste / Chanson : ${artist}\n\nPiste / Sources :\n${lead}\n\nContact : ${email || 'Non renseigné'}`);
      window.location.href = `mailto:contact@lemagnifique.studio?subject=${subject}&body=${body}`;
      document.getElementById('submitBtn').textContent = 'Messagerie ouverte ✓';
    });
  }

  init();
})();
