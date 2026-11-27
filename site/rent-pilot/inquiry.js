"use strict";

(() => {
  const t = RentEdition.t;
  const mounted = document.body.dataset.sitePilot === "owner";
  const guest = document.body.dataset.sitePilot === "guest";
  const publicSite = document.body.dataset.sitePilot === "public";
  const tags = new URLSearchParams(location.search);
  const facebook = publicSite && tags.get("utm_source") === "facebook" && tags.get("utm_medium") === "paid_social";
  const campaign = tags.get("utm_campaign") || "";
  const prefix = {guest:"/rent-pilot/guest-api/", owner:"/api/site-pilot/", public:"/rent/api/"}[document.body.dataset.sitePilot] || "/api/";
  const invite = guest ? /^#invite=([A-Za-z0-9_-]{43})$/.exec(location.hash)?.[1] : undefined;
  if (guest) window.addEventListener("hashchange", () => location.reload());
  const panel = document.getElementById("inquiry");
  const title = document.getElementById("inquiry-title");
  const form = document.getElementById("inquiry-form");
  const name = document.getElementById("inquiry-name");
  const contact = document.getElementById("inquiry-contact");
  const send = document.getElementById("inquiry-send");
  const status = document.getElementById("inquiry-status");
  const another = document.getElementById("inquiry-another");
  const receiptTools = document.getElementById("receipt-tools");
  const receiptNumber = document.getElementById("receipt-number");
  const returnButton = document.getElementById("inquiry-close");
  const attempts = new Map();
  const validReceipt = /^R-[0-9A-F]{10}$/;
  let current;

  const chats = document.getElementById('booking-chats');
  function renderChats() {
    if (!chats || !current) return;
    chats.hidden = !publicSite || current.demo || Boolean(current.attempt.terminal);
    if (chats.hidden) return;
    const {item, data, attempt} = current;
    const format = day => new Intl.DateTimeFormat(RentEdition.locale,{dateStyle:'medium',timeZone:'UTC'})
      .format(new Date(day+'T00:00:00Z'));
    const message = t('Здравствуйте! Хочу забронировать ','Hello! I’d like to book ') + item.name +
      t(' с ',' from ') + format(data.start) + t(' по ',' through ') + format(data.end) + '.' +
      (attempt.reference ? t(' Моя заявка ',' My inquiry ') + attempt.reference + '.' : '') +
      t(' Подскажите, пожалуйста, условия получения.',' Could you confirm the pick-up details?');
    for (const link of chats.querySelectorAll('a[data-chat]')) {
      const url = new URL(link.dataset.chat);
      url.searchParams.set('text',message);
      link.href = url.href;
    }
  }

  function renderReceipt() {
    if (!receiptTools) return;
    const reference = current.attempt.reference;
    receiptTools.hidden = !reference;
    receiptNumber.value = reference || "";
    receiptNumber.hidden = !reference || current.copyState !== "manual";
    document.getElementById("receipt-feedback").textContent = !reference ? "" :
      current.copyState === "copied" ? t("Номер скопирован.", "Reference copied.") :
      current.copyState === "manual" ? t("Номер выделен. Нажмите «Копировать».", "Reference selected. Choose Copy.") : "";
  }
  document.getElementById("copy-reference")?.addEventListener("click", async () => {
    const inquiry = current;
    const reference = inquiry?.attempt.reference;
    if (!reference) return;
    try {
      await navigator.clipboard.writeText(reference);
      if (current !== inquiry || current.attempt.reference !== reference) return;
      current.copyState = "copied";
      renderReceipt();
    } catch {
      if (current !== inquiry || current.attempt.reference !== reference) return;
      current.copyState = "manual";
      renderReceipt();
      receiptNumber.focus();
      receiptNumber.select();
    }
  });

  if (mounted || guest) {
    document.querySelectorAll('a[href^="#"]').forEach(link => {
      link.addEventListener("click", event => {
        const target = document.getElementById(link.getAttribute("href").slice(1));
        if (target) { event.preventDefault(); target.scrollIntoView(); }
      });
    });
  }

  function request(route, options = {}) {
    const headers = new Headers(options.headers);
    headers.set("Accept", "application/json");
    if (guest && invite) headers.set("X-Ananas-Guest", invite);
    if (mounted) {
      let auth;
      try {
        if (window.parent !== window) auth = window.parent.Telegram?.WebApp?.initData;
      } catch { /* Access requires the same origin as the Mini App. */ }
      if (!auth) throw new Error("Pilot authorization unavailable");
      headers.set("X-Telegram-Init-Data", auth);
    }
    const send = mounted ? window.parent.AnanasSessionFetch || fetch : fetch;
    return send(prefix + route, {...options, headers, credentials:"omit", cache:"no-store", redirect:"error"});
  }

  function uploadCover(image, item) {
    const path = encodeURIComponent(item.slug) + "/" + item.photo + ".jpg";
    if (!mounted && !guest && !publicSite) {
      image.src = "/api/draft-photos/" + path;
      return;
    }
    const query = new URLSearchParams({slug:item.slug, marker:item.photo});
    (async () => {
      const reply = await request("photo?" + query);
      if (!reply.ok) throw new Error("Photo unavailable");
      const {image:bytes} = await reply.json();
      if (typeof bytes !== "string" || !bytes || bytes.length > 470000) throw new Error("Invalid photo");
      image.src = "data:image/jpeg;base64," + bytes;
    })().catch(() => image.dispatchEvent(new Event("error")));
  }

  function mode(data) {
    return data.inquiries_enabled === true && typeof window.ananasDemoCatalog !== "function";
  }

  function showMode(data) {
    const active = mode(data), note = document.getElementById("pilot-note");
    // The offline file and earlier catalogue servers support copy-only selection.
    document.getElementById("access-note").hidden = active;
    note.hidden = !active || guest || publicSite;
    if (active) {
      document.getElementById("demo-label").hidden = true;
      note.textContent = data.demo ? t("Учебный гараж · тестовые байки, тарифы и заявки","Demo garage · sample bikes, rates and inquiries") :
        t("Закрытый каталог · заявки видит владелец","Private catalogue · inquiries go to the owner");
    }
  }

  // Only the random key and receipt survive a reload in this tab. Contact details stay in memory.
  function attemptFor(slot) {
    if (attempts.has(slot)) return attempts.get(slot);
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(slot)); } catch { /* storage may be disabled */ }
    if (!saved || !/^[0-9a-f]{32}$/.test(saved.key) ||
        (saved.reference && !validReceipt.test(saved.reference))) saved = {};
    const attempt = {key:saved.key || Array.from(crypto.getRandomValues(new Uint8Array(16)),
      byte => byte.toString(16).padStart(2, "0")).join(""), reference:saved.reference, busy:false};
    attempts.set(slot, attempt);
    return attempt;
  }
  function remember(slot, attempt) {
    try { sessionStorage.setItem(slot, JSON.stringify({key:attempt.key, reference:attempt.reference})); }
    catch { /* in-memory retries still reuse the key */ }
  }

  function render() {
    const {attempt, demo} = current;
    const receipt = attempt.reference;
    title.textContent = receipt ? t("Заявка ","Inquiry ") + receipt : publicSite
      ? t("Заявка на бронь","Booking request") : t("Заявка в прокат","Rental inquiry");
    form.hidden = Boolean(receipt);
    another.hidden = !receipt;
    renderChats(); renderReceipt();
    send.disabled = attempt.busy || Boolean(attempt.terminal);
    name.readOnly = contact.readOnly = attempt.busy || Boolean(attempt.payload);
    send.textContent = attempt.busy ? t("Отправляем…","Sending…") : attempt.payload ? t("Повторить отправку","Retry submission") : t("Отправить заявку","Send inquiry");
    status.textContent = receipt ? (demo ? t("Учебный гараж принял тестовую заявку.","The demo garage received your test inquiry.") :
      t("Заявка передана владельцу. Бронь появится после его подтверждения.","Your inquiry has reached the owner. Your booking is confirmed once the owner agrees the details.")) :
      attempt.busy ? t("Ждём номер заявки…","Waiting for your reference…") : attempt.message ? t(...attempt.message) : "";
    returnButton.textContent = attempt.terminal ? t("Проверить даты заново","Check dates again") : t("Вернуться к байкам","Back to bikes");
  }

  function open(button, item, data, getSummary) {
    const scope = guest ? "guest-" + data.guest_revision : publicSite ? "public" : mounted ? "owner" : data.demo ? "demo" : "local";
    const slot = ["ananas-inquiry-v1", scope,
      item.slug, data.start, data.end].join("/");
    const attempt = attemptFor(slot);
    current = {button, item, data, slot, attempt, demo:data.demo, getSummary};
    const summary = getSummary();
    document.getElementById("inquiry-bike").textContent = item.name;
    const cover = document.getElementById("inquiry-cover");
    cover.replaceChildren();
    cover.hidden = !summary.photo;
    if (summary.photo) {
      const image = document.createElement("img");
      image.src = summary.photo;
      image.alt = "";
      image.addEventListener("error", () => { cover.hidden = true; });
      cover.append(image);
    }
    name.value = attempt.payload?.name || "";
    contact.value = attempt.payload?.contact || "";
    name.setCustomValidity(""); contact.setCustomValidity("");
    panel.hidden = false;
    updateLanguage(summary);
    title.focus();
  }

  function updateLanguage(summary) {
    if (!current) return;
    summary = summary || current.getSummary();
    document.getElementById("inquiry-dates").textContent = summary.dates;
    document.getElementById("inquiry-prices").replaceChildren(...summary.rows);
    document.getElementById("inquiry-explanation").textContent = current.demo ?
      t("Для тестовой отправки подойдут вымышленное имя и контакт.","Use a sample name and contact for this test inquiry.") :
      t("Прокат свяжется с вами, чтобы согласовать выдачу и подтвердить бронь.","The rental team will contact you to arrange pick-up and confirm your booking.");
    name.setCustomValidity(""); contact.setCustomValidity("");
    render();
  }
  function hide() {
    current = null;
    panel.hidden = true;
    form.reset();
  }
  another.addEventListener("click", () => {
    if (!current?.attempt.reference) return;
    attempts.delete(current.slot);
    try { sessionStorage.removeItem(current.slot); } catch { /* optional storage */ }
    current.attempt = attemptFor(current.slot);
    current.copyState = "";
    form.reset();
    render();
    name.focus();
  });
  returnButton.addEventListener("click", () => {
    const {button, attempt, item} = current;
    hide();
    if (attempt.terminal) document.getElementById("search").requestSubmit();
    else (button.isConnected ? button : [...document.querySelectorAll("[data-enquire]")].find(el => el.dataset.enquire === item.slug))?.focus();
  });
  for (const input of [name, contact]) {
    input.addEventListener("input", () => input.setCustomValidity(""));
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!current) return;
    const {attempt, slot, item, data} = current;
    if (attempt.busy || attempt.reference || attempt.terminal) return;
    name.setCustomValidity(name.value.trim() ? "" : t("Введите имя.","Enter your name."));
    contact.setCustomValidity(contact.value.trim() ? "" : t("Оставьте телефон или Telegram.","Enter a phone number or Telegram contact."));
    if (!form.reportValidity()) return;
    attempt.payload ??= {request_key:attempt.key, slug:item.slug, start:data.start, end:data.end,
      name:name.value.trim(), contact:contact.value.trim(),
      ...(facebook ? {facebook_campaign:/^[0-9]{1,32}$/.test(campaign) ? campaign : ""} : {})};
    remember(slot, attempt);
    attempt.busy = true;
    render();
    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), 12000);
    try {
      const reply = await request("inquiries", {method:"POST", signal:abort.signal,
        headers:{"Content-Type":"application/json"}, body:JSON.stringify(attempt.payload)});
      if (reply.status === 400) {
        attempt.payload = null;
        attempt.message = ["Проверьте имя, контакт и даты поездки.","Check your name, contact and rental dates."];
      } else if (reply.status === 409) {
        const response = await reply.json();
        if (response.error === "request_changed") {
          attempt.payload = null;
          attempt.message = ["Для этой отправки введите имя и контакт из первоначальной заявки.","Use the same name and contact as in your original inquiry."];
        } else {
          attempt.terminal = true;
          attempt.message = ["Условия изменились. Проверьте байк на выбранные даты ещё раз.","Availability has changed. Check this bike and your dates again."];
          attempts.delete(slot);
          try { sessionStorage.removeItem(slot); } catch { /* optional storage */ }
        }
      } else if (reply.status === 403 || reply.status === 401) {
        if (guest) {
          document.dispatchEvent(new Event("rentguestunavailable"));
          return;
        }
        attempt.payload = null;
        attempt.message = mounted ? ["Откройте закрытую проверку заново из гаража.","Reopen the private preview from your garage."] : ["Приём заявок сейчас закрыт.","Inquiries are currently closed."];
      } else if (publicSite && reply.status === 429) {
        attempt.payload = null;
        attempt.message = ["За короткое время отправлено слишком много заявок. Попробуйте позже.", "Too many booking requests in a short time. Please try again later."];
      } else if (guest && reply.status === 429) {
        attempt.payload = null;
        attempt.message = ["За последний час по этой ссылке отправили много заявок. Попробуйте позже или свяжитесь с прокатом.", "This link has received too many inquiries in the past hour. Try again later or contact the rental team."];
      } else {
        if (!reply.ok) throw new Error("No receipt");
        const response = await reply.json();
        if (!validReceipt.test(response.reference)) throw new Error("Invalid receipt");
        attempt.reference = response.reference;
        attempt.payload = null;
        remember(slot, attempt);
      }
    } catch {
      attempt.message = ["Номер заявки пока не получен. Повторите отправку, чтобы проверить результат.","No reference has arrived yet. Retry to check whether the inquiry was received."];
    } finally {
      clearTimeout(timeout);
      attempt.busy = false;
      if (current?.attempt === attempt) {
        render();
        if (attempt.reference) {
          form.reset();
          title.focus();
        }
      }
    }
  });
  window.AnanasVisit = {request, uploadCover, mode, showMode, open, hide, updateLanguage};
})();
