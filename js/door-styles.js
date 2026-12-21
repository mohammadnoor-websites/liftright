/* Door styles page: filterable catalogue. */
(function () {
  var doors = [
    {"name": "The Fairfield", "style": "Traditional", "material": "Steel", "color": "White", "price": "$1,299", "tone": "Warm white"},
    {"name": "The Ashford", "style": "Traditional", "material": "Steel", "color": "Charcoal", "price": "$1,499", "tone": "Deep charcoal"},
    {"name": "The Westbury", "style": "Traditional", "material": "Wood", "color": "Oak", "price": "$2,899", "tone": "Natural oak"},
    {"name": "The Hawthorne", "style": "Carriage house", "material": "Steel", "color": "Black", "price": "$1,899", "tone": "Matte black"},
    {"name": "The Briarwood", "style": "Carriage house", "material": "Wood", "color": "Walnut", "price": "$3,499", "tone": "Rich walnut"},
    {"name": "The Millbrook", "style": "Carriage house", "material": "Steel", "color": "White", "price": "$1,799", "tone": "Classic white"},
    {"name": "The Meridian", "style": "Modern", "material": "Glass & aluminum", "color": "Black", "price": "$3,299", "tone": "Black frame"},
    {"name": "The Solstice", "style": "Modern", "material": "Glass & aluminum", "color": "Bronze", "price": "$3,799", "tone": "Bronze frame"},
    {"name": "The Atlas", "style": "Modern", "material": "Steel", "color": "Charcoal", "price": "$2,199", "tone": "Graphite"},
    {"name": "The Alder", "style": "Modern", "material": "Wood", "color": "Oak", "price": "$3,899", "tone": "Honey oak"},
    {"name": "The Kensington", "style": "Traditional", "material": "Steel", "color": "Black", "price": "$1,599", "tone": "Satin black"},
    {"name": "The Clearview", "style": "Modern", "material": "Glass & aluminum", "color": "White", "price": "$3,499", "tone": "White frame"}
  ];
  var imageStems = {
    'Traditional': 'door-traditional',
    'Carriage house': 'door-carriage',
    'Modern': 'door-modern'
  };
  var imageWidths = [300, 400, 600, 800];
  var imageSizes = '(min-width: 900px) 400px, 190px';

  function srcset(stem, ext) {
    return imageWidths.map(function (w) { return 'images/' + stem + '-' + w + '.' + ext + ' ' + w + 'w'; }).join(', ');
  }

  function picture(stem, alt) {
    return '<picture><source type="image/avif" srcset="' + srcset(stem, 'avif') + '" sizes="' + imageSizes + '">' +
      '<source type="image/webp" srcset="' + srcset(stem, 'webp') + '" sizes="' + imageSizes + '">' +
      '<img src="images/' + stem + '-400.webp" width="800" height="600" alt="' + escapeHtml(alt) + '" loading="lazy" decoding="async"></picture>';
  }

  var styleSel = document.getElementById('filter-style');
  var materialSel = document.getElementById('filter-material');
  var colorSel = document.getElementById('filter-color');
  var grid = document.getElementById('door-grid');
  var count = document.getElementById('door-count');
  var empty = document.getElementById('empty-results');

  function cardHtml(door) {
    var number = String(doors.indexOf(door) + 1).padStart(2, '0');
    var alt = door.name + ' ' + door.style.toLowerCase() + ' garage door in ' + door.tone.toLowerCase();
    return '<div class="door-card-image">' + picture(imageStems[door.style], alt) +
      '<span class="door-number">' + number + '</span><span class="door-tag">' + escapeHtml(door.style) + '</span></div>' +
      '<div class="door-card-content"><div class="door-info"><div><h3>' + escapeHtml(door.name) + '</h3><p>' +
      escapeHtml(door.material) + ' <span>·</span> ' + escapeHtml(door.tone) + '</p></div>' +
      '<span class="door-price">From <strong>' + door.price + '</strong></span></div>' +
      '<a href="book-service.html?door=' + encodeURIComponent(door.name) + '" class="button button-outline quote-button">Get a quote ' +
      icon('arrow-up-right', 15) + '</a></div>';
  }

  // One card element per door, reused between filter changes so cards that stay visible do not re-animate.
  var cards = doors.map(function (door) {
    var el = document.createElement('article');
    el.className = 'door-card';
    el.innerHTML = cardHtml(door);
    return el;
  });

  function render() {
    var visible = doors.filter(function (d) {
      return (styleSel.value === 'All styles' || d.style === styleSel.value) &&
        (materialSel.value === 'All materials' || d.material === materialSel.value) &&
        (colorSel.value === 'All colors' || d.color === colorSel.value);
    });
    var wanted = visible.map(function (d) { return cards[doors.indexOf(d)]; });
    Array.prototype.slice.call(grid.children).forEach(function (el) {
      if (wanted.indexOf(el) === -1) el.remove();
    });
    wanted.forEach(function (el, i) {
      if (grid.children[i] !== el) grid.insertBefore(el, grid.children[i] || null);
    });
    count.textContent = visible.length + ' doors';
    empty.hidden = visible.length !== 0;
  }

  function clear() {
    styleSel.value = 'All styles';
    materialSel.value = 'All materials';
    colorSel.value = 'All colors';
    render();
  }

  [styleSel, materialSel, colorSel].forEach(function (s) { s.addEventListener('change', render); });
  document.getElementById('clear-filters').addEventListener('click', clear);
  document.getElementById('see-all').addEventListener('click', clear);
  render();
})();
