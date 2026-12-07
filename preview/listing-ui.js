// Product-page presentation, catalogue refinements and shared preview interactions.
(() => {
  const t = (ru, en) => typeof RentEdition === "object" ? RentEdition.t(ru, en) : ru;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const icons = {
    left: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
    right: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>'
  };

  function section(titleRu, titleEn, content, className) {
    const wrapper = node("section", className);
    wrapper.append(node("h4", "listing-info-heading", t(titleRu, titleEn)), content);
    return wrapper;
  }

  function buildGallery(thumbnail, slug, bikeName) {
    const sourceImage = thumbnail?.querySelector("img");
    const gallery = node("section", "listing-gallery");
    gallery.setAttribute("aria-label", t("Фотографии байка", "Bike photos"));
    if (!sourceImage) {
      if (thumbnail) {
        thumbnail.classList.add("listing-gallery-empty");
        gallery.append(thumbnail);
      }
      gallery.append(node("p", "listing-gallery-empty-note", t("Фото скоро появится", "Photos coming soon")));
      return gallery;
    }

    const source = sourceImage.currentSrc || sourceImage.src;
    const extra = window.ananasListingGalleries?.[slug] || [];
    const labels = [
      ["Общий вид", "Full view"],
      ["Передняя часть", "Front details"],
      ["Посадка и задняя часть", "Seat and rear details"]
    ];
    const photos = [source, ...extra].map((src, index) => ({src, labels:labels[index] || labels[0]}));
    const stage = node("div", "listing-gallery-stage");
    const track = node("div", "listing-gallery-track");
    track.tabIndex = 0;
    track.setAttribute("role", "region");
    track.setAttribute("aria-label", t("Слайдер фотографий. Используйте стрелки влево и вправо.", "Photo slider. Use the left and right arrow keys."));
    const thumbs = node("div", "listing-gallery-thumbs");
    const counter = node("span", "listing-gallery-counter");
    counter.setAttribute("aria-live", "polite");
    let current = 0;
    let scrollFrame = 0;

    photos.forEach((photo, index) => {
      const label = t(...photo.labels);
      const slide = node("figure", "listing-gallery-slide");
      slide.setAttribute("aria-label", `${index + 1} / ${photos.length} · ${label}`);
      const image = index === 0 ? sourceImage : new Image();
      image.className = "listing-gallery-image is-full-view";
      image.src = photo.src;
      image.alt = `${bikeName} — ${label}`;
      image.loading = index === 0 ? "eager" : "lazy";
      image.decoding = "async";
      image.draggable = false;
      slide.append(image);
      track.append(slide);

      const thumb = node("button", "listing-gallery-thumb");
      thumb.type = "button";
      thumb.setAttribute("aria-label", t("Показать фото: ", "Show photo: ") + label);
      thumb.addEventListener("click", () => goTo(index));
      const thumbImage = new Image();
      thumbImage.src = photo.src;
      thumbImage.alt = "";
      thumbImage.draggable = false;
      thumb.append(thumbImage);
      thumbs.append(thumb);
    });

    function setCurrent(index) {
      current = Math.max(0, Math.min(index, photos.length - 1));
      counter.textContent = `${current + 1} / ${photos.length}`;
      [...track.children].forEach((slide, slideIndex) => slide.setAttribute("aria-hidden", String(slideIndex !== current)));
      [...thumbs.children].forEach((thumb, thumbIndex) => {
        if (thumbIndex === current) thumb.setAttribute("aria-current", "true");
        else thumb.removeAttribute("aria-current");
      });
    }
    function goTo(index) {
      const next = (index + photos.length) % photos.length;
      setCurrent(next);
      track.scrollTo({left:next * track.clientWidth, behavior:reducedMotion.matches ? "auto" : "smooth"});
    }
    function arrow(className, direction, labelRu, labelEn) {
      const button = node("button", "listing-gallery-arrow " + className);
      button.type = "button";
      button.innerHTML = icons[direction < 0 ? "left" : "right"];
      button.setAttribute("aria-label", t(labelRu, labelEn));
      button.addEventListener("click", () => goTo(current + direction));
      return button;
    }

    track.addEventListener("scroll", () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        if (track.clientWidth) setCurrent(Math.round(track.scrollLeft / track.clientWidth));
      });
    }, {passive:true});
    track.addEventListener("keydown", event => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      goTo(current + (event.key === "ArrowLeft" ? -1 : 1));
    });
    stage.append(track, arrow("is-previous", -1, "Предыдущее фото", "Previous photo"),
      arrow("is-next", 1, "Следующее фото", "Next photo"), counter);
    gallery.append(stage);
    if (photos.length > 1) gallery.append(thumbs);
    setCurrent(0);
    return gallery;
  }

  function enhanceListing(card) {
    if (card.dataset.listingEnhanced === "true") return;
    const body = card.querySelector(":scope > .bike-body");
    const head = body?.querySelector(":scope > .bike-head");
    const identity = head?.querySelector(".bike-id");
    const thumbnail = head?.querySelector(".thumbnail");
    if (!body || !identity || !thumbnail) return;
    const prices = body.querySelector(":scope > .fleet-prices, :scope > .fleet-dated-prices");
    const description = body.querySelector(":scope > .bike-description");
    const calendar = body.querySelector(":scope > .fleet-calendar");
    const actions = body.querySelector(":scope > .card-actions");
    const features = identity.querySelector(".fleet-features");
    const bikeName = identity.querySelector("h3")?.textContent || t("Байк", "Bike");
    const slug = new URL(location.href).searchParams.get("bike") || "";

    const overview = node("div", "listing-overview");
    const info = node("div", "listing-info");
    info.append(identity);
    if (features) info.append(section("В комплекте", "Included", features, "listing-included"));
    if (description) info.append(section("Описание", "About this bike", description, "listing-description"));
    if (prices) info.append(section("Стоимость аренды", "Rental rates", prices, "listing-rates"));
    if (actions) info.append(actions);
    overview.append(buildGallery(thumbnail, slug, bikeName), info);
    body.replaceChildren(overview);
    if (calendar) {
      calendar.classList.add("listing-availability");
      calendar.prepend(node("h4", "listing-calendar-title", t("График занятости", "Availability calendar")));
      body.append(calendar);
    }
    card.classList.add("listing-enhanced");
    card.dataset.listingEnhanced = "true";
  }

  const cards = document.getElementById("cards");
  const bikeCrumb = document.querySelector("[data-bike-crumb]");
  const bikeCrumbDivider = document.querySelector("[data-bike-crumb-divider]");
  const listingBack = document.querySelector("[data-listing-back]");

  function syncAvailability() {
    if (!cards) return;
    for (const card of cards.querySelectorAll(".bike-card")) {
      const thumbnail = card.querySelector(":scope > .bike-body > .bike-head > .thumbnail");
      const existing = card.querySelector(".availability-flag");
      const available = !card.classList.contains("focused") && Boolean(card.querySelector(".badge.available"));
      if (!available || !thumbnail) {
        existing?.remove();
        continue;
      }
      if (existing) continue;
      const flag = node("span", "availability-flag");
      flag.innerHTML = icons.check;
      flag.append(node("span", "availability-flag-label", t("Доступно сегодня", "Available today")));
      thumbnail.append(flag);
    }
  }

  const receiptPage = document.getElementById("receipt-page");
  function syncListing() {
    const focused = cards?.querySelector(".bike-card.focused");
    const isRequest = Boolean(receiptPage && !receiptPage.hidden);
    const isListing = Boolean(focused) && !isRequest;
    document.body.classList.toggle("request-view", isRequest);
    document.body.classList.toggle("listing-view", isListing);
    if (focused) enhanceListing(focused);
    const bikeName = focused?.querySelector(".bike-id h3")?.textContent || "";
    const currentCrumb = isRequest ? t("Связаться по заявке", "Contact about a request") : bikeName;
    if (bikeCrumb) {
      bikeCrumb.hidden = !isListing && !isRequest;
      bikeCrumb.textContent = currentCrumb;
    }
    if (bikeCrumbDivider) bikeCrumbDivider.hidden = !isListing && !isRequest;
    if (listingBack) listingBack.hidden = !isListing;
    syncAvailability();
  }

  const result = document.getElementById("result");
  const entryPoint = document.querySelector(".rental-entry-point");
  if (result && entryPoint) result.after(entryPoint);
  if (cards) {
    new MutationObserver(syncListing).observe(cards, {childList:true});
    syncListing();
  }
  if (receiptPage) {
    new MutationObserver(syncListing).observe(receiptPage, {attributes:true, attributeFilter:["hidden"]});
    syncListing();
  }
  listingBack?.addEventListener("click", () => document.getElementById("all-bikes")?.click());
  document.addEventListener("rentlanguagechange", () => {
    for (const label of document.querySelectorAll(".availability-flag-label")) {
      label.textContent = t("Доступно сегодня", "Available today");
    }
    syncListing();
  });

  const reviews = document.querySelector(".reviews-track");
  if (reviews) {
    const items = [...reviews.querySelectorAll(".review-card")];
    const currentLabel = document.querySelector("[data-review-current]");
    let current = 0;
    let scrollFrame = 0;
    const step = () => {
      const gap = Number.parseFloat(getComputedStyle(reviews).columnGap) || 0;
      return (items[0]?.getBoundingClientRect().width || reviews.clientWidth) + gap;
    };
    const setCurrent = index => {
      current = Math.max(0, Math.min(index, items.length - 1));
      if (currentLabel) currentLabel.textContent = String(current + 1);
    };
    const goTo = index => {
      const next = (index + items.length) % items.length;
      setCurrent(next);
      reviews.scrollTo({left:next * step(), behavior:reducedMotion.matches ? "auto" : "smooth"});
    };
    document.querySelector("[data-review-previous]")?.addEventListener("click", () => goTo(current - 1));
    document.querySelector("[data-review-next]")?.addEventListener("click", () => goTo(current + 1));
    reviews.addEventListener("scroll", () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        if (step()) setCurrent(Math.round(reviews.scrollLeft / step()));
      });
    }, {passive:true});
    reviews.addEventListener("keydown", event => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      goTo(current + (event.key === "ArrowLeft" ? -1 : 1));
    });
  }

  const guide = document.querySelector(".travel-guide");
  if (guide) {
    for (const detail of guide.querySelectorAll("details")) {
      detail.addEventListener("toggle", () => {
        if (!detail.open) return;
        for (const other of guide.querySelectorAll("details[open]")) {
          if (other !== detail) other.open = false;
        }
      });
    }
  }

  const contact = document.querySelector("[data-quick-contact]");
  if (contact) {
    const toggle = contact.querySelector("[data-contact-toggle]");
    const panel = contact.querySelector(".quick-contact-panel");
    const closeButton = contact.querySelector("[data-contact-close]");
    const close = (restoreFocus = false) => {
      if (panel.hidden) return;
      panel.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
      if (restoreFocus) toggle.focus({preventScroll:true});
    };
    const open = () => {
      panel.hidden = false;
      toggle.setAttribute("aria-expanded", "true");
      closeButton.focus({preventScroll:true});
    };
    toggle.addEventListener("click", () => panel.hidden ? open() : close(true));
    closeButton.addEventListener("click", () => close(true));
    document.addEventListener("click", event => {
      if (!contact.contains(event.target)) close();
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && !panel.hidden) {
        event.preventDefault();
        close(true);
      }
    });
    for (const link of panel.querySelectorAll("a")) link.addEventListener("click", () => close());
  }
})();
