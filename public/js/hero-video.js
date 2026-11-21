// The home hero's background loop. Served as a static file for the same CSP reason as
// nav.js. The <video> has no autoplay attribute and preload="none": it only downloads and
// plays when this script starts it, so reduced-motion and data-saver visitors, and anyone
// without JS, keep the still image underneath and never fetch the file.
(function () {
  var video = document.getElementById('hero-video');
  var toggle = document.getElementById('hero-video-toggle');
  if (!video || !toggle) return;

  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var saveData = navigator.connection && navigator.connection.saveData;

  function setPlaying(playing) {
    toggle.setAttribute('aria-pressed', String(!playing));
    toggle.setAttribute(
      'aria-label',
      playing ? 'Pausar el video de fondo' : 'Reproducir el video de fondo',
    );
    toggle.dataset.state = playing ? 'playing' : 'paused';
  }

  function play() {
    var attempt = video.play();
    // Autoplay can still be refused (Low Power Mode on iOS); stay on the still quietly.
    if (attempt && attempt.catch) {
      attempt.catch(function () {
        setPlaying(false);
      });
    }
    setPlaying(true);
  }

  // Revealed only once frames are actually coming, so the still never gives way to black.
  video.addEventListener('playing', function () {
    video.setAttribute('data-playing', '');
  });

  toggle.addEventListener('click', function () {
    if (video.paused) {
      play();
    } else {
      video.pause();
      setPlaying(false);
    }
  });

  toggle.hidden = false;
  if ((reducedMotion && reducedMotion.matches) || saveData) {
    setPlaying(false);
    return;
  }
  // Starting a video costs main-thread time; wait until the page has finished loading so it
  // never competes with the first paint or the first tap.
  if (document.readyState === 'complete') {
    play();
  } else {
    setPlaying(true);
    window.addEventListener('load', play, { once: true });
  }
})();
