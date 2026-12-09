(function () {
  var box = document.getElementById("hero-background");
  var projects = document.getElementById("projects");
  if (!box || !projects || !window.particlesJS) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DIMMED = 0.25;

  var viewWidth = Math.min(window.innerWidth, window.screen.width);
  var viewHeight = Math.min(window.innerHeight, window.screen.height);
  var phone = viewWidth < 768;
  var styles = getComputedStyle(document.documentElement);

  var lineColor = styles.getPropertyValue("--animation-line").trim() || "#7c5cff";
  var dotColor = styles.getPropertyValue("--animation-dot").trim() || "#7c5cff";

  var count = Math.round(Math.min(130, Math.max(35, viewWidth * viewHeight / 15000)));

  window.particlesJS("hero-background", {
    particles: {
      number: { value: count, density: { enable: false } },
      color: { value: dotColor },
      shape: { type: "circle" },
      opacity: { value: phone ? 0.5 : 0.7 },
      size: { value: 3, random: true },
      line_linked: {
        enable: true,
        distance: phone ? 110 : 150,
        color: lineColor,
        opacity: phone ? 0.3 : 0.45,
        width: 1
      },
      move: { enable: !reduceMotion, speed: 2, out_mode: "out" }
    },
    interactivity: {
      detect_on: "window",
      events: {
        onhover: { enable: !reduceMotion, mode: "grab" },
        onclick: { enable: !reduceMotion, mode: "repulse" },
        resize: true
      },
      modes: {
        grab: { distance: phone ? 130 : 200, line_linked: { opacity: 1 } },
        repulse: { distance: phone ? 120 : 200, duration: 0.4 }
      }
    },
    retina_detect: true
  });

  var pJS = window.pJSDom[window.pJSDom.length - 1].pJS;
  var running = !reduceMotion;

  function releasePointer() {
    pJS.interactivity.mouse.pos_x = null;
    pJS.interactivity.mouse.pos_y = null;
    pJS.interactivity.status = "mouseleave";
  }

  function setRunning(next) {
    if (next === running || reduceMotion) return;
    running = next;
    pJS.interactivity.events.onhover.enable = next;
    pJS.interactivity.events.onclick.enable = next;
    cancelAnimationFrame(pJS.fn.drawAnimFrame);
    if (next) {
      pJS.fn.drawAnimFrame = requestAnimationFrame(pJS.fn.vendors.draw);
    } else {
      releasePointer();
      pJS.tmp.repulse_clicking = false;
      pJS.fn.particlesDraw();
    }
  }

  function onScroll() {
    var rect = projects.getBoundingClientRect();

    var start = rect.top + window.scrollY - (parseFloat(getComputedStyle(projects).scrollMarginTop) || 0);
    var progress = Math.min(1, Math.max(0, window.scrollY / start));
    box.style.opacity = 1 - progress * (1 - DIMMED);
    var offset = Math.min(0, rect.bottom - box.offsetHeight);
    box.style.transform = offset ? "translateY(" + offset + "px)" : "";
    setRunning(progress < 0.98);
  }

  window.addEventListener("resize", function () {
    onScroll();
    if (!running && !reduceMotion) pJS.fn.particlesDraw();
  });

  new ResizeObserver(function () {
    var canvas = pJS.canvas.el;
    if (Math.round(canvas.offsetWidth * pJS.canvas.pxratio) !== canvas.width ||
        Math.round(canvas.offsetHeight * pJS.canvas.pxratio) !== canvas.height) {
      window.dispatchEvent(new Event("resize"));
    }
  }).observe(box);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("load", onScroll);
  document.documentElement.addEventListener("mouseleave", releasePointer);

  document.getElementById("main").addEventListener("click", function () {});
  onScroll();
})();
