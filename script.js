(function () {
  'use strict';

  function get(id) { return document.getElementById(id); }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function setText(id, value) {
    var e = get(id);
    if (e) e.textContent = value == null ? '' : value;
  }

  function show(id, ok) {
    var e = get(id);
    if (e) e.hidden = !ok;
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function waLink(wa, text) {
    return 'https://wa.me/' + wa + (text ? '?text=' + encodeURIComponent(text) : '');
  }

  function telLink(tel) {
    var d = String(tel).replace(/\D/g, '');
    if (d.length === 10 || d.length === 11) d = '55' + d;
    return 'tel:+' + d;
  }

  function fmtNota(n) {
    return String(n).replace('.', ',');
  }

  function applyTheme(data) {
    var accent = (data.tema && data.tema.accent) || '#e63329';
    var root = document.documentElement;
    root.style.setProperty('--accent', accent);
    // texto sobre o acento: preto se o acento for claro, branco se for escuro
    var m = /^#?([0-9a-f]{6})$/i.exec(accent);
    if (m) {
      var r = parseInt(m[1].slice(0, 2), 16) / 255;
      var g = parseInt(m[1].slice(2, 4), 16) / 255;
      var b = parseInt(m[1].slice(4, 6), 16) / 255;
      var lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      root.style.setProperty('--on-accent', lum > 0.45 ? '#101010' : '#ffffff');
    }
  }

  function parseShowDate(sh) {
    if (!sh || !sh.data) return null;
    var p = String(sh.data).split('/');
    if (p.length < 2) return null;
    var d = parseInt(p[0], 10), m = parseInt(p[1], 10) - 1;
    var y = p.length >= 3 ? parseInt(p[2], 10) : new Date().getFullYear();
    if (isNaN(d) || isNaN(m) || isNaN(y)) return null;
    var dt = new Date(y, m, d);
    if (dt.getMonth() !== m || dt.getDate() !== d) return null;
    return dt;
  }

  // Próximo show com data futura; sem show futuro, não mostra destaque (não anuncia show passado como "na agenda").
  function nextUpcomingShow(shows) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var best = null, bestDate = null;
    shows.forEach(function (sh) {
      var dt = parseShowDate(sh);
      if (!dt || dt < today) return;
      if (!bestDate || dt < bestDate) { best = sh; bestDate = dt; }
    });
    return best;
  }

  function showDate(sh) {
    return [sh.dia_semana, sh.data, sh.hora].filter(Boolean).join(' · ');
  }

  function reservaText(sh) {
    var t = 'Olá! Quero reservar mesa para o show de ' + (sh.banda || '');
    if (sh.data) t += ' em ' + sh.data;
    return t;
  }

  var params = new URLSearchParams(window.location.search);
  var slug = params.get('casa');
  var currentWa = null; // whatsapp da casa carregada (null = sem whatsapp)

  if (!slug) {
    document.title = '';
    document.body.style.display = 'none';
    return;
  }

  fetch('./data/' + encodeURIComponent(slug) + '.json')
    .then(function (r) { if (!r.ok) throw new Error('not found'); return r.json(); })
    .then(render)
    .catch(function () {
      document.title = '';
      document.body.style.display = 'none';
    });

  function render(data) {
    applyTheme(data);
    document.title = data.titulo_pagina || data.nome || '';
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', data.descricao || '');

    var ig = data.instagram;
    var wa = data.whatsapp;
    currentWa = wa || null;

    /* ----- Nav ----- */
    setText('nav-nome', data.nome || '');
    show('nav-whatsapp', !!wa);
    if (wa) get('nav-whatsapp').href = waLink(wa);

    /* ----- Hero ----- */
    var heroBg = get('hero-bg');
    if (heroBg && data.foto_salao) heroBg.style.backgroundImage = "url('" + data.foto_salao + "')";
    setText('hero-eyebrow', data.eyebrow || '');
    var titleEl = get('hero-title');
    if (titleEl) titleEl.innerHTML = (data.titulo_linhas || [data.nome || '']).map(escapeHtml).join('<br />');
    setText('hero-tagline', data.tagline || '');

    var rating = get('hero-rating');
    if (rating) {
      if (data.avaliacao && data.avaliacao.nota) {
        rating.innerHTML = '<span class="stars">★★★★★</span><span>★ ' + escapeHtml(fmtNota(data.avaliacao.nota)) + '</span>' +
          (data.avaliacao.total ? '<span class="total">' + escapeHtml(data.avaliacao.total) + '</span>' : '');
        rating.hidden = false;
      } else rating.hidden = true;
    }

    var next = get('hero-next');
    var firstShow = nextUpcomingShow(data.shows || []);
    if (next) {
      if (firstShow) {
        next.innerHTML = 'Na agenda: <strong>' + escapeHtml(firstShow.banda || '') + '</strong> · ' + escapeHtml(showDate(firstShow));
        next.hidden = false;
      } else next.hidden = true;
    }

    show('cta-whatsapp-hero', !!wa);
    if (wa) get('cta-whatsapp-hero').href = waLink(wa);

    /* ----- Agenda ----- */
    var shows = data.shows || [];
    var list = get('agenda-list');
    if (list) {
      list.innerHTML = '';
      shows.forEach(function (sh) {
        var card = el('article', 'show-card reveal');
        card.setAttribute('role', 'listitem');
        card.setAttribute('tabindex', '0');
        card.setAttribute('aria-label', (sh.banda || '') + ' — ' + showDate(sh));

        var dateDiv = el('div', 'show-card__date');
        if (sh.dia_semana) dateDiv.appendChild(el('span', 'show-card__weekday', sh.dia_semana));
        if (sh.data) {
          var dayNum = String(sh.data).split('/')[0];
          dateDiv.appendChild(el('span', 'show-card__day', dayNum));
        }
        if (sh.hora) dateDiv.appendChild(el('span', 'show-card__time', sh.hora));
        card.appendChild(dateDiv);

        var info = el('div', 'show-card__info');
        info.appendChild(el('h3', 'show-card__band', sh.banda || ''));
        if (sh.genero) info.appendChild(el('span', 'show-card__genre', sh.genero));
        if (sh.descricao) info.appendChild(el('p', 'show-card__desc', sh.descricao));
        if (wa) info.appendChild(el('span', 'show-card__cta', 'Reservar mesa →'));
        card.appendChild(info);

        card.addEventListener('click', function () { openModal(sh); });
        card.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openModal(sh); }
        });
        list.appendChild(card);
      });
    }
    show('agenda', shows.length > 0);

    /* ----- A Casa ----- */
    setText('sobre-tagline', data.tagline || '');
    var bio = get('bio-highlight');
    if (bio) {
      if (data.citacao) { bio.textContent = '"' + data.citacao + '"'; bio.hidden = false; }
      else bio.hidden = true;
    }
    setText('sobre-texto', data.sobre_texto || '');

    var facts = get('facts');
    if (facts) {
      facts.innerHTML = '';
      if (data.horarios && data.horarios.length) {
        var row = el('div'); row.appendChild(el('dt', null, 'Horários'));
        var dd = el('dd'); var ul = el('ul');
        data.horarios.forEach(function (h) { ul.appendChild(el('li', null, h)); });
        dd.appendChild(ul); row.appendChild(dd); facts.appendChild(row);
      }
      if (data.telefone) {
        var r2 = el('div'); r2.appendChild(el('dt', null, 'Telefone'));
        var d2 = el('dd'); var a2 = el('a', null, data.telefone);
        a2.href = telLink(data.telefone); d2.appendChild(a2); r2.appendChild(d2); facts.appendChild(r2);
      }
      if (data.endereco) {
        var r3 = el('div'); r3.appendChild(el('dt', null, 'Endereço'));
        r3.appendChild(el('dd', null, data.endereco)); facts.appendChild(r3);
      }
      if (ig) {
        var r4 = el('div'); r4.appendChild(el('dt', null, 'Instagram'));
        var d4 = el('dd'); var a4 = el('a', null, '@' + ig + (data.seguidores ? ' · ' + data.seguidores + ' seguidores' : ''));
        a4.href = 'https://www.instagram.com/' + encodeURIComponent(ig);
        a4.target = '_blank'; a4.rel = 'noopener noreferrer';
        d4.appendChild(a4); r4.appendChild(d4); facts.appendChild(r4);
      }
    }

    var house = get('house-photo');
    if (house) {
      if (data.foto_salao) {
        get('house-photo-img').src = data.foto_salao;
        get('house-photo-img').alt = 'Salão do ' + (data.nome || '');
        house.hidden = false;
      } else house.hidden = true;
    }
    var stage = get('stage-photo');
    if (stage) {
      if (data.foto_palco) {
        get('stage-photo-img').src = data.foto_palco;
        get('stage-photo-img').alt = 'Palco do ' + (data.nome || '');
        stage.hidden = false;
      } else stage.hidden = true;
    }

    /* ----- Galeria ----- */
    var gallery = get('gallery');
    var photos = [];
    if (data.foto_salao) photos.push({ src: data.foto_salao, alt: 'Salão do ' + (data.nome || ''), cap: 'Salão' });
    if (data.foto_palco) photos.push({ src: data.foto_palco, alt: 'Palco do ' + (data.nome || ''), cap: 'Palco' });
    if (gallery) {
      gallery.innerHTML = '';
      photos.forEach(function (p) {
        var fig = el('figure', 'photo reveal');
        var img = el('img'); img.src = p.src; img.alt = p.alt; img.loading = 'lazy';
        fig.appendChild(img);
        fig.appendChild(el('figcaption', null, p.cap));
        gallery.appendChild(fig);
      });
    }
    show('galeria', photos.length > 0);

    /* ----- Cardápio ----- */
    var menu = get('menu-list');
    var items = data.cardapio || [];
    if (menu) {
      menu.innerHTML = '';
      items.forEach(function (it) {
        var li = el('li', 'reveal');
        var text = el('div', 'menu__text');
        text.appendChild(el('span', 'menu__name', it.item || ''));
        if (it.descricao) text.appendChild(el('span', 'menu__desc', it.descricao));
        li.appendChild(text);
        li.appendChild(el('span', 'menu__dots'));
        if (it.preco) li.appendChild(el('span', 'menu__price', it.preco));
        menu.appendChild(li);
      });
    }
    show('cardapio', items.length > 0);

    /* ----- Depoimentos ----- */
    var quotes = get('quotes');
    var deps = data.depoimentos || [];
    if (quotes) {
      quotes.innerHTML = '';
      deps.forEach(function (d) {
        var card = el('blockquote', 'quote reveal');
        card.appendChild(el('div', 'quote__stars', '★★★★★'));
        card.appendChild(el('p', 'quote__text', d.texto || ''));
        card.appendChild(el('p', 'quote__author', '— ' + (d.autor || '')));
        quotes.appendChild(card);
      });
    }
    show('depoimentos', deps.length > 0);

    /* ----- Entrada ----- */
    var prices = get('prices');
    var precos = data.precos || [];
    if (prices) {
      prices.innerHTML = '';
      precos.forEach(function (pr) {
        var card = el('div', 'price-card reveal' + (pr.destaque ? ' price-card--highlight' : ''));
        card.appendChild(el('span', 'price-card__label', pr.rotulo || ''));
        card.appendChild(el('span', 'price-card__value', pr.valor || ''));
        if (pr.nota) card.appendChild(el('span', 'price-card__note', pr.nota));
        prices.appendChild(card);
      });
    }
    show('entrada', precos.length > 0);

    /* ----- Como chegar ----- */
    setText('endereco', data.endereco || '');
    var cf = get('chegar-facts');
    if (cf) {
      cf.innerHTML = '';
      if (data.horarios && data.horarios.length) {
        var cr = el('div'); cr.appendChild(el('dt', null, 'Horários'));
        var cd = el('dd'); var cul = el('ul');
        data.horarios.forEach(function (h) { cul.appendChild(el('li', null, h)); });
        cd.appendChild(cul); cr.appendChild(cd); cf.appendChild(cr);
      }
      if (data.telefone) {
        var cr2 = el('div'); cr2.appendChild(el('dt', null, 'Telefone'));
        var cd2 = el('dd'); var ca2 = el('a', null, data.telefone);
        ca2.href = telLink(data.telefone); cd2.appendChild(ca2); cr2.appendChild(cd2); cf.appendChild(cr2);
      }
      if (wa) {
        var cr3 = el('div'); cr3.appendChild(el('dt', null, 'WhatsApp'));
        var cd3 = el('dd'); var ca3 = el('a', null, data.whatsapp_rotulo || data.telefone || 'Chamar no WhatsApp');
        ca3.href = waLink(wa); ca3.target = '_blank'; ca3.rel = 'noopener noreferrer';
        cd3.appendChild(ca3); cr3.appendChild(cd3); cf.appendChild(cr3);
      }
    }
    show('maps-link', !!data.maps_link);
    if (data.maps_link) get('maps-link').href = data.maps_link;
    show('chegar-whatsapp', !!wa);
    if (wa) get('chegar-whatsapp').href = waLink(wa);

    /* ----- Footer ----- */
    setText('footer-nome', data.nome || '');
    setText('footer-addr', data.endereco || '');
    setText('footer-horas', (data.horarios || []).join(' · '));
    var fig = get('footer-instagram');
    if (fig) {
      if (ig) {
        fig.href = 'https://www.instagram.com/' + encodeURIComponent(ig);
        setText('footer-instagram-handle', '@' + ig + (data.seguidores ? ' · ' + data.seguidores : ''));
        fig.hidden = false;
      } else fig.hidden = true;
    }

    /* ----- Esconde links da nav cujas seções não existem ----- */
    document.querySelectorAll('.nav__links a[data-section]').forEach(function (a) {
      var sec = get(a.getAttribute('data-section'));
      a.hidden = !!(sec && sec.hidden);
    });

    document.body.classList.remove('is-loading');
    initReveal();
  }

  /* ----- Modal ----- */
  var modal = get('show-modal');
  var lastFocus = null;

  function openModal(sh) {
    if (!modal) return;
    lastFocus = document.activeElement;
    setText('modal-date', showDate(sh));
    setText('modal-band', sh.banda || '');
    var genre = get('modal-genre');
    if (genre) {
      if (sh.genero) { genre.innerHTML = '<span class="show-card__genre">' + escapeHtml(sh.genero) + '</span>'; genre.hidden = false; }
      else genre.hidden = true;
    }
    var desc = get('modal-desc');
    if (desc) {
      if (sh.descricao) { desc.textContent = sh.descricao; desc.hidden = false; }
      else desc.hidden = true;
    }
    var price = get('modal-price');
    if (price) {
      if (sh.preco) { price.textContent = sh.preco; price.hidden = false; }
      else price.hidden = true;
    }
    var waBtn = get('modal-whatsapp');
    if (waBtn) {
      if (currentWa) {
        waBtn.href = waLink(currentWa, reservaText(sh));
        waBtn.hidden = false;
      } else waBtn.hidden = true;
    }
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    var close = get('modal-close');
    if (close) close.focus();
  }

  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  var closeBtn = get('modal-close');
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (modal) {
    modal.addEventListener('click', function (ev) {
      if (ev.target === modal) closeModal();
    });
  }
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && modal && !modal.hidden) closeModal();
  });

  /* ----- Menu mobile ----- */
  var toggle = get('nav-toggle');
  var links = get('nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.addEventListener('click', function (ev) {
      if (ev.target.tagName === 'A') {
        links.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ----- Reveal ----- */
  function initReveal() {
    var els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (e) { e.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.1 });
    els.forEach(function (e) { io.observe(e); });
  }
})();
