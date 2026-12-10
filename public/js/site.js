// Studio Landing — публичный скрипт (меню, слайдшоу, появление блоков, валидация формы)
(function () {
  document.documentElement.classList.add('js');
  document.body.classList.add('js');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Мобильное меню: открытие/закрытие, Esc, клик вне, блокировка скролла
  // фона и удержание фокуса внутри меню, пока оно открыто.
  var toggle = document.querySelector('.nav-toggle');
  var mobileNav = document.getElementById('mobile-nav');
  if (toggle && mobileNav) {
    var isOpen = function () { return toggle.getAttribute('aria-expanded') === 'true'; };

    var setOpen = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      mobileNav.hidden = !open;
      document.body.classList.toggle('nav-open', open);
      if (open) {
        var first = mobileNav.querySelector('a');
        if (first) first.focus();
      }
    };

    toggle.addEventListener('click', function () { setOpen(!isOpen()); });

    mobileNav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { setOpen(false); });
    });

    document.addEventListener('keydown', function (e) {
      if (!isOpen()) return;
      if (e.key === 'Escape') {
        setOpen(false);
        toggle.focus();
        return;
      }
      if (e.key !== 'Tab') return;
      // фокус ходит по кругу: кнопка-бургер и ссылки меню
      var items = [toggle].concat(Array.prototype.slice.call(mobileNav.querySelectorAll('a')));
      var i = items.indexOf(document.activeElement);
      if (i === -1) return;
      e.preventDefault();
      var next = e.shiftKey ? (i - 1 + items.length) % items.length : (i + 1) % items.length;
      items[next].focus();
    });

    document.addEventListener('click', function (e) {
      if (!isOpen()) return;
      if (mobileNav.contains(e.target) || toggle.contains(e.target)) return;
      setOpen(false);
    });
  }

  // Появление блоков при прокрутке
  var revealEls = document.querySelectorAll('.reveal');
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  // Hero-слайдшоу
  var showcase = document.querySelector('[data-slideshow]');
  if (showcase) {
    var slides = showcase.querySelectorAll('[data-slide]');
    var dots = showcase.querySelectorAll('[data-dot]');
    var urlBar = showcase.querySelector('[data-showcase-url]');
    var urls = ['studio — сайт · главная', 'studio — приложение · рабочая область', 'studio — бот · заказы'];
    var index = 0;
    var timer = null;

    function show(i) {
      index = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('is-active', k === index); });
      dots.forEach(function (d, k) {
        d.classList.toggle('is-active', k === index);
        d.setAttribute('aria-selected', k === index ? 'true' : 'false');
      });
      if (urlBar) urlBar.textContent = urls[index] || '';
    }
    function start() {
      if (reduceMotion || timer) return;
      timer = setInterval(function () { show(index + 1); }, 5000);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }

    dots.forEach(function (d, k) {
      d.addEventListener('click', function () { show(k); stop(); start(); });
    });
    showcase.addEventListener('mouseenter', stop);
    showcase.addEventListener('mouseleave', start);
    showcase.addEventListener('focusin', stop);
    showcase.addEventListener('focusout', start);
    show(0);
    start();
  }

  // Клиентская валидация формы
  var form = document.getElementById('lead-form');
  if (!form) return;

  function showError(input, msg) {
    var slot = form.querySelector('[data-error-for="' + input.name + '"]');
    if (slot) slot.textContent = msg || '';
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }

  form.addEventListener('submit', function (e) {
    var name = form.elements.namedItem('name');
    var contact = form.elements.namedItem('contact');
    var consent = form.elements.namedItem('consent');
    var valid = true;

    if (!name.value.trim() || name.value.trim().length < 2) {
      showError(name, 'Укажите имя.');
      valid = false;
    } else showError(name, '');

    if (!contact.value.trim() || contact.value.trim().length < 3) {
      showError(contact, 'Укажите e-mail или телефон.');
      valid = false;
    } else showError(contact, '');

    if (consent && !consent.checked) {
      showError(consent, 'Подтвердите согласие на обработку данных.');
      valid = false;
    } else if (consent) showError(consent, '');

    if (!valid) {
      e.preventDefault();
      var firstInvalid = form.querySelector('[aria-invalid="true"]');
      if (firstInvalid) firstInvalid.focus();
    }
  });
})();
