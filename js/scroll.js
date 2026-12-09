(function () {
  var home = document.getElementById("home");
  var section = document.getElementById("projects");
  var stage = section.querySelector(".projects-stage");
  var items = Array.prototype.slice.call(section.querySelectorAll(".reveal"));
  var heroParts = Array.prototype.slice.call(home.children);

  var LINE = 100 / 3;
  var FADE_LINES = 12;
  var HOLD_LINES = 12;
  var STAGGER = 100;
  var GONE_AFTER = 1100;
  var QUICK_FADE = 700;
  var FADE = FADE_LINES * LINE;
  var HOLD = HOLD_LINES * LINE;

  var held = false;
  var queued = false;
  var retryTimer;

  var readyAt = new WeakMap();

  function clamp(value) {
    return Math.min(1, Math.max(0, value));
  }

  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    section.classList.add("reveal-ready");

    function layout() {
      var pad = getComputedStyle(stage);
      var needed = Array.prototype.reduce.call(stage.children, function (sum, el) {
        return sum + el.offsetHeight;
      }, parseFloat(pad.paddingTop) + parseFloat(pad.paddingBottom));
      var roomy = window.innerWidth >= 1024 || window.innerWidth < 768 ||
        window.matchMedia("(min-width: 768px) and (orientation: landscape)").matches;
      held = roomy && needed <= window.innerHeight + 4;

      section.classList.toggle("is-held", held);
      section.style.setProperty("--fade", FADE + "px");
      section.style.setProperty("--hold", HOLD + "px");
      if (held) {
        var current = parseFloat(getComputedStyle(section).marginTop) || 0;
        var top = section.getBoundingClientRect().top + window.scrollY;
        var margin = Math.round((current - top) * 10) / 10;
        if (Math.abs(margin - current) > 0.5) section.style.marginTop = margin + "px";
      } else {
        section.style.marginTop = "";
      }
      update();
    }

    function fadeHero() {
      heroParts.forEach(function (part) {
        var progress;
        if (held) {
          progress = clamp(window.scrollY / FADE);
        } else {
          var box = part.getBoundingClientRect();
          progress = clamp(-box.top / (box.height * 0.8));
        }
        part.style.opacity = progress ? 1 - progress : "";
        part.style.filter = progress ? "brightness(" + (1 - progress * 0.6).toFixed(2) + ")" : "";

        part.style.visibility = progress >= 1 ? "hidden" : "";
      });
    }

    function reset(item) {
      item.style.transition = "none";
      item.classList.remove("is-visible", "is-leaving");
      item.offsetWidth;
      item.style.transition = "";
      closeCard(item);
    }

    function closeCard(item) {
      var card = item.querySelector(".flip-card.is-open");
      if (card && !item.classList.contains("is-visible")) {
        card.classList.remove("is-open");
        card.querySelector(".flip-toggle").setAttribute("aria-pressed", "false");
      }
    }

    function isSliding(item) {
      return Boolean(item.getAnimations) && item.getAnimations().some(function (animation) {
        return animation.transitionProperty === "transform" && animation.playState !== "finished";
      });
    }

    function fadeWhileSliding(leaving) {
      leaving.forEach(function (item) {
        item.classList.add("is-leaving");
        if (item.contains(document.activeElement)) document.activeElement.blur();
      });
      setTimeout(function () {
        leaving.forEach(reset);
        update();
      }, QUICK_FADE);
    }

    function hide(item) {
      item.classList.remove("is-visible");

      readyAt.set(item, performance.now() + GONE_AFTER + 60);
      setTimeout(function () { closeCard(item); }, GONE_AFTER);
      if (item.contains(document.activeElement)) document.activeElement.blur();
    }

    function revealCards() {
      var order = 0;
      var y = window.scrollY;
      var leaving = [];
      items.forEach(function (item) {
        var show;
        var gone;
        if (held) {
          show = y >= FADE - 2;
          gone = y < FADE - 2;
        } else {
          var shift = new DOMMatrix(getComputedStyle(item).transform).m42;
          var rest = item.getBoundingClientRect().top - shift;
          show = rest < window.innerHeight * 0.85;
          gone = rest > window.innerHeight * 0.9;
        }
        var wait = (readyAt.get(item) || 0) - performance.now();
        if (show && !item.classList.contains("is-visible")) {
          if (wait > 0) {
            clearTimeout(retryTimer);
            retryTimer = setTimeout(update, wait);
            return;
          }

          item.style.transition = "none";
          item.offsetWidth;
          item.style.transition = "";

          item.style.setProperty("--delay", order * STAGGER + "ms");
          if (item.tagName === "LI") order++;
          item.classList.add("is-visible");
        } else if (gone && item.classList.contains("is-visible") && !item.classList.contains("is-leaving")) {
          leaving.push(item);
        }
      });

      if (leaving.some(isSliding)) fadeWhileSliding(leaving);
      else leaving.forEach(hide);
    }

    function update() {
      queued = false;
      fadeHero();
      revealCards();
    }

    window.addEventListener("scroll", function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    }, { passive: true });

    section.addEventListener("focusin", function () {
      if (held && window.scrollY < FADE) window.scrollTo({ top: FADE, behavior: "instant" });
    });

    var sizes = new ResizeObserver(layout);
    [home, section.querySelector("ul"), document.querySelector("body > header")].forEach(function (el) {
      sizes.observe(el);
    });
    window.addEventListener("resize", layout);
    window.addEventListener("load", function () {
      layout();

      var target = location.hash && document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView({ behavior: "instant" });
    });
    layout();
  }

  document.querySelectorAll(".flip-toggle").forEach(function (button) {
    button.addEventListener("click", function () {
      var open = button.closest(".flip-card").classList.toggle("is-open");
      button.setAttribute("aria-pressed", String(open));
    });
  });
})();
