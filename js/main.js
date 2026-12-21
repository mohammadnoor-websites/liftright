/* Shared behaviour: mobile navigation toggle + footer year. */
(function () {
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.querySelector('.main-nav');
  if (toggle && nav) {
    var open = false;
    var set = function (value) {
      open = value;
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      toggle.innerHTML = icon(open ? 'x' : 'menu');
    };
    toggle.addEventListener('click', function () { set(!open); });
    nav.querySelectorAll('a:not(.mobile-nav-cta)').forEach(function (a) {
      a.addEventListener('click', function () { set(false); });
    });
  }
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
