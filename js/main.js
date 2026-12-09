(function () {
  if (document.documentElement.classList.contains("page-pending")) {
    document.addEventListener("pageready", run, { once: true });
  } else {
    run();
  }

  function run() {
  var root = document.documentElement;
  var title = document.getElementById("home-title");
  var photo = document.getElementById("hero-photo");
  if (!root.classList.contains("hero-anim") || !title || !photo) return;

  var BASE = 120;
  var PER_LETTER = 20;
  var PAUSES = { ",": 190, ";": 220, ":": 220, "—": 280, "–": 220, ".": 380, "?": 380, "!": 380 };
  var START_DELAY = 300;
  var PHOTO_DELAY = 0;
  var WORD_FADE = 350;

  var text = title.textContent.trim().replace(/\s+/g, " ");
  var tokens = text.split(" ");

  var words = [];
  tokens.forEach(function (token) {
    if (words.length && /^[—–-]+$/.test(token)) words[words.length - 1] += " " + token;
    else words.push(token);
  });

  function finish() {
    photo.classList.add("is-in");
    root.classList.add("hero-done");
  }

  if (window.scrollY > 120) {
    root.classList.add("hero-split");
    finish();
    return;
  }

  title.setAttribute("aria-label", text);
  title.textContent = "";
  var clock = START_DELAY;
  var lastStart = 0;
  words.forEach(function (word, index) {
    var span = document.createElement("span");
    span.className = "hero-word";
    span.setAttribute("aria-hidden", "true");
    span.textContent = word;
    span.style.animationDelay = Math.round(clock) + "ms";
    lastStart = clock;
    title.appendChild(span);
    if (index < words.length - 1) title.appendChild(document.createTextNode(" "));

    var letters = word.replace(/[^\p{L}\p{N}']/gu, "").length;
    var last = word.slice(-1);
    clock += BASE + PER_LETTER * letters + (PAUSES[last] || 0);
  });
  root.classList.add("hero-split");

  setTimeout(finish, lastStart + WORD_FADE + PHOTO_DELAY);
  }
})();

(function () {
  var cue = document.getElementById("scroll-cue");
  if (!cue) return;

  function update() {
    cue.classList.toggle("is-hidden", window.scrollY > 0);
  }

  window.addEventListener("scroll", update, { passive: true });
  update();
})();

(function () {
  var bar = document.getElementById("top-bar");
  if (!bar) return;

  var LINES_PER_NOTCH = 3;
  var KEEP_LINES = 2 * LINES_PER_NOTCH;
  var PX_PER_LINE = 100 / LINES_PER_NOTCH;

  var downLines = 0;
  var last = window.scrollY;
  var lastWheel = 0;
  var waiting = false;

  function collapse() { bar.classList.add("is-collapsed"); }
  function expand() { bar.classList.remove("is-collapsed"); }

  function down(lines) {
    if (window.scrollY <= 0 && lines <= 0) return;
    downLines += lines;
    if (downLines > KEEP_LINES) collapse();
  }

  function up() {
    expand();
    downLines = KEEP_LINES;
  }

  window.addEventListener("wheel", function (event) {
    lastWheel = performance.now();
    var lines = event.deltaMode === 1 ? event.deltaY
      : event.deltaMode === 2 ? event.deltaY * 20
      : event.deltaY / PX_PER_LINE;
    if (lines > 0) down(lines);
    else if (lines < 0 && window.scrollY > 0) up();
  }, { passive: true });

  function update() {
    waiting = false;
    var now = window.scrollY;
    bar.classList.toggle("is-scrolled", now > 0);
    if (now <= 0) {
      downLines = 0;
      expand();
    } else if (performance.now() - lastWheel > 300) {
      if (now > last) down((now - last) / PX_PER_LINE);
      else if (now < last) up();
    }
    last = now;
  }

  window.addEventListener("scroll", function () {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(update);
  }, { passive: true });
  update();
})();

(function () {
  var button = document.getElementById("menu-button");
  var menu = document.getElementById("site-menu");
  if (!button || !menu) return;

  var root = document.documentElement;
  var closeTimer = 0;
  var SLIDE_OUT = 1000;

  function finishClose() {
    clearTimeout(closeTimer);
    menu.classList.remove("is-open", "is-closing");
    root.classList.remove("menu-open", "menu-closing");
  }

  function setOpen(open) {
    button.setAttribute("aria-expanded", String(open));
    if (open) {
      var bar = document.getElementById("top-bar");
      if (bar) menu.style.setProperty("--bar-h", bar.offsetHeight + "px");
      clearTimeout(closeTimer);
      menu.classList.remove("is-closing");
      root.classList.remove("menu-closing");
      menu.classList.add("is-open");
      root.classList.add("menu-open");
    } else if (menu.classList.contains("is-open")) {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        finishClose();
      } else {
        menu.classList.add("is-closing");
        root.classList.add("menu-closing");
        closeTimer = setTimeout(finishClose, SLIDE_OUT);
      }
    }
  }

  button.addEventListener("click", function () {
    setOpen(button.getAttribute("aria-expanded") !== "true");
  });

  menu.addEventListener("click", function (event) {
    if (event.target.closest("a")) setOpen(false);
  });

  window.matchMedia("(min-width: 768px)").addEventListener("change", function (event) {
    if (event.matches) { button.setAttribute("aria-expanded", "false"); finishClose(); }
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && button.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      button.focus();
    }
  });
})();

(function () {
  var wrap = document.querySelector(".project-carousel");
  if (!wrap) return;
  var list = wrap.querySelector(".project-grid");
  var cards = Array.prototype.slice.call(list.children);
  var prev = wrap.querySelector(".carousel-prev");
  var next = wrap.querySelector(".carousel-next");
  var queued = false;

  function current() {
    var middle = list.scrollLeft + list.clientWidth / 2;
    var best = 0;
    var distance = Infinity;
    cards.forEach(function (card, i) {
      var gap = Math.abs(card.offsetLeft + card.offsetWidth / 2 - middle);
      if (gap < distance) { distance = gap; best = i; }
    });
    return best;
  }

  function goTo(i) {
    var card = cards[Math.max(0, Math.min(cards.length - 1, i))];
    list.scrollTo({
      left: card.offsetLeft + card.offsetWidth / 2 - list.clientWidth / 2,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
    });
  }

  function update() {
    queued = false;
    var i = current();
    prev.disabled = i === 0;
    next.disabled = i === cards.length - 1;
  }

  prev.addEventListener("click", function () { goTo(current() - 1); });
  next.addEventListener("click", function () { goTo(current() + 1); });
  list.addEventListener("scroll", function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }, { passive: true });
  window.addEventListener("resize", update);

  new MutationObserver(function () {
    var shown = cards.some(function (card) {
      return card.classList.contains("is-visible") && !card.classList.contains("is-leaving");
    });
    wrap.classList.toggle("has-cards", shown);
  }).observe(list, { attributes: true, attributeFilter: ["class"], subtree: true });

  var placed = false;
  function placeMiddle() {
    if (placed || list.scrollWidth <= list.clientWidth + 1) return;
    placed = true;
    var card = cards[Math.floor(cards.length / 2)];
    list.scrollLeft = card.offsetLeft + card.offsetWidth / 2 - list.clientWidth / 2;
    update();
  }
  new ResizeObserver(placeMiddle).observe(list);
  window.addEventListener("load", placeMiddle);
  placeMiddle();

  update();
})();

(function () {
  var button = document.getElementById("copy-email");
  var status = document.getElementById("copy-status");
  if (!button || !navigator.clipboard) return;

  var label = button.textContent;
  var timer;
  button.hidden = false;

  function show(text, message) {
    button.textContent = text;
    status.textContent = message;
    clearTimeout(timer);
    timer = setTimeout(function () {
      button.textContent = label;
      status.textContent = "";
    }, 2000);
  }

  button.addEventListener("click", function () {
    navigator.clipboard.writeText(button.getAttribute("data-email")).then(
      function () { show("Copied", "Email address copied."); },
      function () { show("Failed", "Could not copy. Select the address and copy it yourself."); }
    );
  });
})();

(function () {
  var blocks = document.querySelectorAll("[data-fx]");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  document.documentElement.classList.add("fx-ready");
  var waiting = false;

  function update() {
    waiting = false;
    var screen = window.innerHeight;
    blocks.forEach(function (block) {
      var top = block.getBoundingClientRect().top;

      if (top < screen * 0.9) block.classList.add("is-in");
    });
  }

  function schedule() {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(update);
  }

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  window.addEventListener("load", schedule);

  if ("ResizeObserver" in window) new ResizeObserver(schedule).observe(document.body);
  schedule();
})();

(function () {
  var video = document.getElementById("intro-video");
  if (!video) return;

  function update() {
    video.dataset.muted = String(video.muted);
    video.setAttribute("aria-label", "30-second introduction video, " + (video.muted ? "muted. Click to unmute" : "sound on. Click to mute"));
  }

  function toggle() {
    video.muted = !video.muted;
    if (video.paused) video.play();
    update();
  }

  update();
  video.addEventListener("click", toggle);
  video.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggle();
    }
  });
})();
