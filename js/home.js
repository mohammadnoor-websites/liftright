/* Home page: symptom troubleshooter, scroll-reveal, hero parallax. */
(function () {
  var symptoms = [
  {
    "name": "Won't open",
    "cause": "A broken spring or a failed opener is the most common culprit.",
    "note": "If the door feels unusually heavy, stop trying to lift it.",
    "price": "$129"
  },
  {
    "name": "Won't close",
    "cause": "Misaligned safety sensors or an obstructed track may be stopping the door.",
    "note": "Keep people and pets clear of a door that will not stay closed.",
    "price": "$89"
  },
  {
    "name": "Loud grinding",
    "cause": "Worn rollers, dry hinges, or a strained opener can make a racket.",
    "note": "Stop using the door if the noise is sudden or severe.",
    "price": "$89"
  },
  {
    "name": "Off track",
    "cause": "A cable issue or impact may have pulled the rollers out of alignment.",
    "note": "Do not force or operate an off-track door. It can fall without warning.",
    "price": "$149"
  },
  {
    "name": "Opener clicks",
    "cause": "A stripped gear, power issue, or broken spring can leave the opener clicking.",
    "note": "Never pull on a loose cable or attempt a spring adjustment.",
    "price": "$109"
  },
  {
    "name": "Spring snapped",
    "cause": "Torsion or extension springs carry extreme tension and need professional replacement.",
    "note": "Keep clear. Never try to fix garage door springs yourself.",
    "price": "$189"
  }
];

  var chips = document.querySelectorAll('.symptom-chip');
  var price = document.getElementById('diagnosis-price');
  var cause = document.getElementById('diagnosis-cause');
  var note = document.getElementById('diagnosis-note');
  var link = document.getElementById('diagnosis-link');

  function select(i) {
    chips.forEach(function (chip, n) {
      chip.classList.toggle('selected', n === i);
      chip.setAttribute('aria-pressed', String(n === i));
    });
    price.textContent = symptoms[i].price;
    cause.textContent = symptoms[i].cause;
    note.textContent = symptoms[i].note;
    link.setAttribute('href', 'book-service.html?symptom=' + encodeURIComponent(symptoms[i].name));
  }
  chips.forEach(function (chip, i) { chip.addEventListener('click', function () { select(i); }); });

  var nodes = document.querySelectorAll('[data-reveal]');
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) { entry.target.classList.add('revealed'); observer.unobserve(entry.target); }
    });
  }, { threshold: 0.12 });
  nodes.forEach(function (node) { observer.observe(node); });

  // Hero parallax: one write per frame, only on the hero photo, and nothing once it has reached its limit.
  var heroPhoto = document.querySelector('.hero-photo');
  var shift = -1;
  var ticking = false;
  function updateShift() {
    ticking = false;
    var next = Math.min(window.scrollY * 0.08, 38);
    if (next !== shift) {
      shift = next;
      heroPhoto.style.setProperty('--hero-shift', next + 'px');
    }
  }
  if (heroPhoto) {
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(updateShift); }
    }, { passive: true });
  }
})();
