/* ==========================================================
   FIND US — scroll reveal only.
   The mobile menu and footer year (if any) are owned by
   global.js, already linked on this page — no need to
   duplicate them here. This file is a progressive
   enhancement: every .reveal element is fully visible
   without it.
   ========================================================== */

(function () {
  var prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    return;
  }

  var elements = document.querySelectorAll(".reveal");

  if (!elements.length) {
    return;
  }

  document.documentElement.classList.add("js-reveal-ready");

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.15,
      rootMargin: "0px 0px -40px 0px",
    }
  );

  elements.forEach(function (el) {
    observer.observe(el);
  });
})();