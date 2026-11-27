"use strict";

const form = document.getElementById("search");
const startField = document.getElementById("start");
const endField = document.getElementById("end");
const result = document.getElementById("result");
const statusLine = document.getElementById("search-status");
const cards = document.getElementById("cards");
const dateMessage = document.getElementById("date-message");
const dateToggle = document.getElementById("dates-toggle");
const dateControls = document.getElementById("date-controls");
const clearDates = document.getElementById("clear-dates");
const compactDates = window.matchMedia("(max-width: 739px)");
const note = document.getElementById("catalog-note");
const draft = document.getElementById("draft");
const draftText = document.getElementById("draft-text");
const copyButton = document.getElementById("copy-draft");
const bangkokDate = new Intl.DateTimeFormat("sv-SE", {timeZone: "Asia/Bangkok"});
const translate = RentEdition.t;
const plural = new Intl.PluralRules("ru");
const availability = {
  available: ["Свободен", "Available"],
  on_request: ["Уточнить наличие", "Check availability"],
  busy: ["Занят", "Booked"]
};
const sizes = {small: ["Маленький байк", "Small bike"], medium: ["Средний байк", "Mid-size bike"], large: ["Большой байк", "Large bike"]};
const rank = {available: 0, on_request: 1, busy: 2};
const uploadedCover = /^upload-[a-f0-9]{64}$/;
let searchNumber = 0;
let controller;
let focusAfterDraft;
let activeResults, draftSelection;
let browsing = false;
const notices = new Map();
const guestCatalogue = document.body.dataset.sitePilot === "guest";
const publicCatalogue = document.body.dataset.sitePilot === "public";
const allBikes = document.getElementById("all-bikes");
const retryBrowse = document.getElementById("retry-browse");
const sizeFilter = document.getElementById("size-filter");
const sizeSelect = document.getElementById("bike-size");
retryBrowse.addEventListener("click", () => loadCatalog());
allBikes.addEventListener("click", event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
  history.replaceState(null, "", allBikes.href);
  event.preventDefault();
  (dateControls.hidden ? dateToggle : startField).focus({preventScroll:true});
  if (browsing) loadCatalog();
  else form.requestSubmit();
});
function notice(el, ru, en) {
  notices.set(el, [ru, en]);
  el.textContent = translate(ru, en);
}

function numberOfDays(start, end) {
  return Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1;
}
function afterDays(day, count) {
  const value = new Date(day + "T00:00:00Z");
  value.setUTCDate(value.getUTCDate() + count);
  return value.toISOString().slice(0, 10);
}
function displayDate(day) {
  return new Intl.DateTimeFormat(RentEdition.locale, {dateStyle:"medium", timeZone:"UTC"}).format(new Date(day + "T00:00:00Z"));
}
function displayPeriod(start, end) {
  return start === end ? displayDate(start) : displayDate(start) + " — " + displayDate(end);
}
function setDateControls(expanded) {
  dateControls.hidden = !expanded;
  dateToggle.setAttribute("aria-expanded", String(expanded));
  document.getElementById("dates-toggle-action").textContent = expanded ? translate("Свернуть","Close") :
    publicCatalogue && (!startField.value || !endField.value) ? translate("Выбрать","Choose") : translate("Изменить","Edit");
}
dateToggle.addEventListener("click", () => setDateControls(dateControls.hidden));
compactDates.addEventListener("change", () => setDateControls(
  !compactDates.matches || browsing || result.hidden || dateControls.contains(document.activeElement)));
function selectedPeriod(start, end) {
  const formatter = new Intl.DateTimeFormat(RentEdition.locale, {day:"numeric", month:"short", year:"numeric", timeZone:"UTC"});
  return formatter.formatRange(new Date(start + "T00:00:00Z"), new Date(end + "T00:00:00Z"));
}
function duration(days) {
  const unit = {one: "день", few: "дня", many: "дней"}[plural.select(days)] || "дней";
  return days + " " + translate(unit, days === 1 ? "day" : "days");
}
function baht(value) {
  return new Intl.NumberFormat(RentEdition.locale, {maximumFractionDigits:2}).format(value / 100) + " ฿";
}
function node(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function showDraft(button, item, data) {
  window.AnanasVisit.hide();
  focusAfterDraft = button;
  draftSelection = {item, data};
  renderDraft(item, data);
  notice(document.getElementById("copy-status"), "", "");
  draft.hidden = false;
  document.getElementById("draft-title").focus();
}
function renderDraft(item, data) {
  const period = displayPeriod(data.start, data.end);
  const pricing = item.rate_minor === null ? translate("Стоимость за период уточнить","Rate on request") :
    (item.monthly_estimate ? translate("Ориентир за период ","Estimated total ") : translate("Стоимость за период ","Rental total ")) + baht(item.rate_minor);
  const deposit = item.deposit_minor === null ? translate("Залог уточнить","Deposit on request") : translate("Залог ","Deposit ") + baht(item.deposit_minor);
  const lines = [item.name, period + " · " + duration(data.days), translate(...availability[item.availability]), pricing, deposit];
  if (data.demo) lines.unshift(translate("Демонстрационный подбор","Demo selection"));
  draftText.value = lines.join("\n");
  copyButton.textContent = translate("Скопировать","Copy selection");
}
copyButton.addEventListener("click", async () => {
  const feedback = document.getElementById("copy-status");
  try {
    await navigator.clipboard.writeText(draftText.value);
    notice(feedback, "Подбор скопирован.", "Selection copied.");
  } catch {
    draftText.focus();
    draftText.select();
    notice(feedback, "Текст выделен. Используйте команду «Копировать».", "Text selected. Use Copy on your device.");
  }
});
document.getElementById("close-draft").addEventListener("click", () => {
  draft.hidden = true;
  focusAfterDraft?.focus();
});

function rateLine(label, value) {
  const row = node("div", "money-row");
  row.append(node("dt", "", label), node("dd", "", value));
  return row;
}
function bikeCard(item, data, undated) {
  const card = node("article", "bike-card");
  const head = node("div", "bike-head");
  const identity = node("div", "bike-id");
  identity.append(node("h3", "", item.name));
  if (item.rented_until) identity.append(node("span", "badge busy",
    translate("В аренде до ", "Rented through ") + displayDate(item.rented_until)));
  if (!undated) identity.append(node("span", "badge " + item.availability, translate(...availability[item.availability])));
  if (item.size !== null) identity.append(node("small", "bike-size", translate(...sizes[item.size])));
  const thumbnail = node("div", "thumbnail");
  const fallback = node("div", "photo-fallback");
  fallback.setAttribute("role", "img");
  fallback.setAttribute("aria-label", translate("Фото отсутствует","No photo"));
  fallback.append(node("span", "camera-mark"));
  thumbnail.append(fallback);
  head.append(thumbnail, identity);
  if (item.photo) {
    const image = node("img", item.photo === "adv" ? "bike-photo" : "bike-photo owner-cover");
    image.alt = item.name;
    image.loading = "lazy";
    image.addEventListener("load", () => { fallback.hidden = true; }, {once:true});
    image.addEventListener("error", () => { image.remove(); fallback.hidden = false; }, {once:true});
    if (item.photo === "adv") image.src = document.getElementById("adv-cover").content.querySelector("img").src;
    else window.AnanasVisit.uploadCover(image, item);
    thumbnail.append(image);
  }
  const body = node("div", "bike-body");
  body.append(head);
  card.append(body);
  if (undated) {
    card.classList.add("undated");
    const choose = node("button", "action select-bike", translate("Выбрать даты", "Choose dates"));
    choose.type = "button";
    choose.dataset.chooseDates = item.slug;
    choose.setAttribute("aria-label", translate("Выбрать даты для ", "Choose dates for ") + item.name);
    choose.addEventListener("click", () => {
      const url = new URL(location.href);
      url.searchParams.set("bike", item.slug);
      history.replaceState(null, "", url);
      showResults(data);
      setDateControls(true);
      (startField.value && !endField.value ? endField : startField).focus();
    });
    body.append(choose);
    return card;
  }
  const prices = node("dl", "prices");
  function priceRows() {
    const label = item.monthly_estimate ? translate("Ориентир за ","Estimate for ") : translate("За ","For ");
    const quote = amount => amount === null ? translate("По запросу","On request") : baht(amount);
    return [rateLine(label + duration(data.days), quote(item.rate_minor)),
      rateLine(translate("Возвратный залог","Refundable deposit"), quote(item.deposit_minor))];
  }
  prices.append(...priceRows());
  body.append(prices);
  if (item.availability !== "busy") {
    const actions = node("div", "card-actions");
    if (window.AnanasVisit.mode(data)) {
      const apply = node("button", "action forest", publicCatalogue
        ? translate("Запросить бронь","Request booking") : translate("Оставить заявку","Enquire"));
      apply.type = "button";
      apply.setAttribute("aria-label", (publicCatalogue ? translate("Запросить бронь на ","Request booking for ")
        : translate("Оставить заявку на ","Enquire about ")) + item.name);
      apply.dataset.enquire = item.slug;
      apply.addEventListener("click", () => {
        draft.hidden = true;
        window.AnanasVisit.open(apply, item, data, () => ({
          dates:displayPeriod(data.start, data.end) + " · " + duration(data.days),
          photo:head.querySelector("img")?.currentSrc,
          rows:[
            rateLine(translate("Наличие","Availability"), translate(...availability[item.availability])),
            ...priceRows()
          ]
        }));
      });
      actions.append(apply);
    }
    const select = node("button", "action select-bike", translate("Собрать подбор","Save selection"));
    select.type = "button";
    select.setAttribute("aria-label", translate("Собрать подбор для ","Save selection for ") + item.name);
    select.dataset.select = item.slug;
    select.addEventListener("click", () => showDraft(select, item, data));
    actions.append(select);
    body.append(actions);
  }
  return card;
}

function validPrice(value) {
  return value === null || (Number.isSafeInteger(value) && value >= 0);
}
function validBike(item) {
  return item && typeof item.name === "string" && item.name.trim() && typeof item.slug === "string"
    && (item.size === null || Object.hasOwn(sizes, item.size))
    && (item.photo === null || item.photo === "adv" || typeof item.photo === "string" && uploadedCover.test(item.photo));
}
function validItem(item) {
  return validBike(item) && Object.hasOwn(availability, item.availability) && validPrice(item.rate_minor)
    && validPrice(item.deposit_minor) && typeof item.monthly_estimate === "boolean";
}
function showGarage(data, changingLanguage) {
  const stock = document.getElementById("garage-stock");
  const list = document.getElementById("garage-bikes");
  const mounted = document.body.dataset.sitePilot === "owner" && window.parent !== window;
  const bikes = mounted && Array.isArray(data.garage_bikes) ? data.garage_bikes : [];
  list.replaceChildren();
  stock.hidden = !bikes.length;
  if (!changingLanguage) stock.open = Boolean(bikes.length && !data.items.length);
  document.getElementById("garage-count").textContent = bikes.length;
  const counts = new Map();
  for (const bike of bikes) counts.set(bike.name, (counts.get(bike.name) || 0) + 1);
  for (const bike of bikes) {
    const row = node("article","garage-bike");
    const identity = node("div","garage-bike-id");
    const needsCard = bike.state === "needs_card";
    const name = counts.get(bike.name) > 1 ? bike.name + " · #" + bike.id : bike.name;
    identity.append(node("h3","",name), node("p","garage-state", needsCard
      ? translate("Можно подготовить карточку для сайта","Ready for a website listing")
      : translate("Ожидает сверки в гараже","Garage review needed")));
    const action = node("button","action select-bike", needsCard ? translate("Подготовить карточку","Prepare listing") :
      translate("Сверить в гараже","Review in garage"));
    action.type = "button";
    action.dataset.ownerBikeId = bike.id;
    action.setAttribute("aria-label", action.textContent + " · " + name);
    action.addEventListener("click", () => {
      // WebKit needs the iframe's call frame to identify the sender. Keep this call out of tail position.
      window.parent.postMessage({type:"ananas:prepare-bike",id:bike.id}, window.parent.location.origin);
    });
    row.append(identity, action);
    list.append(row);
  }
  return bikes.length;
}

function showResults(data, start, end, changingLanguage = false) {
  const undated = publicCatalogue && start === undefined;
  if (!data || typeof data.demo !== "boolean" || !Array.isArray(data.items)
      || (guestCatalogue && (!Number.isSafeInteger(data.guest_revision) || data.guest_revision <= 0))
      || (undated ? data.demo || !data.items.every(validBike) : data.start !== start || data.end !== end
        || data.days !== numberOfDays(start, end) || !data.items.every(validItem))) {
    throw new Error("Invalid catalog response");
  }
  activeResults = data;
  document.getElementById("period").textContent = undated ? "" : displayPeriod(start, end);
  updateDateSummary();
  document.getElementById("demo-label").hidden = !data.demo;
  window.AnanasVisit.showMode(data);
  if (undated) document.getElementById("access-note").hidden = true;
  const catalogUrl = new URL(location.href);
  const focusedListing = publicCatalogue && catalogUrl.searchParams.has("bike");
  const items = focusedListing ? data.items.filter(item => item.slug === catalogUrl.searchParams.get("bike")) :
    undated ? data.items : [...data.items].sort((a, b) => rank[a.availability] - rank[b.availability]);
  allBikes.hidden = !focusedListing;
  if (focusedListing) {
    catalogUrl.searchParams.delete("bike");
    allBikes.href = catalogUrl.href;
  }
  const ownerCount = showGarage(data, changingLanguage);
  const preparing = ownerCount > 0 && !items.length;
  document.getElementById("result-title").textContent = focusedListing ? translate("Байк по ссылке","Selected bike") :
    preparing ? translate("Подготовка каталога","Prepare your catalogue") : translate("Наши байки","Our bikes");
  cards.replaceChildren(...items.map(item => bikeCard(item, data, undated)));
  note.hidden = false;
  if (!items.length) {
    if (focusedListing) {
      note.textContent = translate("Карточка по этой ссылке сейчас недоступна.", "This listing is currently unavailable.");
    } else if (preparing) {
      note.textContent = translate("Выберите байк из гаража, чтобы подготовить его к показу.",
        "Choose a bike from your garage to prepare its listing.");
    } else if (Array.isArray(data.garage_bikes) && document.body.dataset.sitePilot === "owner") {
      note.textContent = translate("В гараже пока нет байков. Добавьте технику в гараж, чтобы подготовить карточку для сайта.",
        "There are no bikes in your garage yet. Add a bike in the garage to prepare its website listing.");
    } else if (publicCatalogue) {
      note.textContent = translate("Сейчас нет байков для онлайн-бронирования. Загляните позже.",
        "There are currently no bikes listed for online booking. Please check back soon.");
    } else {
      note.textContent = translate("По этому запросу каталог пока пуст. Карточки для показа ещё не выбраны.",
        "No bikes have been listed in this catalogue yet.");
    }
  } else {
    note.hidden = true;
  }
  if (sizeFilter) {
    const present = new Set(items.map(item => item.size));
    const choices = Object.keys(sizes).filter(size => present.has(size));
    const previous = sizeSelect.value;
    sizeFilter.hidden = focusedListing || choices.length < 2;
    sizeSelect.replaceChildren(new Option(translate("Все размеры", "All sizes"), ""),
      ...choices.map(size => new Option(translate(...sizes[size]), size)));
    sizeSelect.value = !sizeFilter.hidden && choices.includes(previous) ? previous : "";
    sizeSelect.onchange = () => updateVisibleCards(items, focusedListing);
  }
  updateVisibleCards(items, focusedListing);
  result.hidden = false;
  if (!undated && !changingLanguage && compactDates.matches) {
    const returnFocus = dateControls.contains(document.activeElement);
    setDateControls(false);
    if (returnFocus) dateToggle.focus({preventScroll:true});
  }
}

function updateVisibleCards(items, focusedListing) {
  const size = sizeSelect?.value;
  const visible = size ? items.filter(item => item.size === size) : items;
  if (sizeSelect) {
    items.forEach((item, index) => { cards.children[index].hidden = Boolean(size && item.size !== size); });
  }
  const count = document.getElementById("result-count");
  count.textContent = visible.length;
  count.hidden = !visible.length || focusedListing;
  if (visible.length) {
    const allBusy = !focusedListing && visible.every(item => item.availability === "busy");
    note.hidden = !allBusy;
    if (allBusy) note.textContent = translate("Все байки в подборке заняты. Попробуйте другие даты.",
      "All these bikes are booked. Try different dates.");
  }
  notice(statusLine, visible.length ? "Моделей в подборке — " + visible.length : "Подбор завершён.",
    visible.length ? "Models found: " + visible.length : "Search complete.");
}
function updateDateSummary() {
  const period = document.getElementById("selected-period");
  period.textContent = startField.value && endField.value && startField.value <= endField.value
    ? selectedPeriod(startField.value, endField.value) : "";
  endField.min = startField.value || bangkokDate.format(new Date());
  clearDates.hidden = !publicCatalogue || !(startField.value || endField.value);
}
function clearSearch() {
  searchNumber++;
  controller?.abort();
  result.hidden = true;
  activeResults = null;
  draftSelection = null;
  draft.hidden = true;
  window.AnanasVisit.hide();
  cards.replaceChildren();
  notice(statusLine, "", "");
  dateMessage.hidden = true;
  retryBrowse.hidden = true;
  updateDateSummary();
}
function datesEdited() {
  if (!publicCatalogue) clearSearch();
  else if (browsing) updateDateSummary();
  else loadCatalog();
}
form.addEventListener("input", datesEdited);
clearDates.addEventListener("click", () => {
  startField.value = endField.value = "";
  datesEdited();
  setDateControls(true);
  startField.focus();
});
function closeGuestCatalogue() {
  clearSearch();
  document.getElementById("dates").hidden = true;
  document.getElementById("access-note").hidden = true;
  document.getElementById("guest-unavailable").hidden = false;
}
if (guestCatalogue) {
  document.addEventListener("rentguestunavailable", closeGuestCatalogue);
}
if (guestCatalogue || publicCatalogue)
  window.addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
form.addEventListener("submit", event => {
  event.preventDefault();
  startField.min = bangkokDate.format(new Date());
  startField.max = endField.max = afterDays(startField.min, window.ananasDemoDays ?? 366);
  if (form.reportValidity()) loadCatalog(startField.value, endField.value);
});
async function loadCatalog(start, end) {
  clearSearch();
  browsing = start === undefined;
  const current = searchNumber;
  const abort = new AbortController();
  controller = abort;
  const timeout = setTimeout(() => abort.abort(), 12000);
  if (browsing) notice(statusLine, "Загружаем каталог…", "Loading the catalogue…");
  else notice(statusLine, "Проверяем даты…", "Checking dates…");
  try {
    let data;
    if (typeof window.ananasDemoCatalog === "function") {
      data = window.ananasDemoCatalog(start, end);
    } else {
      const route = browsing ? "catalog" : "catalog?" + new URLSearchParams({start, end});
      const response = await window.AnanasVisit.request(route, {signal:abort.signal});
      if (current !== searchNumber) return;
      if (guestCatalogue && response.status === 403) {
        closeGuestCatalogue();
        return;
      }
      if (response.status === 400 && !browsing) {
        setDateControls(true);
        notice(dateMessage, "Проверьте выбранный период и подберите даты снова.", "Check the rental period and try again.");
        dateMessage.hidden = false;
        notice(statusLine, "", "");
        return;
      }
      if (!response.ok) throw new Error("Catalog unavailable");
      data = await response.json();
    }
    if (current === searchNumber) showResults(data, start, end);
  } catch {
    if (current !== searchNumber) return;
    if (browsing) {
      notice(statusLine, "Не удалось загрузить каталог.", "The catalogue could not be loaded.");
      retryBrowse.hidden = false;
      return;
    }
    setDateControls(true);
    result.hidden = true;
    notice(dateMessage, "Не удалось получить каталог. Нажмите «Найти байк», чтобы попробовать снова.", "The catalogue could not be loaded. Select Find a bike to try again.");
    dateMessage.hidden = false;
    notice(statusLine, "", "");
  } finally {
    clearTimeout(timeout);
  }
}

document.addEventListener("rentlanguagechange", () => {
  for (const [el, pair] of notices) el.textContent = translate(...pair);
  setDateControls(!dateControls.hidden);
  updateDateSummary();
  if (activeResults) showResults(activeResults, activeResults.start, activeResults.end, true);
  if (draftSelection && !draft.hidden) {
    renderDraft(draftSelection.item, draftSelection.data);
    focusAfterDraft = [...cards.querySelectorAll("[data-select]")].find(b => b.dataset.select === draftSelection.item.slug);
  }
  window.AnanasVisit.updateLanguage();
});
const today = bangkokDate.format(new Date());
startField.min = today;
startField.max = endField.max = afterDays(today, window.ananasDemoDays ?? 366);
if (publicCatalogue) {
  startField.value = endField.value = "";
  document.getElementById("access-note").hidden = true;
  setDateControls(true);
  loadCatalog();
} else {
  setDateControls(!dateControls.hidden);
  startField.value = afterDays(today, 1);
  endField.min = startField.value;
  endField.value = afterDays(startField.value, 2);
  form.requestSubmit();
}
