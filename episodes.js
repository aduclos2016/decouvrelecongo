/* ── Section Épisodes ──
   Génère le teaser et la grille à partir de episodes.json.
   Pour ajouter un épisode ou changer un statut : modifier uniquement episodes.json. */
(function () {
  'use strict';

  var DATA_URL = 'episodes.json';
  var CHANNEL_URL = 'https://www.youtube.com/@decouvrelecongo';
  var teaserHost = document.getElementById('episodes-teaser');
  var gridHost = document.getElementById('episodes-grid');
  if (!teaserHost || !gridHost) return;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function isAvailable(item) {
    return item.statut === 'disponible';
  }

  // Extrait l'identifiant d'une vidéo YouTube (watch?v=, youtu.be, embed, shorts, live).
  function youtubeId(url) {
    if (!url) return null;
    try {
      var u = new URL(url, location.href);
      var host = u.hostname.replace(/^www\./, '');
      if (host === 'youtu.be') return u.pathname.slice(1).split('/')[0] || null;
      if (/(^|\.)youtube(-nocookie)?\.com$/.test(host)) {
        if (u.searchParams.get('v')) return u.searchParams.get('v');
        var m = u.pathname.match(/^\/(embed|shorts|live)\/([\w-]{6,})/);
        if (m) return m[2];
      }
    } catch (e) { /* URL invalide : pas de vidéo */ }
    return null;
  }

  function altOf(item) {
    return item.alt || ('Miniature : ' + item.titre);
  }

  // Fond vert + titre en Bevan quand l'image est absente ou introuvable.
  function buildFallback(item) {
    var box = el('div', 'ep-fallback', item.titre);
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', altOf(item));
    return box;
  }

  function buildImage(item) {
    if (!item.image) return buildFallback(item);
    var img = new Image();
    img.width = 1280;
    img.height = 720;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = altOf(item);
    img.addEventListener('error', function () { img.replaceWith(buildFallback(item)); }, { once: true });
    img.src = item.image;
    return img;
  }

  function buildBadge(label, available) {
    return el('span', 'ep-badge ' + (available ? 'ep-badge--available' : 'ep-badge--soon'), label);
  }

  function renderTeaser(item) {
    var block = el('article', 'ep-teaser');
    var media = el('div', 'ep-teaser-media');
    var id = isAvailable(item) ? youtubeId(item.lienYoutube) : null;

    if (id) {
      // Rien n'est demandé à YouTube avant le clic
      var play = el('button', 'ep-play');
      play.type = 'button';
      play.setAttribute('aria-label', 'Lancer le teaser : ' + item.titre);
      play.appendChild(buildImage(item));
      play.appendChild(el('span', 'ep-play-icone'));
      play.addEventListener('click', function () {
        var frame = document.createElement('iframe');
        frame.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1';
        frame.title = 'Teaser : ' + item.titre;
        frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture; web-share';
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        frame.allowFullscreen = true;
        play.replaceWith(frame);
        frame.focus();
      });
      media.appendChild(play);
    } else if (isAvailable(item) && item.lienYoutube) {
      var link = el('a', 'ep-teaser-cover-link');
      link.href = item.lienYoutube;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', 'Voir le teaser sur YouTube');
      link.appendChild(buildImage(item));
      media.appendChild(link);
    } else {
      media.appendChild(buildImage(item));
      media.appendChild(buildBadge('Bientôt disponible', false));
    }

    var text = el('div', 'ep-teaser-text');
    text.appendChild(el('span', 'ep-teaser-kicker', 'Le teaser'));
    text.appendChild(el('h3', 'ep-teaser-title', item.titre));
    text.appendChild(el('p', 'ep-teaser-desc', item.description));
    if (id) {
      var note = el('p', 'ep-teaser-note', 'En lançant la vidéo, tu acceptes que YouTube reçoive des données sur ton appareil. ');
      var plus = el('a', null, 'En savoir plus');
      plus.href = 'confidentialite.html';
      note.appendChild(plus);
      text.appendChild(note);
    }

    block.appendChild(media);
    block.appendChild(text);
    return block;
  }

  function renderCard(item) {
    var available = isAvailable(item);
    var card = el('article', 'episode-card ' + (available ? 'is-available' : 'is-soon'));
    card.id = 'ep-' + item.numero;

    var wrap = el('div', 'episode-img-wrap');
    wrap.appendChild(buildImage(item));
    wrap.appendChild(buildBadge('Épisode ' + item.numero + ' · ' + (available ? 'Disponible' : 'Bientôt'), available));

    var body = el('div', 'episode-body');
    body.appendChild(el('h3', null, item.titre));
    body.appendChild(el('p', null, item.description));

    if (available && item.lienYoutube) {
      var link = el('a', 'episode-link');
      link.href = item.lienYoutube;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', 'Voir l\u2019épisode ' + item.numero + ' : ' + item.titre + ' sur YouTube');
      link.appendChild(document.createTextNode('Voir l\u2019épisode '));
      var arrow = el('span', 'episode-link-arrow', '→');
      arrow.setAttribute('aria-hidden', 'true');
      link.appendChild(arrow);
      body.appendChild(link);
    }

    card.appendChild(wrap);
    card.appendChild(body);
    return card;
  }

  // JSON-LD : uniquement les vidéos au statut "disponible" (avec lien YouTube).
  function injectJsonLd(items) {
    var published = items.filter(function (i) { return isAvailable(i) && i.lienYoutube; });
    if (!published.length) return;

    var canonical = document.querySelector('link[rel="canonical"]');
    var base = canonical ? canonical.href : location.origin + '/';
    var videos = published.map(function (i) {
      var id = youtubeId(i.lienYoutube);
      var video = {
        '@type': 'VideoObject',
        name: i.type === 'teaser' ? 'Teaser : ' + i.titre : 'Épisode ' + i.numero + ' : ' + i.titre,
        description: i.description,
        url: i.lienYoutube,
        inLanguage: 'fr',
        isPartOf: { '@type': 'VideoSeries', name: 'Amandine Découvre le Congo' }
      };
      if (i.image) video.thumbnailUrl = [new URL(i.image, base).href];
      if (id) video.embedUrl = 'https://www.youtube-nocookie.com/embed/' + id;
      if (i.datePublication) video.uploadDate = i.datePublication;
      return video;
    });

    var script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': videos });
    document.head.appendChild(script);
  }

  function showError() {
    var msg = el('p', 'episodes-error');
    msg.appendChild(document.createTextNode('Les épisodes ne peuvent pas être affichés pour le moment. Retrouvez-les directement sur '));
    var a = el('a', null, 'notre chaîne YouTube');
    a.href = CHANNEL_URL;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    msg.appendChild(a);
    msg.appendChild(document.createTextNode('.'));
    gridHost.appendChild(msg);
  }

  fetch(DATA_URL)
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(function (items) {
      var teaser = items.filter(function (i) { return i.type === 'teaser'; })[0];
      var episodes = items
        .filter(function (i) { return i.type === 'episode'; })
        .sort(function (a, b) { return a.numero - b.numero; });

      if (teaser) teaserHost.appendChild(renderTeaser(teaser));
      episodes.forEach(function (ep) { gridHost.appendChild(renderCard(ep)); });
      injectJsonLd(items);
    })
    .catch(showError);
})();
