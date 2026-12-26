(function () {
  'use strict';

  // 1. Telegram deeplink (tg://resolve + 1.2s fallback, 0 авто-редиректов)
  document.addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('[data-tg-resolve]') : null;
    if (!btn) return;
    var tgUri = btn.getAttribute('data-tg-resolve') || '';
    var fbUrl = btn.getAttribute('data-tg-fallback') || btn.getAttribute('href') || '';
    if (!tgUri) return;
    ev.preventDefault();
    var left = false;
    function onHide() { left = true; cleanup(); }
    function cleanup() {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onHide);
      window.removeEventListener('blur', onHide);
    }
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onHide);
    window.addEventListener('blur', onHide);
    try { window.location.href = tgUri; } catch (e) {}
    window.setTimeout(function () {
      cleanup();
      if (!left && fbUrl) {
        window.open(fbUrl, '_blank', 'noopener,noreferrer');
      }
    }, 1200);
  });

  // 2. Интерактивный локальный мини-чекер доступности сервисов (0 внешних запросов)
  var ADVICE = {
    youtube: {
      proto: 'VLESS Reality (TCP + TLS 1.3)',
      node: 'Хельсинки или Стокгольм (пинг 35-48 мс)',
      tip: 'Для плавного потока 1080p/4K отключите параллельные прокси-расширения и включите защищенный DNS поверх HTTPS.'
    },
    telegram: {
      proto: 'VLESS Reality или MTProto для чатов',
      node: 'Хельсинки или Франкфурт (пинг 38-52 мс)',
      tip: 'Для голосовых звонков используйте системный туннель вместо прокси внутри мессенджера и снимите жесткое энергосбережение.'
    },
    discord: {
      proto: 'VLESS Reality (полный системный туннель)',
      node: 'Франкфурт или Варшава (пинг 40-55 мс)',
      tip: 'Синхронизируйте системные часы, очистите кэш клиента и включите пересылку голосовых пакетов через активный профиль.'
    },
    instagram: {
      proto: 'VLESS Reality (TCP 443)',
      node: 'Стокгольм или Амстердам (пинг 42-56 мс)',
      tip: 'При зависании сторис переподключитесь после смены Wi-Fi на LTE и перезапустите приложение из памяти телефона.'
    },
    games: {
      proto: 'VLESS Reality + резерв WireGuard (UDP)',
      node: 'Ближайший европейский узел (пинг 32-46 мс)',
      tip: 'Зафиксируйте MTU 1400-1420, отключите фоновые загрузки и используйте Wi-Fi 5 ГГц или проводное подключение.'
    }
  };
  var NET_NOTE = {
    wifi: 'В домашнем Wi-Fi проверьте DNS на роутере и временно отключите IPv6 при потере пакетов.',
    lte: 'В мобильной сети LTE/5G держите активным TCP-стек VLESS Reality и включите автопереподключение.',
    pub: 'В публичном Wi-Fi обязательно используйте полный системный туннель с шифрованием TLS 1.3.'
  };
  var DEV_NOTE = {
    mobile: 'На смартфоне уберите клиент из списка ограничений батареи, чтобы соединение не засыпало.',
    desktop: 'На ПК закройте сторонние сетевые утилиты и проверьте, что активен только один виртуальный адаптер.',
    router: 'На роутере настройте список исключений для локальных банковских и госсервисов.'
  };

  var checkers = document.querySelectorAll('[data-gh-checker]');
  for (var i = 0; i < checkers.length; i++) {
    (function (box) {
      var btn = box.querySelector('[data-chk-run]');
      var out = box.querySelector('[data-chk-out]');
      var selSvc = box.querySelector('[data-chk-svc]');
      var selNet = box.querySelector('[data-chk-net]');
      var selDev = box.querySelector('[data-chk-dev]');
      if (!btn || !out) return;
      function runCheck() {
        var svc = selSvc ? selSvc.value : 'youtube';
        var net = selNet ? selNet.value : 'wifi';
        var dev = selDev ? selDev.value : 'mobile';
        var a = ADVICE[svc] || ADVICE.youtube;
        out.innerHTML =
          '<div><strong>Рекомендуемый протокол:</strong> ' + a.proto + '</div>' +
          '<div><strong>Оптимальный узел:</strong> ' + a.node + '</div>' +
          '<div><strong>Действие:</strong> ' + a.tip + ' ' + (NET_NOTE[net] || '') + ' ' + (DEV_NOTE[dev] || '') + '</div>';
        out.classList.add('is-open');
      }
      btn.addEventListener('click', runCheck);
    })(checkers[i]);
  }

  // 3. Фильтр категорий и поиск по каталогу статей на главной (с синхронизацией URL ?cat=)
  var grid = document.querySelector('[data-catalog-grid]');
  if (grid) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll('[data-art-card]'));
    var catBtns = Array.prototype.slice.call(document.querySelectorAll('[data-cat-filter]'));
    var searchInp = document.querySelector('[data-catalog-search]');
    var counterEl = document.querySelector('[data-catalog-count]');
    var activeCat = 'all';

    try {
      var qp = new URLSearchParams(window.location.search);
      var initCat = qp.get('cat');
      if (initCat) activeCat = initCat;
    } catch (e) {}

    function applyFilter(updateUrl) {
      var q = searchInp ? String(searchInp.value || '').trim().toLowerCase() : '';
      var visible = 0;
      for (var c = 0; c < cards.length; c++) {
        var card = cards[c];
        var ck = card.getAttribute('data-cat') || '';
        var title = (card.getAttribute('data-title') || '').toLowerCase();
        var matchCat = activeCat === 'all' || ck === activeCat;
        var matchQ = !q || title.indexOf(q) !== -1;
        var show = matchCat && matchQ;
        card.hidden = !show;
        if (show) visible++;
      }
      for (var b = 0; b < catBtns.length; b++) {
        var isOn = (catBtns[b].getAttribute('data-cat-filter') || '') === activeCat;
        catBtns[b].setAttribute('aria-pressed', isOn ? 'true' : 'false');
      }
      if (counterEl) {
        counterEl.textContent = 'Показано материалов: ' + visible + ' из ' + cards.length;
      }
      if (updateUrl && window.history && window.history.replaceState) {
        try {
          var url = new URL(window.location.href);
          if (activeCat === 'all') url.searchParams.delete('cat');
          else url.searchParams.set('cat', activeCat);
          window.history.replaceState(null, '', url.pathname + url.search + url.hash);
        } catch (e) {}
      }
    }

    for (var k = 0; k < catBtns.length; k++) {
      catBtns[k].addEventListener('click', function () {
        activeCat = this.getAttribute('data-cat-filter') || 'all';
        applyFilter(true);
      });
    }
    if (searchInp) {
      searchInp.addEventListener('input', function () { applyFilter(false); });
    }
    applyFilter(false);
  }
})();
