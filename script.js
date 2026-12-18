(function () {
  'use strict';

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function get(id) { return document.getElementById(id); }

  function setText(id, value) {
    var e = get(id);
    if (e) e.textContent = value == null ? '' : value;
  }

  var params = new URLSearchParams(window.location.search);
  var slug = params.get('casa') || 'kremlin';

  function render(data) {
    document.title = data.titulo_pagina || '';
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', data.descricao || '');

    setText('hero-eyebrow', data.eyebrow || '');
    var titleEl = get('hero-title');
    if (titleEl) titleEl.innerHTML = (data.titulo_linhas || []).map(escapeHtml).join('<br />');

    var citacao = data.citacao;
    var heroBio = get('hero-bio');
    if (heroBio) {
      if (citacao) { heroBio.textContent = '"' + citacao + '"'; heroBio.hidden = false; }
      else heroBio.hidden = true;
    }

    var ig = data.instagram;
    var igHero = get('cta-instagram');
    if (igHero) {
      if (ig) { igHero.href = 'https://www.instagram.com/' + encodeURIComponent(ig); igHero.hidden = false; }
      else igHero.hidden = true;
    }

    var wa = data.whatsapp;
    var waHero = get('cta-whatsapp-hero');
    if (waHero) {
      if (wa) { waHero.href = 'https://wa.me/' + wa; waHero.hidden = false; }
      else waHero.hidden = true;
    }

    setText('sobre-tagline', data.tagline || '');
    var house = get('house-photo');
    if (house) {
      if (data.foto_salao) {
        get('house-photo-img').src = data.foto_salao;
        get('house-photo-img').alt = 'Salão do ' + (data.nome || '');
        house.hidden = false;
      } else house.hidden = true;
    }
    var bio = get('bio-highlight');
    if (bio) {
      if (citacao) { bio.textContent = '"' + citacao + '"'; bio.hidden = false; }
      else bio.hidden = true;
    }
    setText('sobre-texto', data.sobre_texto || '');

    var list = get('agenda-list');
    if (list) {
      list.innerHTML = '';
      (data.shows || []).forEach(function (sh) {
        var li = document.createElement('li');
        li.className = 'show-card';
        var dateDiv = document.createElement('div');
        dateDiv.className = 'show-card__date';
        if (sh.dia_semana) { var w = document.createElement('span'); w.className = 'show-card__weekday'; w.textContent = sh.dia_semana; dateDiv.appendChild(w); }
        if (sh.data) { var d = document.createElement('span'); d.className = 'show-card__day'; d.textContent = sh.data; dateDiv.appendChild(d); }
        if (sh.hora) { var t = document.createElement('span'); t.className = 'show-card__time'; t.textContent = sh.hora; dateDiv.appendChild(t); }
        var infoDiv = document.createElement('div');
        infoDiv.className = 'show-card__info';
        var h3 = document.createElement('h3');
        h3.className = 'show-card__band';
        h3.textContent = sh.banda || '';
        infoDiv.appendChild(h3);
        if (sh.descricao) { var p = document.createElement('p'); p.className = 'show-card__tribute'; p.textContent = sh.descricao; infoDiv.appendChild(p); }
        li.appendChild(dateDiv);
        li.appendChild(infoDiv);
        list.appendChild(li);
      });
    }

    var stage = get('stage-photo');
    if (stage) {
      if (data.foto_palco) {
        get('stage-photo-img').src = data.foto_palco;
        get('stage-photo-img').alt = 'Palco do ' + (data.nome || '');
        stage.hidden = false;
      } else stage.hidden = true;
    }

    var prices = get('prices');
    if (prices) {
      prices.innerHTML = '';
      (data.precos || []).forEach(function (pr) {
        var card = document.createElement('div');
        card.className = 'price-card' + (pr.destaque ? ' price-card--highlight' : '');
        var label = document.createElement('span'); label.className = 'price-card__label'; label.textContent = pr.rotulo || ''; card.appendChild(label);
        var val = document.createElement('span'); val.className = 'price-card__value'; val.textContent = pr.valor || ''; card.appendChild(val);
        if (pr.nota) { var note = document.createElement('span'); note.className = 'price-card__note'; note.textContent = pr.nota; card.appendChild(note); }
        prices.appendChild(card);
      });
    }

    setText('endereco', data.endereco || '');
    var mapWrap = get('map-wrap');
    if (mapWrap) {
      if (data.endereco) {
        get('map-iframe').src = 'https://www.google.com/maps?q=' + encodeURIComponent(data.endereco) + '&output=embed';
        get('map-iframe').title = 'Mapa do ' + (data.nome || '');
        mapWrap.hidden = false;
      } else mapWrap.hidden = true;
    }
    var mapActions = get('map-actions');
    if (mapActions) {
      if (data.maps_link) { get('maps-link').href = data.maps_link; mapActions.hidden = false; }
      else mapActions.hidden = true;
    }

    setText('footer-nome', data.nome || '');
    setText('footer-addr', data.endereco || '');
    var fig = get('footer-instagram');
    if (fig) {
      if (ig) { fig.href = 'https://www.instagram.com/' + encodeURIComponent(ig); get('footer-instagram-handle').textContent = '@' + ig; fig.hidden = false; }
      else fig.hidden = true;
    }
    var fw = get('footer-whatsapp');
    if (fw) {
      if (wa) { fw.href = 'https://wa.me/' + wa; fw.hidden = false; }
      else fw.hidden = true;
    }
    setText('footer-copy', '© ' + (data.nome || ''));

    reveal();
  }

  function reveal() {
    var els = document.querySelectorAll('.show-card, .feature, .price-card');
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    els.forEach(function (el) { el.classList.add('reveal'); io.observe(el); });
  }

  function load() {
    fetch('./data/' + encodeURIComponent(slug) + '.json')
      .then(function (r) { if (!r.ok) throw new Error('not found'); return r.json(); })
      .then(render)
      .catch(function () {
        if (slug !== 'kremlin') { slug = 'kremlin'; load(); }
        else { document.getElementById('hero-title').textContent = 'Não foi possível carregar os dados desta casa'; }
      });
  }

  load();
})();
