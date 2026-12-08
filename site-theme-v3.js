(() => {
  const header = document.querySelector(".header");
  const nav = document.querySelector(".nav");
  const navLinks = Array.from(document.querySelectorAll(".nav a[href^='#']"));
  const navIndicator = document.querySelector(".nav__indicator");
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  let pendingNavLink = null;
  let pendingNavTimer;

  function getNavTargetY(link) {
    const target = link ? document.querySelector(link.getAttribute("href")) : null;
    if (!target) return null;
    const headerHeight = header ? header.offsetHeight : 68;
    const scrollPadding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || headerHeight;
    const requestedY = target.getBoundingClientRect().top + window.scrollY - scrollPadding;
    const maxScrollY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    return Math.max(0, Math.min(maxScrollY, requestedY));
  }

  function moveIndicatorTo(targetLink) {
    if (!nav || !navIndicator) return;

    if (!targetLink) {
      navIndicator.classList.remove("is-visible");
      return;
    }

    const navRect = nav.getBoundingClientRect();
    const linkRect = targetLink.getBoundingClientRect();
    const left = linkRect.left - navRect.left;
    const width = linkRect.width;

    navIndicator.style.width = `${width}px`;
    navIndicator.style.transform = `translateX(${left}px)`;
    navIndicator.classList.add("is-visible");
  }

  function updateActiveSection() {
    const headerHeight = header ? header.offsetHeight : 68;
    const triggerLine = window.scrollY + headerHeight + 120;

    let currentLink = null;
    for (const section of sections) {
      const top = section.offsetTop;
      const bottom = top + section.offsetHeight;
      if (triggerLine >= top && triggerLine < bottom) {
        currentLink = navLinks.find(
          (link) => link.getAttribute("href") === `#${section.id}`
        ) || null;
        break;
      }
    }

    let indicatorLink = currentLink;
    if (pendingNavLink) {
      const requestedY = getNavTargetY(pendingNavLink);
      indicatorLink = pendingNavLink;
      if (requestedY === null || Math.abs(window.scrollY - requestedY) <= 24) {
        pendingNavLink = null;
      }
    }

    navLinks.forEach((link) => {
      const isCurrent = link === indicatorLink;
      link.classList.toggle("is-active", isCurrent);
      if (isCurrent) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });

    moveIndicatorTo(indicatorLink);
  }

  function handleScroll() {
    if (header) {
      header.classList.toggle("header--scrolled", window.scrollY > 12);
    }
    updateActiveSection();
  }

  navLinks.forEach((link) => {
    link.addEventListener("mouseenter", () => moveIndicatorTo(link));
    link.addEventListener("focus", () => moveIndicatorTo(link));
    link.addEventListener("click", (event) => {
      if (!canFollowHere(event)) return;
      event.preventDefault();
      if (mobileMenuToggle?.getAttribute("aria-expanded") === "true") {
        setMobileMenuOpen(false);
      }
      pendingNavLink = link;
      clearTimeout(pendingNavTimer);
      pendingNavTimer = setTimeout(releasePendingNavLink, 1000);
      updateActiveSection();
      goToSection(link.hash);
    });
  });

  if (nav) {
    nav.addEventListener("mouseleave", () => {
      const activeLink = navLinks.find((link) => link.classList.contains("is-active")) || null;
      moveIndicatorTo(pendingNavLink || activeLink);
    });
  }

  function releasePendingNavLink() {
    if (!pendingNavLink) return;
    pendingNavLink = null;
    updateActiveSection();
  }

  window.addEventListener("wheel", releasePendingNavLink, { passive: true });
  window.addEventListener("touchstart", releasePendingNavLink, { passive: true });
  window.addEventListener("popstate", releasePendingNavLink);

  window.addEventListener("scroll", handleScroll, { passive: true });
  window.addEventListener("resize", updateActiveSection);
  window.addEventListener("load", updateActiveSection);
  updateActiveSection();

  function canFollowHere(event) {
    return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
  }

  function goToSection(hash) {
    const section = document.getElementById(hash.slice(1));
    if (!section) return;
    if (window.location.hash !== hash) window.history.pushState(null, "", hash);
    const heading = section.querySelector("h2");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
    section.scrollIntoView({ block: "start" });
  }

  // One group of filters; the unenhanced page still shows every tariff.
  const cards = Array.from(document.querySelectorAll(".tariff-card"));
  const filterBar = document.getElementById("tariffTools");
  const filters = Array.from(document.querySelectorAll("[data-filter]"));
  const tariffCount = document.getElementById("tariffCount");

  function showCategory(category) {
    if (!filters.some((filter) => filter.dataset.filter === category)) return;
    let visibleCount = 0;
    for (const card of cards) {
      const match = category === "all" || card.dataset.categories.split(" ").includes(category);
      card.hidden = !match;
      if (match) visibleCount++;
    }
    filters.forEach((filter) => {
      filter.setAttribute("aria-pressed", String(filter.dataset.filter === category));
    });
    if (tariffCount) tariffCount.textContent = `Найдено: ${visibleCount} из ${cards.length}`;
  }

  if (filterBar) filterBar.hidden = false;
  filters.forEach((filter) => filter.addEventListener("click", () => showCategory(filter.dataset.filter)));
  document.querySelectorAll("[data-show-category]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (!canFollowHere(event)) return;
      event.preventDefault();
      showCategory(link.dataset.showCategory);
      goToSection(link.hash);
    });
  });
  document.querySelector('.nav a[href="#formats"]')?.addEventListener("click", () => showCategory("all"));

  // Every booking link opens the form; stable IDs preserve the exact selection.
  const toggleBtn = document.getElementById("toggleBookingBtn");
  const closeBtn = document.getElementById("closeBookingBtn");
  const drawer = document.getElementById("bookingDrawer");
  const bookingTitle = document.getElementById("bookingTitle");
  const tariffSelect = document.querySelector("#leadForm select[name='tariff']");
  const leadForm = document.getElementById("leadForm");
  const formStatus = document.getElementById("formStatus");
  let bookingOpener = null;

  function setDrawerOpen(isOpen) {
    if (!drawer || !toggleBtn) return;
    drawer.hidden = !isOpen;
    toggleBtn.setAttribute("aria-expanded", String(isOpen));
    toggleBtn.textContent = isOpen ? "Свернуть форму" : "Оставить заявку";
  }

  function focusBooking() {
    bookingTitle?.focus({ preventScroll: true });
    drawer?.scrollIntoView({ block: "start" });
  }

  function closeDrawer() {
    setDrawerOpen(false);
    if (window.location.hash === "#bookingDrawer") {
      window.history.replaceState(null, "", "#bottom-cta");
    }
    const returnTo = bookingOpener?.getClientRects().length ? bookingOpener : toggleBtn;
    returnTo?.focus();
    returnTo?.scrollIntoView({ block: "nearest" });
  }

  if (toggleBtn && drawer) {
    toggleBtn.hidden = false;
    if (closeBtn) closeBtn.hidden = false;
    setDrawerOpen(window.location.hash === "#bookingDrawer");
    toggleBtn.addEventListener("click", () => {
      if (drawer.hidden) {
        bookingOpener = toggleBtn;
        setDrawerOpen(true);
        focusBooking();
      } else {
        closeDrawer();
      }
    });
    closeBtn?.addEventListener("click", closeDrawer);
    drawer.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && event.target !== tariffSelect) closeDrawer();
    });
    window.addEventListener("hashchange", () => {
      if (window.location.hash === "#bookingDrawer") setDrawerOpen(true);
    });
  }

  document.querySelectorAll("[data-open-booking]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (!canFollowHere(event)) return;
      event.preventDefault();
      bookingOpener = link;
      const tariffKey = link.dataset.tariff;
      if (tariffKey && tariffSelect) {
        const match = Array.from(tariffSelect.options).find((option) => option.dataset.tariff === tariffKey);
        if (match) tariffSelect.value = match.value;
      }
      setDrawerOpen(true);
      if (window.location.hash !== "#bookingDrawer") {
        window.history.pushState(null, "", "#bookingDrawer");
      }
      focusBooking();
    });
  });

  // Отправка формы через Formspree
  if (leadForm) {
    leadForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (leadForm.getAttribute("aria-busy") === "true") return;
      leadForm.setAttribute("aria-busy", "true");
      if (formStatus) {
        formStatus.dataset.state = "pending";
        formStatus.textContent = "Отправляем заявку…";
      }

      const submitBtn = leadForm.querySelector("button[type='submit']");
      if (submitBtn) submitBtn.disabled = true;

      try {
        const response = await fetch(leadForm.action, {
          method: "POST",
          body: new FormData(leadForm),
          headers: { Accept: "application/json" },
        });

        if (response.ok) {
          leadForm.reset();
          if (formStatus) {
            formStatus.dataset.state = "success";
            formStatus.textContent = "Заявка отправлена. Я свяжусь с вами по указанному контакту.";
          }
        } else {
          if (formStatus) {
            formStatus.dataset.state = "error";
            formStatus.textContent = "Заявка не отправилась. Заполненные поля сохранены, попробуйте ещё раз.";
          }
        }
      } catch {
        if (formStatus) {
          formStatus.dataset.state = "error";
          formStatus.textContent = "Нет связи с сервером. Проверьте подключение и повторите отправку.";
        }
      } finally {
        leadForm.removeAttribute("aria-busy");
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }
  // Переключатель светлой и тёмной темы
  const themeToggleBtn = document.getElementById("themeToggleBtn");
  const themeToggleText = themeToggleBtn?.querySelector(".theme-toggle__text");

  function setSiteTheme(theme, persist = true) {
    const isDark = theme === "dark";

    if (isDark) {
      document.documentElement.dataset.theme = "dark";
    } else {
      document.documentElement.removeAttribute("data-theme");
    }

    if (themeToggleBtn) {
      const nextThemeLabel = isDark ? "Включить светлую тему" : "Включить тёмную тему";
      themeToggleBtn.setAttribute("aria-pressed", String(isDark));
      themeToggleBtn.setAttribute("aria-label", nextThemeLabel);
      themeToggleBtn.title = nextThemeLabel;
    }

    if (themeToggleText) {
      themeToggleText.textContent = isDark ? "Светлая тема" : "Тёмная тема";
    }

    if (persist) {
      try {
        localStorage.setItem("career-lab-theme", isDark ? "dark" : "light");
      } catch (error) {
        // Theme still works for the current page if storage is unavailable.
      }
    }
  }

  if (themeToggleBtn) {
    setSiteTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light", false);
    themeToggleBtn.addEventListener("click", () => {
      const root = document.documentElement;
      const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
      const applyTheme = () => setSiteTheme(nextTheme);

      if (typeof document.startViewTransition !== "function" ||
          window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        applyTheme();
        return;
      }

      const buttonRect = themeToggleBtn.getBoundingClientRect();
      root.style.setProperty("--theme-wipe-x", `${buttonRect.left + buttonRect.width / 2}px`);
      root.style.setProperty("--theme-wipe-y", `${buttonRect.top + buttonRect.height / 2}px`);
      root.classList.add("theme-wiping");

      const cleanUp = () => {
        root.classList.remove("theme-wiping");
        root.style.removeProperty("--theme-wipe-x");
        root.style.removeProperty("--theme-wipe-y");
      };

      try {
        const transition = document.startViewTransition(applyTheme);
        transition.finished.then(cleanUp, cleanUp);
      } catch (error) {
        cleanUp();
        applyTheme();
      }
    });
  }

  // Mobile navigation menu
  const mobileMenuToggle = document.getElementById("mobileMenuToggle");
  const siteNav = document.getElementById("siteNav");

  function setMobileMenuOpen(isOpen) {
    if (!mobileMenuToggle || !siteNav) return;
    siteNav.classList.toggle("is-open", isOpen);
    mobileMenuToggle.setAttribute("aria-expanded", String(isOpen));
    mobileMenuToggle.setAttribute("aria-label", isOpen ? "Закрыть меню" : "Открыть меню");
  }

  if (mobileMenuToggle && siteNav) {
    document.documentElement.classList.add("nav-enhanced");
    mobileMenuToggle.addEventListener("click", () => {
      const isOpen = mobileMenuToggle.getAttribute("aria-expanded") === "true";
      setMobileMenuOpen(!isOpen);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && mobileMenuToggle.getAttribute("aria-expanded") === "true") {
        setMobileMenuOpen(false);
        mobileMenuToggle.focus();
      }
    });

    document.addEventListener("click", (event) => {
      const headerDestination = event.target.closest(".header .logo, .header [data-open-booking]");
      if (!event.target.closest(".header") || (headerDestination && canFollowHere(event))) {
        setMobileMenuOpen(false);
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 980) setMobileMenuOpen(false);
    });
  }

})();
