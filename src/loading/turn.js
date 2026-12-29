// The page for a phone that is held upright: a phone that turns on its side, over the sky of the loading screen. It covers whatever
// the game shows, from the first moment on. Its art comes from art/source/turn.py, in the same file as the loading screen's.
(function () {
  var phone = window.trophyPhone;
  if (!phone.on) return;
  var ICON = 156, WORDS = 'TURN YOUR PHONE', LETTER = 8;
  /** Pictures 0 to 9 are the turn, 10 to 14 the trophy that shines. Twelve steps a second. */
  var PER_SECOND = 12, TURN = 10, SHINE = 5;
  var ORDER = [];
  for (var i = 0; i < 9; i++) ORDER.push(0);
  for (i = 0; i < TURN; i++) ORDER.push(i);
  for (i = 0; i < SHINE; i++) ORDER.push(TURN + i);
  for (i = 0; i < 10; i++) ORDER.push(TURN - 1);
  for (i = TURN - 1; i > 0; i -= 2) ORDER.push(i);

  var sheet = window.trophyLoading.sheet;
  var box = document.createElement('div');
  var canvas = document.createElement('canvas');
  var pen = canvas.getContext('2d');
  box.id = 'turn';
  box.hidden = true;
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', 'Turn your phone on its side to play');
  box.append(canvas);
  document.body.append(box);

  function put(name, x, y) {
    var p = sheet.places[name];
    pen.drawImage(sheet.picture, p[0], p[1], p[2], p[3], Math.round(x) + p[4], Math.round(y) + p[5], p[2], p[3]);
  }
  function draw(clock) {
    var ratio = window.devicePixelRatio || 1;
    // The icon takes most of the width, in whole screen pixels.
    var zoom = Math.max(1, Math.floor((window.innerWidth * ratio * 0.72) / ICON)) / ratio;
    var w = Math.ceil(window.innerWidth / zoom), h = Math.ceil(window.innerHeight / zoom);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    canvas.style.width = w * zoom + 'px';
    canvas.style.height = h * zoom + 'px';
    pen.fillStyle = '#00aeef';
    pen.fillRect(0, 0, w, h);
    // The clouds stand at the bottom, whatever the height.
    for (var x = -(Math.floor(clock * 8) % 480); x < w; x += 480) put('sky', x, h - 270);
    [[20, 0.1, 9], [150, 0.2, 6], [90, 0.8, 11]].forEach(function (puff, n) {
      put('puff_' + (Math.floor(clock * 6 + n * 3) % 8), ((puff[0] + clock * puff[2]) % (w + 80)) - 40, h * puff[1]);
    });
    var middle = Math.round(w / 2), top = Math.round(h / 2) - 10;
    put('turn_' + ORDER[Math.floor(clock * PER_SECOND) % ORDER.length], middle, top);
    var left = middle - (WORDS.length * LETTER) / 2;
    for (var i = 0; i < WORDS.length; i++) if (WORDS[i] !== ' ') put('letter_' + WORDS[i], left + i * LETTER, top + ICON / 2 + 12);
  }

  var began = null;
  requestAnimationFrame(function tick(now) {
    requestAnimationFrame(tick);
    var up = phone.upright();
    box.hidden = !up;
    if (!up) return void (began = null);
    if (began === null) began = now;
    if (sheet.picture.complete) draw((now - began) / 1000);
  });
})();
