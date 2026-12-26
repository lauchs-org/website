// Feature-detect native Popover API before loading fallback polyfill
if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  import("https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js").catch(() => {});
}

// Keep footer copyright year up to date without document.write()
document.querySelectorAll("[data-year]").forEach((el) => {
  el.textContent = String(new Date().getFullYear());
});

// Subtle scroll elevation on sticky header
const header = document.querySelector(".site-header");
if (header) {
  const onScroll = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

// Adaptive single-tree navbar: switch between popover and inline when row fits
const headerInner = document.querySelector(".header-inner");
const siteMenu = document.getElementById("site-menu");

if (header && headerInner && siteMenu) {
  let lastHeaderWidth = 0;

  const measureNav = (force = false) => {
    const currentWidth = header.clientWidth;
    const isCurrentlyWide = header.classList.contains("is-wide");

    if (!force && !isCurrentlyWide && currentWidth <= lastHeaderWidth) {
      return;
    }
    lastHeaderWidth = currentWidth;

    const wasOpen = siteMenu.matches(":popover-open");
    header.classList.add("is-measuring");
    header.classList.add("is-wide");
    siteMenu.removeAttribute("popover");

    const fitsInline = headerInner.scrollWidth <= headerInner.clientWidth;

    if (!fitsInline) {
      header.classList.remove("is-wide");
      siteMenu.setAttribute("popover", "auto");
      if (wasOpen && typeof siteMenu.showPopover === "function") {
        siteMenu.showPopover();
      }
    }

    requestAnimationFrame(() => {
      header.classList.remove("is-measuring");
    });
  };

  measureNav(true);

  if (typeof ResizeObserver === "function") {
    const observer = new ResizeObserver(() => measureNav(false));
    observer.observe(header);
    observer.observe(siteMenu);
  } else {
    window.addEventListener("resize", () => measureNav(true));
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => measureNav(true));
  }
}

// Accessible native <dialog> lightbox for the Showcase gallery
const lightbox = document.getElementById("lightbox");
const triggers = Array.from(document.querySelectorAll("[data-lightbox-index]"));

if (lightbox && triggers.length > 0) {
  const imgEl = lightbox.querySelector("#lightbox-img");
  const captionEl = lightbox.querySelector("#lightbox-caption");
  const counterEl = lightbox.querySelector("#lightbox-counter");
  const prevBtn = lightbox.querySelector("[data-lightbox-prev]");
  const nextBtn = lightbox.querySelector("[data-lightbox-next]");

  let activeIndex = 0;

  const items = triggers.map((btn) => ({
    src: btn.dataset.fullSrc,
    alt: btn.dataset.alt || "",
    caption: btn.dataset.caption || "",
  }));

  const showItem = (index) => {
    activeIndex = (index + items.length) % items.length;
    const item = items[activeIndex];
    imgEl.src = item.src;
    imgEl.alt = item.alt;
    captionEl.textContent = item.caption;
    counterEl.textContent = `${activeIndex + 1} / ${items.length}`;
  };

  triggers.forEach((btn, idx) => {
    btn.addEventListener("click", () => {
      showItem(idx);
      lightbox.showModal();
    });
  });

  prevBtn?.addEventListener("click", () => showItem(activeIndex - 1));
  nextBtn?.addEventListener("click", () => showItem(activeIndex + 1));

  lightbox.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showItem(activeIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      showItem(activeIndex + 1);
    }
  });

  // Mandatory fallback for browsers without native closedby="any" support
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    lightbox.addEventListener("click", (event) => {
      if (event.target !== lightbox) return;
      const rect = lightbox.getBoundingClientRect();
      const isInside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!isInside) {
        lightbox.close();
      }
    });
  }
}
