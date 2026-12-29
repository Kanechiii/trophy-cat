// Says whether this is a phone, and gives the game the whole screen there. It is put into index.html before the loading screen
// (tools/art-pack.ts), so it must not need anything from the game. A phone browser that asks for the desktop site calls itself
// a computer, so it gets the same game as one. Tablets are large enough for that game too.
(function () {
  var root = document.documentElement;
  var on = /iPhone|iPod|Android.+Mobile/.test(navigator.userAgent) && !/[?&]screen=/.test(location.search);
  var probe;

  /** Held upright. The game lies on its side. */
  function upright() {
    return on && window.innerHeight > window.innerWidth;
  }

  /** What a camera, round corners or the bar at the bottom take away, in the page's own pixels. */
  function safe() {
    if (!on) return { left: 0, bottom: 0 };
    if (!probe) {
      probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;visibility:hidden;width:env(safe-area-inset-left,0px);height:env(safe-area-inset-bottom,0px)';
      root.append(probe);
    }
    return { left: probe.offsetWidth, bottom: probe.offsetHeight };
  }

  /** Hides the browser's tabs and address, and turns the picture on its side even for somebody who holds the phone upright. */
  function fill() {
    // iPhones let only videos do this.
    if (document.fullscreenElement || !root.requestFullscreen) return;
    root.requestFullscreen({ navigationUI: 'hide' }).then(function () {
      return screen.orientation.lock('landscape');
    }).catch(function () {
      // Not allowed here. The next tap asks again.
    });
  }

  if (on) {
    root.classList.add('phone');
    // Browsers want a tap for this. It comes after what the tap was for, which may be a link in a new tab.
    window.addEventListener('pointerup', function () { setTimeout(fill, 0); }, true);
    // Some take turning the phone for one.
    if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', function () { if (!upright()) fill(); });
  }
  window.trophyPhone = { on: on, upright: upright, safe: safe };
})();
