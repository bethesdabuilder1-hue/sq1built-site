(function () {
  var items = [];
  var index = 0;
  var listening = false;
  var lastFocus = null;
  var lockedScroll = 0;
  var touchX = 0;
  var touchY = 0;
  var swiped = false;
  var root, imgEl, closeBtn, prevBtn, nextBtn, statusEl;

  function largest(srcset) {
    var best = null;
    var parts = (srcset || "").split(",");
    for (var i = 0; i < parts.length; i++) {
      var bits = parts[i].trim().split(/\s+/);
      if (!bits[0]) continue;
      var w = 0;
      if (bits[1] && bits[1].charAt(bits[1].length - 1) === "w") w = parseInt(bits[1], 10) || 0;
      if (!best || w >= best.w) best = { url: bits[0], w: w };
    }
    return best;
  }

  function bestSrc(node) {
    var picture = node.closest ? node.closest("picture") : null;
    var best = 0;
    var url = "";
    if (picture) {
      var sources = picture.querySelectorAll("source");
      for (var i = 0; i < sources.length; i++) {
        var set = sources[i].getAttribute("srcset") || "";
        var type = sources[i].getAttribute("type") || "";
        if (type.indexOf("webp") === -1 && set.indexOf(".webp") === -1) continue;
        var picked = largest(set);
        if (picked && picked.w >= best) {
          best = picked.w;
          url = picked.url;
        }
      }
    }
    if (!url) {
      var fromImg = largest(node.getAttribute("srcset") || "");
      if (fromImg && fromImg.url.indexOf(".webp") !== -1) url = fromImg.url;
    }
    if (!url) url = node.getAttribute("src") || "";
    return url;
  }

  function isOpenable(node) {
    if (!node || node.classList.contains("pbox-img")) return false;
    if (node.closest("a, header, footer")) return false;
    if (node.classList.contains("pimg") && node.closest(".pcard")) return true;
    if (node.closest("figure, .gallery, .figgrid, .hero-media, .page-hero, .proj-hero, .mband")) return true;
    return false;
  }

  function collect() {
    var found = [];
    var all = document.querySelectorAll("img");
    for (var i = 0; i < all.length; i++) {
      if (isOpenable(all[i])) found.push(all[i]);
    }
    return found;
  }

  function mark() {
    var list = collect();
    for (var i = 0; i < list.length; i++) {
      var node = list[i];
      node.classList.add("can-enlarge");
      node.setAttribute("role", "button");
      node.setAttribute("tabindex", "0");
      if (!node.getAttribute("aria-label")) {
        node.setAttribute("aria-label", "Enlarge " + (node.getAttribute("alt") || "photo"));
      }
    }
  }

  function build() {
    root = document.createElement("div");
    root.className = "pbox";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", "Enlarged photo");
    root.hidden = true;
    root.innerHTML =
      '<button type="button" class="pbox-x" aria-label="Close"><span aria-hidden="true">\u00d7</span></button>' +
      '<button type="button" class="pbox-prev" aria-label="Previous image"><span aria-hidden="true">\u2039</span></button>' +
      '<button type="button" class="pbox-next" aria-label="Next image"><span aria-hidden="true">\u203a</span></button>' +
      '<img class="pbox-img" alt="">' +
      '<p class="pbox-status" aria-live="polite"></p>';
    document.body.appendChild(root);
    imgEl = root.querySelector(".pbox-img");
    closeBtn = root.querySelector(".pbox-x");
    prevBtn = root.querySelector(".pbox-prev");
    nextBtn = root.querySelector(".pbox-next");
    statusEl = root.querySelector(".pbox-status");
    closeBtn.addEventListener("click", function (e) { e.stopPropagation(); close(); });
    prevBtn.addEventListener("click", function (e) { e.stopPropagation(); step(-1); });
    nextBtn.addEventListener("click", function (e) { e.stopPropagation(); step(1); });
    root.addEventListener("click", function (e) {
      if (swiped) { swiped = false; return; }
      if (e.target === root) {
        e.stopPropagation();
        close();
      }
    });
    root.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1) return;
      touchX = e.touches[0].clientX;
      touchY = e.touches[0].clientY;
    }, { passive: true });
    root.addEventListener("touchend", function (e) {
      var t = e.changedTouches[0];
      var dx = t.clientX - touchX;
      var dy = t.clientY - touchY;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
      swiped = true;
      step(dx < 0 ? 1 : -1);
      setTimeout(function () { swiped = false; }, 500);
    }, { passive: true });
  }

  function lock() {
    lockedScroll = window.scrollY || window.pageYOffset || 0;
    document.body.style.position = "fixed";
    document.body.style.top = "-" + lockedScroll + "px";
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
    var kids = document.body.children;
    for (var i = 0; i < kids.length; i++) {
      if (kids[i] !== root) kids[i].setAttribute("inert", "");
    }
  }

  function unlock() {
    var kids = document.body.children;
    for (var i = 0; i < kids.length; i++) kids[i].removeAttribute("inert");
    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.left = "";
    document.body.style.right = "";
    document.body.style.width = "";
    window.scrollTo(0, lockedScroll);
  }

  function controls() {
    return [closeBtn, prevBtn, nextBtn].filter(function (b) { return !b.hidden; });
  }

  function show(moveFocus) {
    var node = items[index];
    var alt = node.getAttribute("alt") || "";
    imgEl.alt = alt;
    imgEl.src = bestSrc(node);
    var many = items.length > 1;
    prevBtn.hidden = !many;
    nextBtn.hidden = !many;
    statusEl.textContent = "Photo " + (index + 1) + " of " + items.length + (alt ? ". " + alt : "");
    root.setAttribute("aria-label", statusEl.textContent);
    if (root.hidden) {
      root.hidden = false;
      lock();
      closeBtn.focus();
    } else if (moveFocus) {
      closeBtn.focus();
    }
  }

  function open(node) {
    items = collect();
    index = items.indexOf(node);
    if (index < 0) return;
    lastFocus = document.activeElement;
    show(false);
  }

  function close() {
    if (root.hidden) return;
    root.hidden = true;
    imgEl.removeAttribute("src");
    unlock();
    var back = lastFocus;
    setTimeout(function () {
      if (back && back.focus) back.focus();
    }, 0);
  }

  function step(dir) {
    if (items.length < 2) return;
    index = (index + dir + items.length) % items.length;
    show(false);
  }

  function onKey(e) {
    if (root.hidden) {
      if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("can-enlarge")) {
        e.preventDefault();
        open(e.target);
      }
      return;
    }
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); return; }
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); return; }
    if (e.key !== "Tab") return;
    var list = controls();
    if (!list.length) return;
    var first = list[0];
    var last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function onClick(e) {
    if (e.target.closest && e.target.closest("a")) return;
    var node = e.target.closest ? e.target.closest("img.can-enlarge") : null;
    if (!node) return;
    e.preventDefault();
    open(node);
  }

  function init() {
    if (!root) build();
    mark();
    if (!listening) {
      listening = true;
      document.addEventListener("click", onClick);
      document.addEventListener("keydown", onKey);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
