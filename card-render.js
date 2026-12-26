/* Draws a Montoya Club card ready to print: 1050 x 660 px is a card (88.9 x 55.9 mm) at 300 dpi.
   Needs qr.js (qrcode-generator, MIT) and the web fonts of the page. */
window.ListenerCard = (function () {
  var ORANGE = '#CF5407', CREAM = '#F6EFE1', DENIM = '#16253B', RUST = '#AE4503';
  var COND = "'Barlow Condensed', sans-serif", SERIF = "'Instrument Serif', serif";
  var CHECKIN = 'https://oscarmontoyamusic.com/check-in?c=';
  // What is printed on the card, in the language the listener picks.
  var TEXT = {
    en: { name: 'name', no: 'member no.', since: 'member since', scan: 'SCAN AT SHOWS' },
    es: { name: 'nombre', no: 'socio n.\u00ba', since: 'socio desde', scan: 'ESCAN\u00c9ALO EN CADA SHOW' },
    ca: { name: 'nom', no: 'soci n\u00fam.', since: 'soci des de', scan: "ESCANEJA'L A CADA SHOW" }
  };

  function image(src) {
    return new Promise(function (ok, no) {
      var i = new Image();
      i.onload = function () { ok(i); };
      i.onerror = no;
      i.src = src;
    });
  }

  function rounded(x, left, top, w, h, r) {
    x.beginPath();
    x.moveTo(left + r, top);
    x.arcTo(left + w, top, left + w, top + h, r);
    x.arcTo(left + w, top + h, left, top + h, r);
    x.arcTo(left, top + h, left, top, r);
    x.arcTo(left, top, left + w, top, r);
    x.closePath();
  }

  // Text placed like a CSS box with line-height 1; shrinks to fit "max" pixels.
  function write(x, str, left, top, size, font, colour, align, max) {
    x.font = font.replace('#', size + 'px');
    var width = x.measureText(str).width;
    if (max && width > max) {
      size = size * max / width;
      x.font = font.replace('#', size + 'px');
    }
    var m = x.measureText('Hg');
    var up = m.fontBoundingBoxAscent || size, down = m.fontBoundingBoxDescent || size * 0.2;
    x.fillStyle = colour;
    x.textAlign = align || 'left';
    x.textBaseline = 'alphabetic';
    x.fillText(str, left, top + (size - up - down) / 2 + up);
  }

  function qrCanvas(code, module) {
    var q = qrcode(0, 'M');
    q.addData(CHECKIN + code);
    q.make();
    var n = q.getModuleCount();
    var c = document.createElement('canvas');
    c.width = c.height = n * module;
    var x = c.getContext('2d');
    x.fillStyle = DENIM;
    for (var row = 0; row < n; row++) {
      for (var col = 0; col < n; col++) {
        if (q.isDark(row, col)) x.fillRect(col * module, row * module, module, module);
      }
    }
    return c;
  }

  // Black and white, cropped to fill the frame.
  function portrait(img, w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var x = c.getContext('2d');
    var k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    x.drawImage(img, (w - img.naturalWidth * k) / 2, (h - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
    var data = x.getImageData(0, 0, w, h), a = data.data;
    for (var i = 0; i < a.length; i += 4) {
      var g = (a[i] * 0.2126 + a[i + 1] * 0.7152 + a[i + 2] * 0.0722 - 128) * 1.08 + 128;
      a[i] = a[i + 1] = a[i + 2] = g;
    }
    x.putImageData(data, 0, 0);
    return c;
  }

  function draw(d) {
    var t = TEXT[d.lang] || TEXT.en;
    var black = '900 # ' + COND, slant = 'italic 800 # ' + COND, label = 'italic 400 # ' + SERIF;
    return Promise.all([
      image('logo-denim.svg'), image('montoya-club-orange.png'), image(d.photo),
      document.fonts.load('900 76px ' + COND), document.fonts.load('italic 800 28px ' + COND),
      document.fonts.load('italic 400 36px ' + SERIF)
    ]).then(function (r) {
      var c = document.createElement('canvas');
      c.width = 1050;
      c.height = 660;
      var x = c.getContext('2d');
      x.fillStyle = CREAM;
      x.fillRect(0, 0, 1050, 660);
      x.drawImage(r[1], 472, 24, 494, 494 * r[1].naturalHeight / r[1].naturalWidth);

      x.save();
      rounded(x, 44, 42, 340, 552, 20);
      x.clip();
      x.drawImage(portrait(r[2], 340, 552), 44, 42);
      x.restore();
      x.lineWidth = 4;
      x.strokeStyle = DENIM;
      rounded(x, 46, 44, 336, 548, 18);
      x.stroke();

      write(x, t.name, 424, 258, 36, label, RUST);
      write(x, String(d.first).toUpperCase(), 424, 300, 68, black, DENIM, 'left', 320);
      write(x, String(d.last).toUpperCase(), 424, 370, 68, black, DENIM, 'left', 320);
      write(x, t.no, 424, 472, 36, label, RUST, 'left', 160);
      write(x, String(d.number), 424, 516, 80, black, ORANGE);
      write(x, t.since, 596, 472, 36, label, RUST, 'left', 168);
      write(x, String(d.year), 596, 516, 80, black, DENIM);

      x.fillStyle = '#fff';
      rounded(x, 770, 250, 236, 236, 18);
      x.fill();
      rounded(x, 772, 252, 232, 232, 16);
      x.stroke();
      var q = qrCanvas(d.code, 6);
      x.drawImage(q, Math.round(888 - q.width / 2), Math.round(368 - q.height / 2));
      write(x, t.scan, 888, 498, 28, slant, RUST, 'center', 236);

      // the artist mark, small and faint, like a watermark
      x.globalAlpha = 0.55;
      x.drawImage(r[0], 894, 556, 112, 112 * r[0].naturalHeight / r[0].naturalWidth);
      x.globalAlpha = 1;

      x.fillStyle = ORANGE;
      x.fillRect(0, 636, 750, 24);
      x.fillStyle = DENIM;
      x.fillRect(750, 636, 300, 24);
      return c.toDataURL('image/png');
    });
  }

  return {
    text: TEXT,
    draw: draw,
    qrImage: function (code) { return qrCanvas(code, 8).toDataURL('image/png'); }
  };
})();
