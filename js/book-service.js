/* Book service page: day + time picker, details form, confirmation. */
(function () {
  var root = document.getElementById('booking-root');
  var params = new URLSearchParams(window.location.search);
  var initial = params.get('symptom') || params.get('door') || '';
  var isQuote = params.get('type') === 'quote' || Boolean(params.get('door'));

  var days = [0, 1, 2].map(function (offset) {
    var date = new Date();
    date.setDate(date.getDate() + offset);
    return {
      name: offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : date.toLocaleDateString('en-US', { weekday: 'long' }),
      date: date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
    };
  });
  var times = ['8–10 am', '10 am–12 pm', '12–2 pm', '2–4 pm', '4–6 pm', '6–8 pm'];
  var slots = [times, times, times];
  var taken = [['8–10 am', '4–6 pm'], ['10 am–12 pm'], ['12–2 pm', '6–8 pm']];
  var services = ['Won’t open', 'Won’t close', 'Loud grinding', 'Off track', 'Opener clicks', 'Spring snapped', 'New garage door quote', 'Other'];

  var day = 0;
  var slot = '';
  var TEL = 'tel:+15555631188';

  var headingHtml =
    '<section class="booking-heading"><div class="wrap"><a class="back-link" href="index.html">' + icon('arrow-left', 15) + ' Back to home</a>' +
    '<div class="eyebrow">' + (isQuote ? 'NEW DOOR CONSULTATION' : 'SAME-DAY SERVICE · FAIRVIEW') + '</div>' +
    '<h1>' + (isQuote ? 'Let\'s find your<br><span>new front view.</span>' : 'Let\'s get your door<br><span>back on track.</span>') + '</h1>' +
    '<p>' + (isQuote ? 'Tell us a little about your project. A local door specialist will be in touch.' : 'Choose a time that works. We’ll confirm your appointment by phone.') + '</p></div></section>';

  var formHtml =
    '<section class="booking-content wrap"><div class="booking-form-column">' +
    '<div class="booking-step"><span class="step-label"><i>1</i> PICK A TIME</span><span class="step-aside">' + icon('clock-3', 14) + ' 2-hour arrival window</span></div>' +
    '<div class="day-picker" role="group" aria-label="Choose a day" id="day-picker"></div>' +
    '<div class="slot-grid" role="group" id="slot-grid"></div>' +
    '<p class="slot-hint"><span class="live-dot"></span> <span id="slot-hint"></span></p>' +
    '<form class="booking-form" id="booking-form">' +
    '<div class="booking-step"><span class="step-label"><i>2</i> YOUR DETAILS</span><span class="step-aside">We\'ll be quick.</span></div>' +
    '<label class="form-field"><span>Your name</span><input required name="name" placeholder="e.g. Jordan Lee" autocomplete="name"></label>' +
    '<div class="form-row"><label class="form-field"><span>Phone number</span><input required name="phone" type="tel" placeholder="(555) 000-0000" autocomplete="tel"></label>' +
    '<label class="form-field"><span>ZIP code</span><input required name="zip" inputmode="numeric" pattern="[0-9]{5}" placeholder="5-digit ZIP" autocomplete="postal-code"></label></div>' +
    '<label class="form-field"><span>' + (isQuote ? 'What are you looking for?' : 'What is your door doing?') + '</span>' +
    '<select name="service" id="service"><option value="">Choose one (optional)</option>' +
    services.map(function (x) { return '<option value="' + x + '">' + x + '</option>'; }).join('') + '</select></label>' +
    '<label class="form-field"><span>Anything else we should know? <small>Optional</small></span><textarea name="notes" rows="3" placeholder="Tell us what happened…"></textarea></label>' +
    '<button class="button button-red submit-booking" type="submit" id="submit-booking" disabled></button>' +
    '<p class="form-privacy">' + icon('shield-check', 14) + ' No payment required. We confirm your price before any work.</p></form></div>' +
    '<aside class="booking-sidebar"><div class="sidebar-card urgent-card"><span class="sidebar-icon">' + icon('phone', 18) + '</span>' +
    '<div class="eyebrow">NEED HELP RIGHT NOW?</div><h2>Talk to a real person.</h2>' +
    '<p>We\'re here every day. If your car is trapped or your door feels unsafe, give us a call.</p>' +
    '<a class="button button-red sidebar-call" href="' + TEL + '">' + icon('phone', 16) + ' (555) 563-1188</a><small>Open daily, 7am–9pm</small></div>' +
    '<div class="sidebar-card area-card"><span class="sidebar-icon muted-icon">' + icon('map-pin', 18) + '</span>' +
    '<div class="eyebrow">LOCAL TO FAIRVIEW</div><h3>We\'re right around the corner.</h3>' +
    '<p>Fairview, North Fairview, Brookside, Cedar Park, Mill Creek and nearby neighborhoods.</p>' +
    '<a href="' + TEL + '" class="text-link">Check your area ' + icon('arrow-right', 14) + '</a></div>' +
    '<div class="sidebar-assurance"><span class="assurance-check">' + icon('check', 14) + '</span><span><strong>No surprise pricing.</strong><small>We\'ll explain the cost before we start.</small></span></div>' +
    '<div class="sidebar-assurance"><span class="assurance-check">' + icon('check', 14) + '</span><span><strong>Work backed for a year.</strong><small>Parts and labor, every repair.</small></span></div></aside></section>';

  var successHtml =
    '<section class="booking-content wrap"><div class="booking-success" role="status"><span class="success-icon">' + icon('check', 26) + '</span>' +
    '<div class="eyebrow">REQUEST READY</div><h2>You\'re in good hands.</h2>' +
    '<p>Your request is ready. This concept site doesn\'t send bookings anywhere, so call us to confirm a real appointment.</p>' +
    '<a href="' + TEL + '" class="button button-red button-large">' + icon('phone', 17) + ' Call us now <span>(555) 563-1188</span></a>' +
    '<a href="index.html" class="text-link">Back to home ' + icon('arrow-right', 15) + '</a></div></section>';

  root.innerHTML = headingHtml + formHtml;

  var dayPicker = document.getElementById('day-picker');
  var slotGrid = document.getElementById('slot-grid');
  var hint = document.getElementById('slot-hint');
  var submit = document.getElementById('submit-booking');
  var form = document.getElementById('booking-form');
  var service = document.getElementById('service');

  if (initial && services.indexOf(initial) !== -1) service.value = initial;

  dayPicker.innerHTML = days.map(function (d, i) {
    return '<button type="button" class="day-choice" data-day="' + i + '"><span>' + d.name + '</span><strong>' + d.date + '</strong></button>';
  }).join('');

  function renderSlots() {
    slotGrid.setAttribute('aria-label', days[day].name + ' appointment times');
    slotGrid.innerHTML = slots[day].map(function (time) {
      var unavailable = taken[day].indexOf(time) !== -1;
      var cls = 'time-slot' + (slot === time ? ' selected' : '') + (unavailable ? ' unavailable' : '');
      return '<button type="button" class="' + cls + '" data-time="' + time + '" aria-pressed="' + (slot === time) + '"' +
        (unavailable ? ' disabled' : '') + '>' + time + (unavailable ? '<span>Taken</span>' : '') + '</button>';
    }).join('');
  }

  function update() {
    dayPicker.querySelectorAll('.day-choice').forEach(function (btn, i) {
      btn.classList.toggle('selected', i === day);
      btn.setAttribute('aria-pressed', String(i === day));
    });
    renderSlots();
    hint.textContent = day === 0
      ? '3 appointments available today'
      : (6 - taken[day].length) + ' appointments available ' + days[day].name.toLowerCase();
    submit.innerHTML = 'Request ' + days[day].name.toLowerCase() + ' · ' + (slot || 'Choose a time') + ' ' + icon('arrow-up-right', 17);
    submit.disabled = !slot;
  }

  dayPicker.addEventListener('click', function (e) {
    var btn = e.target.closest('.day-choice');
    if (!btn) return;
    day = Number(btn.dataset.day);
    slot = '';
    update();
  });
  slotGrid.addEventListener('click', function (e) {
    var btn = e.target.closest('.time-slot');
    if (!btn || btn.disabled) return;
    slot = btn.dataset.time;
    update();
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    root.innerHTML = headingHtml + successHtml;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  update();
})();
