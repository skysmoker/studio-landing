// Studio Landing — публичный скрипт (меню, слайдшоу, слайдер, кнопка «наверх», валидация формы)
(function () {
  document.documentElement.classList.add('js');
  document.body.classList.add('js');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Мобильное меню
  var toggle = document.querySelector('.nav-toggle');
  var mobileNav = document.getElementById('mobile-nav');
  if (toggle && mobileNav) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      toggle.setAttribute('aria-label', open ? 'Открыть меню' : 'Закрыть меню');
      mobileNav.hidden = open;
    });
    mobileNav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Открыть меню');
        mobileNav.hidden = true;
      });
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
    var index = 0;
    var timer = null;

    function show(i) {
      index = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('is-active', k === index); });
      dots.forEach(function (d, k) {
        d.classList.toggle('is-active', k === index);
        d.setAttribute('aria-selected', k === index ? 'true' : 'false');
      });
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

  // Горизонтальный слайдер кейсов (по кругу: копии карточек дают бесшовную петлю)
  var slider = document.querySelector('[data-work-slider]');
  if (slider) {
    var cards = slider.querySelectorAll('.work-card');
    var half = cards.length / 2;

    function step() {
      var gap = parseFloat(getComputedStyle(slider).columnGap || getComputedStyle(slider).gap) || 16;
      return (cards[0] ? cards[0].getBoundingClientRect().width : 320) + gap;
    }
    function jumpTo(left) {
      var prev = slider.style.scrollBehavior;
      slider.style.scrollBehavior = 'auto';
      slider.scrollLeft = left;
      slider.style.scrollBehavior = prev || '';
    }
    // если позиция вышла за первую копию — перескакиваем на эквивалентную без анимации
    function normalize() {
      var loop = step() * half;
      if (slider.scrollLeft >= loop - 1) jumpTo(slider.scrollLeft - loop);
      else if (slider.scrollLeft <= 1) jumpTo(slider.scrollLeft + loop);
    }
    var go = function (dir) {
      slider.scrollBy({ left: dir * step(), behavior: 'auto' });
      normalize();
    };

    var prev = document.querySelector('[data-work-prev]');
    var next = document.querySelector('[data-work-next]');
    if (prev) prev.addEventListener('click', function () { go(-1); });
    if (next) next.addEventListener('click', function () { go(1); });

    // клавиатура
    slider.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    });

    // свайп мышью на десктопе
    var dragging = false, startX = 0, startLeft = 0;
    slider.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      dragging = true; startX = e.clientX; startLeft = slider.scrollLeft;
      slider.classList.add('is-dragging');
    });
    window.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      slider.scrollLeft = startLeft - (e.clientX - startX);
    });
    var endDrag = function () {
      if (!dragging) return;
      dragging = false;
      slider.classList.remove('is-dragging');
      normalize();
    };
    window.addEventListener('pointerup', endDrag);
    slider.addEventListener('pointerleave', endDrag);

    // старт с первой карточки и нормализация после прокрутки колесом/тапом
    jumpTo(0);
    slider.addEventListener('scroll', function () {
      var loop = step() * half;
      if (slider.scrollLeft >= loop - 1) jumpTo(slider.scrollLeft - loop);
      else if (slider.scrollLeft <= 1) jumpTo(slider.scrollLeft + loop);
    }, { passive: true });
  }

  // Кнопка «наверх»
  var toTop = document.querySelector('[data-to-top]');
  if (toTop) {
    var onScroll = function () {
      toTop.hidden = window.scrollY < 480;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    toTop.addEventListener('click', function () {
      // Без scroll-behavior: smooth: длинный плавный скролл со страницы ниже
      // последней секции останавливался на границе раздела «Контакты».
      var root = document.scrollingElement || document.documentElement;
      var prev = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      root.scrollTop = 0;
      window.scrollTo(0, 0);
      root.style.scrollBehavior = prev;
    });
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
    var valid = true;

    if (!name.value.trim() || name.value.trim().length < 2) {
      showError(name, 'Укажите имя.');
      valid = false;
    } else showError(name, '');

    if (!contact.value.trim() || contact.value.trim().length < 3) {
      showError(contact, 'Укажите e-mail или телефон.');
      valid = false;
    } else showError(contact, '');

    if (!valid) {
      e.preventDefault();
      var firstInvalid = form.querySelector('[aria-invalid="true"]');
      if (firstInvalid) firstInvalid.focus();
    }
  });
})();
