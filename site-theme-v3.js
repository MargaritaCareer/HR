(() => {
  const header = document.querySelector(".header");
  const nav = document.querySelector(".nav");
  const navLinks = Array.from(document.querySelectorAll(".nav a[href^='#']"));
  const navIndicator = document.querySelector(".nav__indicator");
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  let pendingNavLink = null;

  function getNavTargetY(link) {
    const target = link ? document.querySelector(link.getAttribute("href")) : null;
    if (!target) return null;
    const headerHeight = header ? header.offsetHeight : 68;
    const requestedY = target.getBoundingClientRect().top + window.scrollY - headerHeight - 12;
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
      link.classList.toggle("is-active", link === indicatorLink);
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
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      pendingNavLink = link;
      navLinks.forEach((item) => item.classList.toggle("is-active", item === link));
      moveIndicatorTo(link);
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

  window.addEventListener("scroll", handleScroll, { passive: true });
  window.addEventListener("resize", updateActiveSection);
  window.addEventListener("load", updateActiveSection);
  updateActiveSection();

  // Логика выдвижного блока заявки и предзаполнения тарифа
  const toggleBtn = document.getElementById("toggleBookingBtn");
  const closeBtn = document.getElementById("closeBookingBtn");
  const drawer = document.getElementById("bookingDrawer");
  const tariffSelect = document.querySelector("#leadForm select[name='tariff']");
  const leadForm = document.getElementById("leadForm");
  const formStatus = document.getElementById("formStatus");

  function openDrawer(selectedTariffText) {
    if (!drawer || !toggleBtn) return;

    if (selectedTariffText && tariffSelect) {
      const normalized = selectedTariffText.toLowerCase();
      const matchedOption = Array.from(tariffSelect.options).find((opt) =>
        normalized.includes(opt.text.split("—")[0].trim().toLowerCase().slice(0, 18))
      );
      if (matchedOption) {
        tariffSelect.value = matchedOption.value;
      }
    }

    drawer.hidden = false;
    toggleBtn.setAttribute("aria-expanded", "true");
  }

  function closeDrawer() {
    if (!drawer || !toggleBtn) return;
    drawer.hidden = true;
    toggleBtn.setAttribute("aria-expanded", "false");
  }

  if (toggleBtn && drawer) {
    toggleBtn.addEventListener("click", () => {
      const isExpanded = toggleBtn.getAttribute("aria-expanded") === "true";
      if (isExpanded) {
        closeDrawer();
      } else {
        openDrawer();
      }
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener("click", closeDrawer);
  }

  // Открытие формы и подстановка тарифа при клике на "Записаться" в карточке тарифа
  document.querySelectorAll(".tariff-card .btn").forEach((btn) => {
    btn.addEventListener("click", (event) => {
      const card = event.currentTarget.closest(".tariff-card");
      const title = card ? card.querySelector("h3")?.textContent?.trim() : "";
      openDrawer(title);
    });
  });

  // Отправка формы через Formspree
  if (leadForm) {
    leadForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (formStatus) {
        formStatus.textContent = "Отправляем заявку...";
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
            formStatus.textContent = "Заявка отправлена! Я свяжусь с вами в ближайшее время.";
          }
        } else {
          if (formStatus) {
            formStatus.textContent = "Не удалось отправить заявку. Попробуйте ещё раз или напишите напрямую.";
          }
        }
      } catch {
        if (formStatus) {
          formStatus.textContent = "Ошибка сети. Проверьте подключение к интернету и попробуйте снова.";
        }
      } finally {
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

      if (typeof document.startViewTransition !== "function") {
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
    mobileMenuToggle.addEventListener("click", () => {
      const isOpen = mobileMenuToggle.getAttribute("aria-expanded") === "true";
      setMobileMenuOpen(!isOpen);
    });

    siteNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMobileMenuOpen(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    });

    document.addEventListener("click", (event) => {
      if (!event.target.closest(".header")) setMobileMenuOpen(false);
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 760) setMobileMenuOpen(false);
    });
  }

})();
