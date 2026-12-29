// The loading screen: clouds, a line from 0 to 100 percent, and the cat after the trophy. It is put into index.html as it is
// (tools/art-pack.ts), so it runs before the game has arrived and must not need anything from it. Its art comes from art/source/loading.py.
(function () {
  var PLACES = '%PLACES%';
  var WIDTH = 480, HEIGHT = 270;
  var LINE = { x: 60, y: 186, width: 360, height: 16 };
  /** Shares of the line for each second. A quick start still shows the chase, and the line never jumps. */
  var FASTEST = 0.6;
  /** What the page and the game's script are worth. Nobody can measure those, so the line only comes near it. */
  var SCRIPT = 0.1;
  var JUMP_SECONDS = 0.5, CLOSE_SECONDS = 0.35, PART_SECONDS = 0.8;
  /** The same numbers as CURTAIN and BANK in src/art/landing.ts, for the front layer. */
  var BANK = 120, SOLID = 48, OVERLAP = 8, BREATH = 3;
  var PUFFS = [[40, 30, 34], [170, 62, 46], [300, 22, 38], [430, 74, 52], [560, 44, 42]];

  var box = document.getElementById('loading');
  var canvas = box.querySelector('canvas');
  var pen = canvas.getContext('2d');
  var art = new Image();
  var view, last, clock = 0, shown = 0, goal = 0, state = 'run', since = 0, closed;

  /** The same as fitView in src/game/screen.ts, so nothing moves when the game takes over. */
  function fit(windowWidth, windowHeight, ratio, safe) {
    if (safe && windowHeight > windowWidth) return fit(windowHeight, windowWidth, ratio, { left: 0, bottom: 0 });
    var w = Math.max(160, windowWidth), h = Math.max(90, windowHeight);
    var most = Math.min((w * ratio) / WIDTH, ((h - (safe ? safe.bottom : 0)) * ratio) / HEIGHT);
    var whole = most >= 1 ? Math.floor(most) : most;
    var zoom = (safe && whole < 0.9 * most ? most : whole) / ratio;
    var width = Math.min(2400, Math.max(WIDTH, Math.ceil(w / zoom - 1e-6)));
    var height = Math.min(2400, Math.max(HEIGHT, Math.ceil(h / zoom - 1e-6)));
    return { zoom: zoom, width: width, height: height, left: 0 - Math.floor((width - WIDTH) / 2), top: 0 - Math.floor(Math.max(0, height - HEIGHT - 70) / 2) };
  }
  function resize() {
    var phone = window.trophyPhone;
    view = fit(window.innerWidth, window.innerHeight, window.devicePixelRatio, phone && phone.on ? phone.safe() : undefined);
    canvas.width = view.width;
    canvas.height = view.height;
    canvas.style.width = view.width * view.zoom + 'px';
    canvas.style.height = view.height * view.zoom + 'px';
  }

  function put(name, x, y) {
    var p = PLACES[name];
    pen.drawImage(art, p[0], p[1], p[2], p[3], Math.round(x) + p[4], Math.round(y) + p[5], p[2], p[3]);
  }
  function frame(name, count, perSecond) {
    return name + '_' + (Math.floor(clock * perSecond) % count);
  }
  function fill(colour, x, y, w, h) {
    pen.fillStyle = colour;
    pen.fillRect(x, y, w, h);
  }

  function background(right, bottom) {
    fill('#00aeef', view.left, view.top, view.width, view.height);
    var x = view.left - ((((view.left + Math.floor(clock * 16)) % WIDTH) + WIDTH) % WIDTH);
    for (; x < right; x += WIDTH) {
      put('sky', x, 0);
      for (var y = HEIGHT; y < bottom; y += HEIGHT) for (var i = 0; i < WIDTH; i += BANK) put('cover', x + i, y);
    }
    var round = view.width + 80;
    PUFFS.forEach(function (puff, n) {
      put('puff_' + (Math.floor(clock * 6 + n * 3) % 8), view.left - 40 + ((((puff[0] - clock * puff[2]) % round) + round) % round), puff[1]);
    });
  }

  function line() {
    var x = LINE.x, y = LINE.y, w = LINE.width, h = LINE.height, full = Math.round((w - 4) * shown);
    fill('#04121c', x + 1, y, w - 2, h);
    fill('#04121c', x, y + 1, w, h - 2);
    fill('#ffffff', x + 2, y + 2, w - 4, h - 4);
    fill('#b4d9ea', x + 2, y + h - 4, w - 4, 2);
    if (full) {
      fill('#00aeef', x + 2, y + 2, full, h - 4);
      fill('#8fe0fb', x + 2, y + 2, full, 2);
      fill('#0083c4', x + 2, y + h - 4, full, 2);
      if (full < w - 4) fill('#04121c', x + 2 + full, y + 2, 1, h - 4);
    }
    var words = 'LOADING ' + Math.floor(shown * 100 + 1e-6) + '%';
    // As wide as "LOADING 100%", so the words stand still while the number grows.
    for (var i = 0; i < words.length; i++) if (words[i] !== ' ') put('letter_' + words[i], WIDTH / 2 - 49 + i * 8, y + h + 8);
  }

  function chase() {
    var jump = state === 'run' ? 0 : Math.min(1, since / JUMP_SECONDS);
    // The cat catches up a little on the way, and at the end it jumps.
    var cup = LINE.x + LINE.width * shown + 36 - 46 * shown;
    var cat = cup - 112 + 34 * shown;
    var hop = Math.abs(Math.sin(clock * 9)) * 9;
    if (!jump) for (var i = 0; i < 3; i++) {
      var age = (clock * 2.4 + i / 3) % 1;
      put('dust_' + Math.floor(age * DUST), cat - 44 - age * 30, LINE.y - 18);
    }
    put(frame('cup', 12, 20), cup, LINE.y - 22 - hop - 34 * Math.sin((jump * Math.PI) / 2));
    if (jump) {
      put('leap_' + Math.min(9, Math.floor(jump * 10)), cat + 14 * jump, LINE.y - 30 * Math.sin(jump * Math.PI * 0.75));
      put('sparkle_' + Math.min(SPARKLE - 1, Math.floor(jump * SPARKLE)), cup + 16, LINE.y - 76);
    } else put(frame('run', 10, 20), cat, LINE.y);
  }
  function count(name) {
    var n = 0;
    while (PLACES[name + '_' + n]) n++;
    return n;
  }
  var DUST = count('dust'), SPARKLE = count('sparkle');

  /** The front clouds, from 0 for gone to 1 for closed. */
  function clouds(share, right, bottom) {
    var gone = [view.left - BANK, right], shut = [WIDTH / 2 + OVERLAP - SOLID + BREATH, WIDTH / 2 - OVERLAP + SOLID - BANK - BREATH];
    var l = Math.round(gone[0] + (shut[0] - gone[0]) * share), r = Math.round(gone[1] + (shut[1] - gone[1]) * share), x, y;
    for (y = view.top; y < bottom; y += HEIGHT) {
      for (x = l - BANK; x > view.left - BANK; x -= BANK) put('cover', x, y);
      put('cover_left', l, y);
      for (x = r + BANK; x < right; x += BANK) put('cover', x, y);
      put('cover_right', r, y);
    }
  }

  function draw() {
    var right = view.left + view.width, bottom = view.top + view.height;
    pen.setTransform(1, 0, 0, 1, -view.left, -view.top);
    if (state === 'part') {
      pen.clearRect(view.left, view.top, view.width, view.height);
      var t = Math.min(1, since / PART_SECONDS);
      return clouds(1 - (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2), right, bottom);
    }
    background(right, bottom);
    line();
    chase();
    if (state === 'close' || state === 'closed') clouds(1 - Math.pow(1 - Math.min(1, since / CLOSE_SECONDS), 3), right, bottom);
  }

  function turn(to) {
    state = to;
    since = 0;
  }
  function tick(now) {
    if (!box.isConnected) return;
    requestAnimationFrame(tick);
    var seconds = Math.min(0.1, (now - (last || now)) / 1000);
    last = now;
    clock += seconds;
    since += seconds;
    var wanted = Math.max(goal, SCRIPT * (1 - Math.exp(-clock / 3)));
    if (wanted > shown) shown = Math.min(wanted, shown + FASTEST * seconds);
    if (state === 'run' && closed && shown >= 1) turn('jump');
    else if (state === 'jump' && since >= JUMP_SECONDS) turn('close');
    else if (state === 'close' && since >= CLOSE_SECONDS) {
      turn('closed');
      since = CLOSE_SECONDS;
    }
    draw();
    box.setAttribute('aria-valuenow', Math.floor(shown * 100));
    if (state === 'closed' && closed) {
      closed();
      closed = null;
    }
    if (state === 'part' && since >= PART_SECONDS) box.remove();
  }

  window.addEventListener('resize', resize);
  resize();
  art.onload = function () {
    requestAnimationFrame(tick);
  };
  art.src = '%PICTURE%';

  window.trophyLoading = {
    fit: fit,
    sheet: { picture: art, places: PLACES },
    show: function (share) {
      // The game has its own say from here on, above what the script was worth.
      goal = Math.max(goal, SCRIPT + (1 - SCRIPT) * share);
    },
    finish: function () {
      goal = 1;
      return new Promise(function (ready) {
        closed = ready;
      });
    },
    leave: function (part) {
      if (!part) return box.remove();
      box.classList.add('parting');
      turn('part');
    },
  };
})();
