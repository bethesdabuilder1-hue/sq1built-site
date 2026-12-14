(function () {
  var menu = document.querySelector("nav.menu");
  if (!menu || menu.querySelector(".menu-btn")) return;

  var source = menu.querySelectorAll("a");
  if (!source.length) return;

  var inquire = menu.querySelector(".inquire");
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "menu-btn";
  btn.setAttribute("aria-label", "Menu");
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-controls", "site-menu");
  btn.innerHTML = "<span></span><span></span><span></span>";
  if (inquire) menu.insertBefore(btn, inquire);
  else menu.appendChild(btn);

  var panel = document.createElement("div");
  panel.id = "site-menu";
  panel.className = "site-menu";
  panel.hidden = true;
  var nav = document.createElement("nav");
  nav.setAttribute("aria-label", "Menu");
  for (var i = 0; i < source.length; i++) {
    var link = document.createElement("a");
    link.href = source[i].getAttribute("href");
    link.textContent = (source[i].textContent || "").replace(/\s+/g, " ").trim();
    nav.appendChild(link);
  }
  panel.appendChild(nav);
  document.body.appendChild(panel);

  var header = document.getElementById("hdr");
  var lockedY = 0;
  var wide = window.matchMedia("(min-width: 881px)");

  function openMenu() {
    lockedY = window.scrollY || window.pageYOffset || 0;
    panel.hidden = false;
    panel.classList.add("is-open");
    btn.setAttribute("aria-expanded", "true");
    document.body.classList.add("menu-lock");
    document.body.style.top = "-" + lockedY + "px";
    if (header) header.classList.add("menu-open");
  }

  function closeMenu(restoreFocus) {
    if (panel.hidden) return;
    panel.hidden = true;
    panel.classList.remove("is-open");
    btn.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-lock");
    document.body.style.top = "";
    if (header) header.classList.remove("menu-open");
    window.scrollTo(0, lockedY);
    if (restoreFocus) btn.focus();
  }

  btn.addEventListener("click", function () {
    if (btn.getAttribute("aria-expanded") === "true") closeMenu(false);
    else openMenu();
  });

  panel.addEventListener("click", function (event) {
    if (event.target.closest("a")) closeMenu(false);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && btn.getAttribute("aria-expanded") === "true") closeMenu(true);
  });

  function onWide() {
    if (wide.matches) closeMenu(false);
  }
  if (wide.addEventListener) wide.addEventListener("change", onWide);
  else if (wide.addListener) wide.addListener(onWide);
})();
