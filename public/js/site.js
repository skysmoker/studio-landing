// Studio Landing — публичный скрипт (меню, появление блоков, валидация формы)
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

  // Клиентская валидация формы
  var form = document.getElementById('lead-form');
  if (!form) return;

  function showError(input, msg) {
    var slot = form.querySelector('[data-error-for="' + input.name + '"]');
    if (slot) slot.textContent = msg || '';
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (msg) input.setAttribute('aria-describedby', 'err-' + input.name);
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
