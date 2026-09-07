/* ==========================================================
   GALLERY — scroll reveal + journey line
   The journey line is built at runtime from the actual center
   point of every photo, so it always threads through the real
   images instead of an approximated decorative curve. A start
   dot marks its origin and an end dot fades in once the line
   finishes drawing, so the route reads as intentional rather
   than starting in empty space. Both effects are progressive
   enhancements: every image is fully visible without this
   script, and the line (once built) is drawn in full unless
   the visitor prefers reduced motion.
   ========================================================== */

(function () {
  var prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  /* ---------- scroll reveal ---------- */
  (function setupReveal() {
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      return;
    }

    var groups = document.querySelectorAll("[data-reveal-group]");

    if (!groups.length) {
      return;
    }

    groups.forEach(function (group) {
      group.classList.add("js-reveal-ready");
    });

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
        threshold: 0.2,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    document.querySelectorAll("[data-reveal]").forEach(function (el) {
      observer.observe(el);
    });
  })();

  /* ---------- journey line: one vector, through every photo ---------- */
  (function setupJourneyLine() {
    var svg = document.querySelector(".journey-line");
    var path = document.querySelector(".journey-line-path");
    var startDot = document.querySelector(".journey-line-dot--start");
    var endDot = document.querySelector(".journey-line-dot--end");
    var container = document.querySelector(".journey");

    if (!svg || !path || !container) {
      return;
    }

    var stops = Array.prototype.slice.call(
      container.querySelectorAll(".journey-stop")
    );

    if (!stops.length) {
      return;
    }

    var pathLength = 0;
    var rebuildScheduled = false;

    // Catmull-Rom points converted to a cubic-bezier "d" string,
    // so the line passes exactly through every given point.
    function buildSmoothPath(points) {
      if (points.length < 2) {
        return "";
      }

      var d = "M " + points[0].x + " " + points[0].y + " ";

      for (var i = 0; i < points.length - 1; i++) {
        var p0 = points[i === 0 ? i : i - 1];
        var p1 = points[i];
        var p2 = points[i + 1];
        var p3 = points[i + 2 < points.length ? i + 2 : i + 1];

        var cp1x = p1.x + (p2.x - p0.x) / 6;
        var cp1y = p1.y + (p2.y - p0.y) / 6;
        var cp2x = p2.x - (p3.x - p1.x) / 6;
        var cp2y = p2.y - (p3.y - p1.y) / 6;

        d += "C " + cp1x + " " + cp1y + ", " + cp2x + " " + cp2y + ", " + p2.x + " " + p2.y + " ";
      }

      return d;
    }

    var startPoint = null;
    var endPoint = null;

    function rebuild() {
      var containerRect = container.getBoundingClientRect();
      var width = container.clientWidth;
      var height = container.scrollHeight;

      svg.setAttribute("viewBox", "0 0 " + width + " " + height);

      var points = stops.map(function (stop) {
        var rect = stop.getBoundingClientRect();
        return {
          x: rect.left - containerRect.left + rect.width / 2,
          y: rect.top - containerRect.top + rect.height / 2,
        };
      });

      // Anchor the line to the top and bottom edges of the
      // section so it reads as one continuous route with a
      // visible start and end, not a line that begins and
      // ends mid-image.
      var centerX = width / 2;
      startPoint = { x: centerX, y: 0 };
      endPoint = { x: centerX, y: height };
      points.unshift(startPoint);
      points.push(endPoint);

      path.setAttribute("d", buildSmoothPath(points));

      if (startDot) {
        startDot.setAttribute("cx", startPoint.x);
        startDot.setAttribute("cy", startPoint.y);
      }

      if (endDot) {
        endDot.setAttribute("cx", endPoint.x);
        endDot.setAttribute("cy", endPoint.y);
      }

      pathLength = path.getTotalLength();

      if (!prefersReducedMotion) {
        path.style.strokeDasharray = pathLength;
        path.style.strokeDashoffset = pathLength;
      } else {
        path.style.strokeDasharray = "none";
        path.style.strokeDashoffset = "0";
        if (endDot) {
          endDot.style.opacity = "1";
        }
      }

      updateProgress();
    }

    function updateProgress() {
      if (prefersReducedMotion || !pathLength) {
        return;
      }

      var rect = container.getBoundingClientRect();
      var viewportHeight = window.innerHeight;

      // 0 when the container's top has just entered the bottom
      // of the viewport, 1 when its bottom has reached the top.
      var progress = (viewportHeight - rect.top) / (rect.height + viewportHeight);
      progress = Math.max(0, Math.min(1, progress));

      path.style.strokeDashoffset = String(pathLength * (1 - progress));

      if (endDot) {
        // Only becomes fully visible once the line has
        // essentially finished drawing in.
        var endOpacity = Math.max(0, (progress - 0.92) / 0.08);
        endDot.style.opacity = String(Math.min(1, endOpacity));
      }
    }

    var ticking = false;
    function requestTick() {
      if (!ticking) {
        window.requestAnimationFrame(function () {
          updateProgress();
          ticking = false;
        });
        ticking = true;
      }
    }

    function scheduleRebuild() {
      if (rebuildScheduled) {
        return;
      }
      rebuildScheduled = true;
      window.requestAnimationFrame(function () {
        rebuild();
        rebuildScheduled = false;
      });
    }

    rebuild();

    window.addEventListener("scroll", requestTick, { passive: true });
    window.addEventListener("resize", scheduleRebuild);
    window.addEventListener("load", scheduleRebuild);

    if ("ResizeObserver" in window) {
      new ResizeObserver(scheduleRebuild).observe(container);
    }

    // Images loading after layout can shift stop positions.
    container.querySelectorAll("img").forEach(function (img) {
      if (!img.complete) {
        img.addEventListener("load", scheduleRebuild, { once: true });
      }
    });
  })();
})();