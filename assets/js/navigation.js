(function () {
  var nav = document.getElementById("site-nav");
  if (!nav || typeof window.updateNav !== "function" || !Array.isArray(window.breaks)) {
    return;
  }

  var visible = nav.querySelector(".visible-links");
  var menu = nav.querySelector(".hidden-links");
  var toggle = nav.querySelector("#nav-menu-toggle");
  var items = nav.querySelectorAll(".masthead__menu-item");
  var about = nav.querySelector('.masthead__menu-item a[href$="#about-me"]');
  var papers = nav.querySelector('a[href$="#-publications"]');
  var mobile = window.matchMedia("(max-width: 767px)");
  var lastWidth;

  function closeMenu() {
    menu.classList.add("hidden");
    toggle.classList.remove("close");
    toggle.setAttribute("aria-expanded", "false");
  }

  function layout() {
    if (lastWidth === window.innerWidth) {
      return;
    }
    lastWidth = window.innerWidth;
    closeMenu();

    // Restore the original order before the theme measures which links fit.
    items.forEach(function (item) {
      visible.appendChild(item);
    });
    if (mobile.matches && about && papers) {
      visible.insertBefore(papers.parentNode, about.parentNode.nextSibling);
    }
    window.breaks.length = 0;
    toggle.classList.add("hidden");
    window.updateNav();
  }

  toggle.addEventListener("click", function () {
    toggle.setAttribute("aria-expanded", String(!menu.classList.contains("hidden")));
  });
  document.addEventListener("click", function (event) {
    if (!toggle.contains(event.target) && !menu.classList.contains("hidden")) {
      closeMenu();
    }
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !menu.classList.contains("hidden")) {
      closeMenu();
      toggle.focus();
    }
  });

  // Smooth Scroll uses its own offset instead of the headings' scroll margins.
  window.jQuery(nav).find("a").smoothScroll("options", {
    beforeScroll: function (options) {
      options.offset = -nav.closest(".masthead").offsetHeight - 14;
    }
  });

  var news = document.querySelector(".news-box");
  if (news && news.querySelector("ul > li:nth-child(7)")) {
    var updates = news.querySelector("ul");
    var more = document.createElement("button");
    updates.id = "news-updates";
    more.className = "news-toggle";
    more.type = "button";
    more.setAttribute("aria-controls", updates.id);
    more.setAttribute("aria-expanded", "false");
    more.textContent = "Show more";
    more.addEventListener("click", function () {
      var expanded = news.classList.toggle("is-expanded");
      more.setAttribute("aria-expanded", String(expanded));
      more.textContent = expanded ? "Show less" : "Show more";
      if (!expanded) document.getElementById("-news").scrollIntoView({ block: "start" });
      scheduleHighlight();
    });
    news.appendChild(more);
    news.classList.add("is-collapsible");
  }

  // Keep the active section attached to its link, even in the overflow menu.
  var sections = [];
  nav.querySelectorAll(".masthead__menu-item a").forEach(function (link) {
    var heading = document.getElementById(link.hash.slice(1));
    if (heading) sections.push({ link: link, heading: heading });
  });
  var current;
  var pending = false;
  function highlightSection() {
    pending = false;
    if (!sections.length) return;
    var threshold = nav.closest(".masthead").offsetHeight + 54;
    var next = sections[0].link;
    sections.forEach(function (section) {
      if (section.heading.getBoundingClientRect().top <= threshold) next = section.link;
    });
    if (next === current) return;
    if (current) current.removeAttribute("aria-current");
    next.setAttribute("aria-current", "location");
    current = next;
  }

  function scheduleHighlight() {
    if (!pending) {
      pending = true;
      window.requestAnimationFrame(highlightSection);
    }
  }

  window.addEventListener("scroll", scheduleHighlight, { passive: true });
  window.addEventListener("resize", layout);
  window.addEventListener("resize", scheduleHighlight);
  window.addEventListener("load", scheduleHighlight);
  layout();
  scheduleHighlight();
})();
