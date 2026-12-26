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

// Accessible native contact form validation & submission
const contactForm = document.getElementById("contact-form");

if (contactForm) {
  const statusEl = document.getElementById("form-status");
  const submitBtn = contactForm.querySelector('[type="submit"]');
  const supportsUserInvalid = CSS.supports("selector(:user-invalid)");
  const dirtyState = new WeakMap();
  const flagged = new WeakSet();
  const announced = new WeakSet();

  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute("aria-describedby") || "")
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
    else el.removeAttribute("aria-describedby");
  };

  const announcer = document.createElement("div");
  announcer.setAttribute("aria-live", "polite");
  announcer.classList.add("visually-hidden");
  document.body.append(announcer);
  let announceTimer;
  let announcedField;

  const spokenText = (node) => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    copy
      .querySelectorAll('[role="img"][aria-label]')
      .forEach((n) => n.replaceWith(`${n.getAttribute("aria-label")}: `));
    return copy.textContent.replace(/\s+/g, " ").trim();
  };

  const announceError = (el) => {
    const error = document.getElementById(el.dataset.error);
    if (!error) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : "";
    clearTimeout(announceTimer);
    announcer.textContent = "";
    announcedField = el;
    announceTimer = setTimeout(() => {
      announcer.textContent = label + spokenText(error);
    }, 500);
  };

  const syncAria = (el, announce = false) => {
    if (!el.matches?.("input, select, textarea") || el.type === "hidden") return;

    const invalid = supportsUserInvalid
      ? el.matches(":user-invalid")
      : el.classList.contains("user-invalid-fallback");

    if (invalid) {
      if (announce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute("aria-invalid", "true");
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute("aria-invalid") !== "true") {
      el.setAttribute("aria-invalid", "false");
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        clearTimeout(announceTimer);
        announcer.textContent = "";
      }
    }
  };

  contactForm.querySelectorAll("input, select, textarea").forEach((el) => syncAria(el));

  if (!supportsUserInvalid) {
    const updateFallback = (el, announce) => {
      if (!el.checkValidity || el.type === "hidden") return;
      const valid = el.validity.valid;
      el.classList.toggle("user-invalid-fallback", !valid);
      el.classList.toggle("user-valid-fallback", valid);
      syncAria(el, announce);
    };

    contactForm.addEventListener(
      "blur",
      (e) => {
        const state = dirtyState.get(e.target) || { interacted: false, blurred: false };
        state.blurred = true;
        dirtyState.set(e.target, state);
        if (state.interacted) updateFallback(e.target, true);
      },
      true
    );

    contactForm.addEventListener("input", (e) => {
      const state = dirtyState.get(e.target) || { interacted: false, blurred: false };
      state.interacted = true;
      dirtyState.set(e.target, state);
      if (state.blurred) updateFallback(e.target, false);
    });

    contactForm.addEventListener("change", (e) => {
      const state = dirtyState.get(e.target) || { interacted: false, blurred: false };
      state.interacted = true;
      state.blurred = true;
      dirtyState.set(e.target, state);
      updateFallback(e.target, true);
    });

    contactForm.addEventListener(
      "invalid",
      (e) => {
        dirtyState.set(e.target, { interacted: true, blurred: true });
        announced.add(e.target);
        updateFallback(e.target, false);
      },
      true
    );
  } else {
    contactForm.addEventListener("blur", (e) => syncAria(e.target, true), true);
    contactForm.addEventListener("input", (e) => {
      if (e.target.hasAttribute("aria-invalid")) syncAria(e.target);
    });
    contactForm.addEventListener("change", (e) => syncAria(e.target, true), true);
    contactForm.addEventListener(
      "invalid",
      (e) => {
        announced.add(e.target);
        syncAria(e.target);
      },
      true
    );
  }

  contactForm.addEventListener("reset", () => {
    setTimeout(() => {
      contactForm.querySelectorAll("input, select, textarea").forEach((el) => {
        el.classList.remove("user-invalid-fallback", "user-valid-fallback");
        dirtyState.delete(el);
        syncAria(el);
      });
    });
  });

  contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!contactForm.checkValidity()) {
      contactForm.reportValidity();
      return;
    }

    const accessKey = contactForm.querySelector('input[name="access_key"]')?.value?.trim();
    const isWeb3Forms = contactForm.action.includes("api.web3forms.com");

    if (isWeb3Forms && (!accessKey || accessKey === "YOUR_WEB3FORMS_ACCESS_KEY")) {
      statusEl.hidden = false;
      statusEl.className = "form-status is-error";
      statusEl.innerHTML =
        '<strong>Almost ready:</strong> Add your free Web3Forms access key in <code>contact.html</code> to enable direct email delivery. In the meantime, please use our <a href="https://forms.office.com/r/DKSDecC4TQ" target="_blank" rel="noopener noreferrer">Microsoft Contact Form &rarr;</a>';
      return;
    }

    const originalLabel = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "Sending...";
    statusEl.hidden = true;

    try {
      const response = await fetch(contactForm.action, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(contactForm),
      });
      const data = await response.json().catch(() => ({}));

      if (response.ok && data.success !== false) {
        statusEl.hidden = false;
        statusEl.className = "form-status is-success";
        statusEl.textContent = "Thank you! Your message has been sent. We will reply to you soon.";
        contactForm.reset();
      } else {
        throw new Error(data.message || "Unable to send message.");
      }
    } catch (_) {
      statusEl.hidden = false;
      statusEl.className = "form-status is-error";
      statusEl.innerHTML =
        'We could not send your message right now. Please try again or use our <a href="https://forms.office.com/r/DKSDecC4TQ" target="_blank" rel="noopener noreferrer">Microsoft Contact Form &rarr;</a>';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  });
}
