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
const categories = {...sizes, car:["Авто", "Cars"]};
const fleetDescriptions = {
  'yamaha qbix': ['На Qbix удобно с утра съездить на пляж, днём вернуться в отель, а вечером выбраться в центр. Это компактный автоматический скутер для коротких городских поездок с частыми остановками.', 'Take the Qbix to the beach in the morning, back to the hotel at midday and into town in the evening. It’s a compact automatic scooter for short city rides with plenty of stops.'],
  'honda scoopy prestige': ['Городской скутер в ретростиле. Подойдёт для ежедневных поездок по Паттайе и Джомтьену.', 'A retro-styled city scooter for everyday rides around Pattaya and Jomtien.'],
  'honda scoopy club': ['Компактный городской скутер. Удобный вариант для коротких поездок и остановок по пути.', 'A compact city scooter for short rides with plenty of stops along the way.'],
  'honda pcx': ['Если нужен один скутер на весь отпуск, присмотритесь к PCX. Автомат удобен в городе, а более просторная посадка пригодится, когда поездка к пляжу превращается в прогулку вдоль побережья.', 'If you want one scooter for the whole holiday, consider the PCX. The automatic transmission suits city traffic, and the roomier seating position helps when a beach run turns into a ride along the coast.'],
  'honda adv 160': ['ADV 160 подходит, когда в планах и Паттайя, и поездки к южным пляжам. Более прямая посадка удобна, если за день проезжаете и городские улицы, и загородные дороги.', 'The ADV 160 suits a holiday split between Pattaya and trips to the southern beaches. Its more upright riding position is useful on days that mix city streets and open roads.'],
  'honda forza 300': ['Максискутер для поездок по побережью. Подойдёт, если хочется больше пространства и предстоит провести в дороге несколько часов.', 'A maxi-scooter for coastal rides when you want more room and expect to spend a few hours on the road.'],
  'honda forza 350': ['Максискутер для комфортной поездки на день за город или вдоль побережья.', 'A maxi-scooter for a comfortable full-day ride out of town or along the coast.'],
  'kawasaki z650': ['Дорожный мотоцикл с открытой посадкой и механической коробкой. Вариант для опытных водителей на город и загородные дороги.', 'An upright naked bike with a manual gearbox for experienced riders on city streets and open roads.'],
  'kawasaki ninja 650': ['Дорожный мотоцикл в обтекателе. Подойдёт опытному водителю для асфальтовых маршрутов за городом.', 'A faired road bike for experienced riders planning a trip on paved roads out of town.'],
  'yamaha mt-07': ['Дорожный нейкед с механической коробкой и вертикальной посадкой. Для опытных водителей, которые хотят выехать за пределы города.', 'An upright naked bike with a manual gearbox for experienced riders looking to head out of town.'],
  'honda cb650r': ['Дорожный мотоцикл в стиле нео-ретро. Вариант для уверенного водителя на город и асфальтовые маршруты по Чонбури.', 'A neo-retro road bike for confident riders exploring the city and paved routes around Chonburi.'],
  'ford focus': ['Городской автомобиль для поездок по Паттайе и ближайшим районам. Наличие и условия согласуем в WhatsApp.', 'A car for getting around Pattaya and nearby districts. Ask us about availability and terms on WhatsApp.'],
  'toyota corolla altis cng': ['Седан для повседневных поездок по городу и выездов за его пределы. Наличие и условия согласуем в WhatsApp.', 'A saloon for everyday city trips and drives out of town. Ask us about availability and terms on WhatsApp.'],
  'ford ranger': ['Пикап для поездок за город и перевозки багажа. Наличие и условия согласуем в WhatsApp.', 'A pickup for trips out of town and carrying luggage. Ask us about availability and terms on WhatsApp.']
};
function categoryOf(item) { return item.vehicle_type === 'car' ? 'car' : item.size; }
const fleetSummaries = {
  'yamaha qbix': ['Пляж и город','Beach and city'],
  'honda scoopy prestige': ['Городской ретроскутер','Retro city scooter'],
  'honda scoopy club': ['На каждый день','For everyday rides'],
  'honda pcx': ['Город и побережье','Town and coast'],
  'honda adv 160': ['Город и южные пляжи','City and southern beaches'],
  'honda forza 300': ['Выезды вдоль берега','Coastal day trips'],
  'honda forza 350': ['Долгие поездки','Longer rides'],
  'kawasaki z650': ['Дорожный нейкед','Upright road bike'],
  'kawasaki ninja 650': ['Маршруты по шоссе','Open-road touring'],
  'yamaha mt-07': ['Город и трасса','City and open road'],
  'honda cb650r': ['По Чонбури на байке','Rides around Chonburi'],
  'ford focus': ['Город и окрестности','Town and nearby trips'],
  'toyota corolla altis cng': ['Седан на каждый день','Everyday saloon'],
  'ford ranger': ['За город с багажом','Out of town with luggage']
};
function descriptionOf(item, detailed) {
  if (detailed && item.description) return item.description;
  const key = item.name.toLowerCase().replace(/\b(?:19|20)\d{2}\b/g,'').replace(/\s+/g,' ').trim();
  const content = detailed ? fleetDescriptions : fleetSummaries;
  if (Object.hasOwn(content, key)) return translate(...content[key]);
  if (item.vehicle_type === 'car') return translate('Для поездок по Паттайе','For trips around Pattaya');
  if (item.size === 'large') return translate('Для опытных водителей','For experienced riders');
  return translate('Поездки по Паттайе','Rides around Pattaya');
}
const rank = {available: 0, on_request: 1, busy: 2};
const uploadedCover = /^upload-[a-f0-9]{64}$/;
let searchNumber = 0;
let controller;
let focusAfterDraft;
let activeResults, draftSelection;
let publicCalendarStart;
let publicOverview = new Map();
let browsing = false;
let publicBrowse;
const notices = new Map();
const guestCatalogue = document.body.dataset.sitePilot === "guest";
const publicCatalogue = document.body.dataset.sitePilot === "public";
const allBikes = document.getElementById("all-bikes");
const retryBrowse = document.getElementById("retry-browse");
const sizeFilter = document.getElementById("size-filter");
const sizeSelect = document.getElementById("bike-size");
const categoryBar = document.getElementById('category-buttons');
let selectedCategory = '';
const publicAvailabilityRank = {available: 0, busy: 1, on_request: 2};
retryBrowse.addEventListener("click", () => loadCatalog());
allBikes.addEventListener("click", event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
  event.preventDefault();
  if (publicCatalogue) {
    history.pushState(null, "", allBikes.href);
    window.AnanasVisit.hide();
    if (activeResults) showResults(activeResults, activeResults.start, activeResults.end, true);
    else void loadCatalog();
    document.getElementById('result-title').focus({preventScroll:true});
    scrollTo({top:0,left:0,behavior:'instant'});
    return;
  }
  history.replaceState(null, "", allBikes.href);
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
  if (publicCatalogue) return;
  dateControls.hidden = !expanded;
  dateToggle.setAttribute("aria-expanded", String(expanded));
  document.getElementById("dates-toggle-action").textContent = expanded ? translate("Свернуть","Close") : translate("Изменить","Edit");
}
if (!publicCatalogue) {
  dateToggle.addEventListener("click", () => setDateControls(dateControls.hidden));
  compactDates.addEventListener("change", () => setDateControls(
    !compactDates.matches || browsing || result.hidden || dateControls.contains(document.activeElement)));
}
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

function revealBikeDates(slug) {
  const url = new URL(location.href);
  url.searchParams.set("bike", slug);
  history.replaceState(null, "", url);
  showResults(activeResults);
  setDateControls(true);
  (startField.value && !endField.value ? endField : startField).focus();
}

const calculator = document.getElementById('rent-calculator');
const calculatorBike = document.getElementById('calculator-bike');
const calculatorDays = document.getElementById('calculator-days');
const calculatorTotal = document.getElementById('calculator-total');
const {deliveryForDays, rentLine} = window.AnanasVisit;
const calculatorStatus = document.getElementById('calculator-status');
const calculatorCheck = document.getElementById('calculator-check');
const calculatorBooking = document.getElementById('calculator-booking');
const calculatorAvailability = document.getElementById('calculator-availability');
const calculatorOpen = document.getElementById('calculator-open');
const calculatorHome = document.getElementById('calculator-home');
const calculatorDetails = document.getElementById('calculator-details');
const calculatorBikeField = calculatorBike?.closest('label');
const calculatorPresets = calculator ? [...calculator.querySelectorAll('[data-days]')] : [];
const budgetDetails = document.getElementById('calculator-budget');
const budgetInput = document.getElementById('budget-limit');
const budgetDays = document.getElementById('budget-days');
const budgetStatus = document.getElementById('budget-status');
const budgetMatches = document.getElementById('budget-matches');

let detailBike = null;
let homeCalculatorOpen = false;
let datesFollowDays = true;
let checkingDates = false;
let quoteTask, budgetTask;
let bookingResult, bookingLabel;

function calculatorDaysValid(days) {
  return Number.isInteger(days) && days >= 1 && days <= 367;
}

function checkedDates() {
  return activeResults?.start && startField.value === activeResults.start && endField.value === activeResults.end &&
    calculatorDays.valueAsNumber === activeResults.days
    ? activeResults : null;
}

function rentalPrices(item, days, footnote = false) {
  const price = amount => amount === null ? translate('По запросу','On request') : baht(amount);
  const baseLabel = (item.monthly_estimate ? translate('Ориентир за ','Estimate for ') : translate('Аренда за ','Rent for ')) + duration(days);
  const [rentLabel, rent] = rentLine(item.rate_minor, days, baseLabel, footnote);
  return [
    rateLine(rentLabel, price(rent)),
    rateLine(translate('Возвратный залог','Refundable deposit'), price(item.deposit_minor))
  ];
}

function showMonthOffer(quote, days, slug, deliveryMinor) {
  const offer = document.getElementById('calculator-month-offer');
  if (!offer) return;
  const month = publicOverview.get(slug)?.rates?.month;
  const start = startField.value;
  const fits = !start || !endField.max || afterDays(start,29) <= endField.max;
  const saving = Number.isSafeInteger(month) && month > 0 && Number.isSafeInteger(quote?.rate_minor)
    ? quote.rate_minor + deliveryMinor - month : 0;
  offer.hidden = !fits || !calculatorDaysValid(days) || days >= 30 || saving <= 0;
  if (!offer.hidden) {
    document.getElementById('calculator-month-price').textContent =
      translate('На 30 дней — ','For 30 days — ') + baht(month) +
      translate('. Экономия за весь срок — ','. Total saving — ') + baht(saving) + '.';
  }
}

function estimateRequest(task, params, repaint) {
  const key = params?.toString() || '';
  if (task?.key === key) return task;
  task?.controller.abort();
  if (!key) return null;
  const controller = new AbortController();
  const next = {key, controller};
  const signal = controller.signal;
  const defer = setTimeout(async () => {
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await window.AnanasVisit.request('catalog?' + key, {signal});
      if (!response.ok) throw new Error('Quote unavailable');
      next.data = await response.json();
    } catch {
      next.failed = true;
    } finally {
      clearTimeout(timeout);
      repaint();
    }
  }, 180);
  signal.addEventListener('abort', () => clearTimeout(defer), {once:true});
  return next;
}

function populateCalculator(items) {
  if (!calculator) return;
  const selected = detailBike || calculatorBike.value;
  const bikes = items.filter(item => validBike(item) && item.vehicle_type !== 'car');
  calculatorBike.replaceChildren(new Option(translate('Любой байк','Any bike'),''),
    ...bikes.map(item => new Option([item.name,item.model_year,item.color].filter(Boolean).join(' · '), item.slug)));
  if (bikes.some(item => item.slug === selected)) calculatorBike.value = selected;
}

function showCalculator(item, focused) {
  if (!calculator) return;
  detailBike = focused && item && item.vehicle_type !== 'car' ? item.slug : null;
  calculatorOpen.hidden = focused;
  calculator.hidden = focused ? !detailBike : !homeCalculatorOpen;
  calculatorOpen.setAttribute('aria-expanded', String(!calculator.hidden && !focused));
  calculatorOpen.textContent = homeCalculatorOpen ? translate('Свернуть расчёт','Close calculator') :
    translate('Рассчитать аренду','Calculate rental');
  calculatorBikeField.hidden = Boolean(detailBike);
  calculator.classList.toggle('for-listing', Boolean(detailBike));
  const slot = detailBike ? calculatorDetails : calculatorHome;
  if (calculator.parentElement !== slot) slot.append(calculator);
  if (detailBike) {
    if (![...calculatorBike.options].some(option => option.value === detailBike)) {
      calculatorBike.add(new Option(item.name, detailBike));
    }
    calculatorBike.value = detailBike;
  }
  refreshCalculator();
}

function refreshCalculator() {
  const days = calculatorDays.valueAsNumber;
  const validDays = calculatorDaysValid(days);
  const slug = calculatorBike.value;
  const confirmed = checkedDates();
  const item = confirmed?.items.find(entry => entry.slug === slug);
  for (const preset of calculatorPresets) preset.setAttribute('aria-pressed', String(Number(preset.dataset.days) === days));
  const hasBooking = item && item.availability !== 'busy';
  calculatorCheck.hidden = Boolean(hasBooking);
  calculatorCheck.disabled = checkingDates;
  calculatorCheck.textContent = checkingDates ? translate('Проверяем…','Checking…') :
    slug ? translate('Проверить даты','Check dates') : translate('Найти байк','Find a bike');
  calculatorAvailability.hidden = !item;
  if (item) {
    calculatorAvailability.className = 'calculator-availability ' + item.availability;
    calculatorAvailability.textContent = translate(...availability[item.availability]) + ' · ' +
      displayPeriod(confirmed.start, confirmed.end);
  }
  const label = hasBooking && slug + ':' + RentEdition.code;
  if (bookingResult !== confirmed || bookingLabel !== label) {
    bookingResult = confirmed;
    bookingLabel = label;
    calculatorBooking.replaceChildren();
    if (hasBooking) {
      calculatorBooking.append(selectionAction(item,confirmed,() => detailBike
        ? cards.querySelector('img')?.currentSrc : null));
    }
  }

  quoteTask = estimateRequest(quoteTask, !calculator.hidden && !item && slug && validDays
    ? new URLSearchParams({quote:slug,days}) : null, refreshCalculator);
  calculatorStatus.hidden = true;
  if (!validDays) {
    calculatorStatus.hidden = false;
    calculatorStatus.textContent = translate('Укажите от 1 до 367 дней.','Enter between 1 and 367 days.');
  }
  let quote = item;
  if (!quote && quoteTask) {
    const data = quoteTask.data;
    if (data?.days === days && validPrice(data.rate_minor) && validPrice(data.deposit_minor)) quote = data;
    else if (quoteTask.failed || data) {
      calculatorStatus.hidden = false;
      calculatorStatus.textContent = translate('Не удалось загрузить цену. Проверьте даты.','Could not load the price. Check your dates.');
    }
  }
  const deliveryMinor = slug ? deliveryForDays(days) : 0;
  calculatorTotal.replaceChildren(...(quote ? rentalPrices(quote, days, true) : []));
  showMonthOffer(quote, days, slug, deliveryMinor);
  document.getElementById('short-delivery').hidden = !deliveryMinor;
  refreshBudget();
}

function refreshBudget() {
  budgetStatus.hidden = true;
  budgetMatches.replaceChildren();
  const budget = budgetInput.valueAsNumber;
  const days = budgetDays.valueAsNumber;
  const canShow = !calculator.hidden && budgetDetails.open && budgetInput.value !== '';
  const validDays = calculatorDaysValid(days);
  const validBudget = budgetInput.validity.valid;
  const ready = canShow && validDays && validBudget;
  const dates = checkedDates();
  const confirmed = dates?.days === days ? dates : null;
  const deliveryMinor = deliveryForDays(days);
  const ceiling = budget * 100 - deliveryMinor;
  budgetTask = estimateRequest(budgetTask, ready && ceiling > 0 && !confirmed
    ? new URLSearchParams({budget:ceiling,days}) : null, refreshBudget);
  if (!canShow) return;
  if (!validDays || !validBudget) {
    budgetStatus.hidden = false;
    budgetStatus.textContent = !validDays
      ? translate('Укажите, на сколько дней нужен байк.','Enter how many days you need the bike for.')
      : translate('Укажите целую сумму от 1 до 1 000 000 ฿.','Enter a whole amount from ฿1 to ฿1,000,000.');
    return;
  }

  const available = confirmed ? confirmed.items.filter(item=>item.availability!=='busy' && item.vehicle_type!=='car') :
    budgetTask?.data?.days === days ? budgetTask.data.items : null;
  if (!Array.isArray(available) && ceiling > 0 && !budgetTask?.failed) return;
  const matches = (available || []).filter(item=>publicOverview.has(item.slug) &&
    Number.isSafeInteger(item.rate_minor) && item.rate_minor>0 && item.rate_minor<=ceiling &&
    validPrice(item.deposit_minor)).sort((a,b)=>a.rate_minor-b.rate_minor);
  if (!matches.length) {
    budgetStatus.hidden = false;
    budgetStatus.textContent = budgetTask?.failed ? translate('Не удалось загрузить варианты.','Could not load matching bikes.') :
      translate('По этим условиям нет байков с ценой в бюджете.','No bikes with a listed price fit this budget.');
  } else if (detailBike && matches.some(item=>item.slug === detailBike)) {
    budgetStatus.hidden = false;
    budgetStatus.textContent = translate('Этот байк укладывается в бюджет.','This bike fits your budget.');
  }
  for (const match of matches.filter(item=>item.slug !== detailBike).slice(0,3)) {
    const listing = publicOverview.get(match.slug);
    const url = new URL(location.href);
    url.searchParams.set('bike',match.slug);
    const row = node('li','');
    const link = node('a','budget-bike',[listing.name,listing.model_year,listing.color].filter(Boolean).join(' · '));
    link.href = url.href;
    link.addEventListener('click',event=>openPublicListing(event,url,true));
    const total = translate('За ', 'For ') + duration(days) +
      (deliveryMinor ? translate(' с доставкой', ' with delivery') : '') + ' · ' + baht(match.rate_minor + deliveryMinor);
    const deposit = translate('Возвратный залог · ','Refundable deposit · ') +
      (match.deposit_minor === null ? translate('по запросу','on request') : baht(match.deposit_minor));
    row.append(link, node('span','budget-match-price',total), node('small','',deposit));
    if (confirmed) row.append(node('small','',translate(...availability[match.availability])));
    budgetMatches.append(row);
  }
}

function changeDuration() {
  if (budgetDays.value !== calculatorDays.value) budgetDays.value = calculatorDays.value;
  datesFollowDays = true;
  const days = calculatorDays.valueAsNumber;
  if (startField.value && calculatorDaysValid(days)) endField.value = afterDays(startField.value,days-1);
  publicDatesChanged();
}

if (calculator) {
  calculatorBike.addEventListener('change', refreshCalculator);
  calculatorDays.addEventListener('input', changeDuration);
  document.getElementById('calculator-use-month')?.addEventListener('click', () => {
    calculatorDays.value = '30';
    changeDuration();
    calculatorCheck.focus({preventScroll:true});
  });
  budgetDetails.addEventListener('toggle', refreshBudget);
  budgetInput.addEventListener('input', refreshBudget);
  budgetDays.addEventListener('input', () => {
    calculatorDays.value = budgetDays.value;
    changeDuration();
  });
  for (const preset of calculatorPresets) preset.addEventListener('click', () => {
    calculatorDays.value = preset.dataset.days;
    changeDuration();
  });
  calculatorOpen.addEventListener('click', () => {
    homeCalculatorOpen = !homeCalculatorOpen;
    showCalculator(null,false);
    if (homeCalculatorOpen) document.getElementById('calculator-title').focus({preventScroll:true});
  });
}
const rateLabels = {day:['За день','Per day'], month:['За месяц','Per month']};
const featureLabels = {helmets:['Шлемы','Helmets'],phone_holder:['Держатель телефона','Phone holder'],top_box:['Кофр','Top box']};
const calendarLabels = {free:['Свободно','Free'],busy:['Занято','Booked'],unknown:['Уточнить','Check']};

function publicRates(overview) {
  const panel = node('div','fleet-prices');
  const rates = Object.entries(rateLabels).filter(([key]) => Number.isSafeInteger(overview?.rates?.[key]) && overview.rates[key]>0);
  if (!rates.length) {
    panel.append(node('span','fleet-unit',translate('Цена','Price')),node('strong','fleet-amount',translate('По запросу','On request')));
    return panel;
  }
  for (const [key,label] of rates) {
    const tile = node('div','fleet-rate');
    tile.append(node('span','fleet-unit',translate(...label)),node('strong','fleet-amount',baht(overview.rates[key])));
    panel.append(tile);
  }
  return panel;
}

function fleetCalendar(days, focused) {
  if (!publicCalendarStart || !Array.isArray(days) || days.length!==30 || !days.every(day=>Object.hasOwn(calendarLabels,day))) return null;
  const panel = node('section','fleet-calendar');
  const heading = node('div','fleet-calendar-heading');
  const firstFree = days.indexOf('free');
  let caption = translate('Занятость на 30 дней','30-day availability');
  if (firstFree===0) caption = translate('Свободно сегодня','Free today');
  else if (firstFree>0 && days.slice(0,firstFree).every(day=>day==='busy')) {
    caption = translate('Ожидаемо свободно с ','Expected free from ') + displayDate(afterDays(publicCalendarStart,firstFree));
  }
  heading.append(node('strong','',caption),node('time','',displayPeriod(publicCalendarStart,afterDays(publicCalendarStart,29))));
  const bar = node('div','fleet-calendar-bar');
  bar.setAttribute('aria-hidden','true');
  days.forEach((state,index) => {
    const segment = node('span','day-'+state);
    segment.title = displayDate(afterDays(publicCalendarStart,index))+' · '+translate(...calendarLabels[state]);
    bar.append(segment);
  });
  const legend = node('ul','fleet-calendar-legend');
  for (const state of ['busy','free','unknown']) {
    const count = days.filter(day=>day===state).length;
    if (count) legend.append(node('li','day-'+state,translate(...calendarLabels[state])+' · '+count));
  }
  panel.append(heading,bar,legend);
  if (focused) {
    const details = node('details','fleet-calendar-detail');
    const groups = node('ul','');
    for (let first=0; first<days.length;) {
      let last=first;
      while (last+1<days.length && days[last+1]===days[first]) last++;
      const period = displayPeriod(afterDays(publicCalendarStart,first),afterDays(publicCalendarStart,last));
      groups.append(node('li','',period+' · '+translate(...calendarLabels[days[first]])));
      first=last+1;
    }
    details.append(node('summary','',translate('Даты по периодам','Dates by period')),groups);
    panel.append(details);
  }
  return panel;
}

function overviewAvailability(item) {
  const days = publicOverview.get(item.slug)?.calendar;
  if (item.rented_until || days?.[0] === 'busy') return 'busy';
  if (days?.[0] === 'free') return 'available';
  return 'on_request';
}

function earliestVisibleFreeDay(item) {
  const days = publicOverview.get(item.slug)?.calendar;
  const firstFree = Array.isArray(days) ? days.indexOf('free') : -1;
  if (publicCalendarStart && firstFree > 0 && days.slice(0, firstFree).every(day => day === 'busy')) {
    return afterDays(publicCalendarStart, firstFree);
  }
  if (item.rented_until) return afterDays(item.rented_until, 1);
  return '';
}

function sortedPublicItems(items, undated) {
  const grouped = items.map(item => {
    const status = undated ? overviewAvailability(item) : item.availability;
    return {item, group:publicAvailabilityRank[status], freeDay:status === 'busy' ? earliestVisibleFreeDay(item) : ''};
  });
  grouped.sort((a, b) => a.group - b.group || (a.freeDay || '9999').localeCompare(b.freeDay || '9999'));
  return grouped.map(entry => entry.item);
}

function openPublicListing(event, url, goToCalculator = false) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
  event.preventDefault();
  const data = checkedDates() || publicBrowse;
  if (!data) return;
  history.pushState(null,'',url);
  window.AnanasVisit.hide();
  showResults(data,data.start,data.end,true);
  const title = document.getElementById(goToCalculator && !calculator.hidden ? 'calculator-title' : 'result-title');
  title.focus({preventScroll:true});
  scrollTo({top:0,left:0,behavior:'instant'});
}

function selectionAction(item, data, getPhoto, canApply = window.AnanasVisit.mode(data)) {
  const caption = canApply ? (publicCatalogue ? ['Запросить бронь','Request booking'] : ['Оставить заявку','Enquire'])
    : ['Собрать подбор','Save selection'];
  const label = canApply ? (publicCatalogue ? ['Запросить бронь на ','Request booking for '] : ['Оставить заявку на ','Enquire about '])
    : ['Собрать подбор для ','Save selection for '];
  const button = node('button',canApply ? 'action forest' : 'action select-bike',translate(...caption));
  button.type = 'button';
  button.setAttribute('aria-label',translate(...label)+item.name);
  button.dataset[canApply ? 'enquire' : 'select'] = item.slug;
  button.addEventListener('click', () => {
    if (!canApply) {
      showDraft(button,item,data);
      return;
    }
    draft.hidden = true;
    window.AnanasVisit.open(button,item,data,() => ({
      dates:displayPeriod(data.start,data.end) + ' · ' + duration(data.days),
      photo:getPhoto(),
      rows:[
        rateLine(translate('Наличие','Availability'),translate(...availability[item.availability])),
        ...rentalPrices(item,data.days)
      ]
    }));
  });
  return button;
}

function bikeCard(item, data, undated, focused = false) {
  const card = node("article", "bike-card");
  card.classList.toggle('focused', focused);
  const overview = publicCatalogue ? publicOverview.get(item.slug) : null;
  const head = node("div", "bike-head");
  const identity = node("div", "bike-id");
  identity.append(node("h3", "", item.name));
  const car = item.vehicle_type === 'car';
  const engine = item.displacement_cc ? item.displacement_cc + translate(' см³',' cc') : '';
  const specs = [engine,item.model_year,item.color].filter(Boolean).join(' · ');
  if (specs) identity.append(node('p','bike-specs',specs));
  if (item.rented_until) identity.append(node("span", "badge busy",
    translate("В аренде до ", "Rented through ") + displayDate(item.rented_until)));
  if (undated && publicCatalogue && !item.rented_until) {
    const status = overviewAvailability(item);
    identity.append(node('span', 'badge ' + status, translate(...availability[status])));
  }
  if (!undated && (!publicCatalogue || !focused || car)) {
    identity.append(node("span", "badge " + item.availability, translate(...availability[item.availability])));
  }
  if (car) identity.append(node('small','bike-size',translate('Авто','Car')));
  else if (item.size !== null) identity.append(node("small", "bike-size", translate(...sizes[item.size])));
  if (Array.isArray(overview?.features)) {
    const features = node('ul','fleet-features');
    overview.features.filter(feature=>Object.hasOwn(featureLabels,feature)).forEach(feature=>{
      features.append(node('li','',translate(...featureLabels[feature])));
    });
    if (features.children.length) identity.append(features);
  }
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
  const publicActions = publicCatalogue ? node('div','card-actions') : null;
  if (publicCatalogue && (undated || focused || car)) body.append(publicRates(overview));
  if (publicCatalogue) {
    const description = descriptionOf(item, focused);
    if (description) body.append(node('p',focused?'bike-description':'fleet-description',description));
    const calendar = fleetCalendar(overview?.calendar,focused);
    if (calendar) body.append(calendar);
  }
  if (!focused && publicCatalogue) {
    const url = new URL(location.href);
    url.searchParams.set('bike',item.slug);
    const more = node('a','action select-bike listing-details',translate('Подробнее','Details'));
    more.href = url.href;
    more.setAttribute('aria-label',translate('Подробнее о ','Details for ')+item.name);
    more.onclick = event => openPublicListing(event,url);
    publicActions.append(more);
  } else if (!publicCatalogue && item.description) {
    const details = node('details','bike-description');
    details.append(node('summary','',translate('Подробнее','Details')),node('p','',item.description));
    body.append(details);
  }
  card.append(body);
  if (car) {
    const contact = node('a','action select-bike',translate('Уточнить в WhatsApp','Ask on WhatsApp'));
    const period = undated ? '' : ' · '+displayPeriod(data.start,data.end);
    const message = translate('Здравствуйте! Интересует аренда: ','Hi! I’d like to rent: ')+item.name+period;
    contact.href = 'https://wa.me/66813263930?'+new URLSearchParams({text: message});
    contact.target = '_blank'; contact.rel = 'noopener noreferrer';
    if (publicActions) { publicActions.prepend(contact); body.append(publicActions); }
    else body.append(contact);
    return card;
  }
  if (undated) {
    card.classList.add("undated");
    if (publicCatalogue) {
      if (!focused) body.append(publicActions);
      return card;
    }
    const choose = node("button", "action select-bike", translate("Выбрать даты", "Choose dates"));
    choose.type = "button";
    choose.dataset.chooseDates = item.slug;
    choose.setAttribute("aria-label", translate("Выбрать даты для ", "Choose dates for ") + item.name);
    choose.addEventListener("click", () => revealBikeDates(item.slug));
    body.append(choose);
    return card;
  }
  if (focused && publicCatalogue) return card;
  const prices = node("dl", "prices");
  prices.append(...rentalPrices(item,data.days));
  if (publicCatalogue) { prices.classList.add('fleet-dated-prices'); head.after(prices); }
  else body.append(prices);
  if (item.availability !== "busy") {
    const actions = publicActions || node("div", "card-actions");
    actions.prepend(selectionAction(item,data,() => head.querySelector('img')?.currentSrc));
    if (!publicCatalogue && window.AnanasVisit.mode(data)) {
      actions.prepend(selectionAction(item,data,() => undefined,false));
    }
    body.append(actions);
  } else if (publicActions?.children.length) body.append(publicActions);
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
    publicCatalogue ? sortedPublicItems(data.items, undated) : [...data.items].sort((a, b) => rank[a.availability] - rank[b.availability]);
  allBikes.hidden = !focusedListing;
  if (focusedListing) {
    catalogUrl.searchParams.delete("bike");
    allBikes.href = catalogUrl.href;
  }
  const ownerCount = showGarage(data, changingLanguage);
  const preparing = ownerCount > 0 && !items.length;
  document.getElementById("result-title").textContent = focusedListing ? translate("Карточка проката","Rental listing") :
    preparing ? translate("Подготовка каталога","Prepare your catalogue") : publicCatalogue ? translate('Каталог','Catalogue') : translate("Техника в прокате","Rental fleet");
  cards.replaceChildren(...items.map(item => bikeCard(item, data, undated, focusedListing)));
  showCalculator(items[0], focusedListing);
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
  if (categoryBar) {
    const present = new Set(items.map(categoryOf));
    categoryBar.hidden = focusedListing || present.size < 2;
    if (categoryBar.hidden || (selectedCategory && !present.has(selectedCategory))) selectedCategory = '';
    const buttons = [...categoryBar.querySelectorAll('button[data-category]')];
    for (const button of buttons) {
      const category = button.dataset.category;
      button.hidden = Boolean(category && !present.has(category));
      button.setAttribute('aria-pressed', String(category === selectedCategory));
      button.onclick = () => {
        selectedCategory = category;
        for (const choice of buttons) choice.setAttribute('aria-pressed', String(choice === button));
        updateVisibleCards(items, focusedListing);
      };
    }
  } else if (sizeFilter) {
    const present = new Set(items.map(categoryOf));
    const choices = Object.keys(categories).filter(size => present.has(size));
    const previous = sizeSelect.value;
    sizeFilter.hidden = focusedListing || (publicCatalogue ? present.size : choices.length) < 2;
    sizeSelect.replaceChildren(new Option(publicCatalogue ? translate("Вся техника", "All vehicles") : translate("Все размеры", "All sizes"), ""),
      ...choices.map(size => new Option(translate(...categories[size]), size)));
    sizeSelect.value = !sizeFilter.hidden && choices.includes(previous) ? previous : "";
    sizeSelect.onchange = () => updateVisibleCards(items, focusedListing);
  }
  updateVisibleCards(items, focusedListing);
  result.hidden = false;
  if (!publicCatalogue && !undated && !changingLanguage && compactDates.matches) {
    const returnFocus = dateControls.contains(document.activeElement);
    setDateControls(false);
    if (returnFocus) dateToggle.focus({preventScroll:true});
  }
}

function updateVisibleCards(items, focusedListing) {
  const size = categoryBar ? selectedCategory : sizeSelect?.value;
  const visible = size ? items.filter(item => categoryOf(item) === size) : items;
  if (sizeSelect || categoryBar) {
    items.forEach((item, index) => { cards.children[index].hidden = Boolean(size && categoryOf(item) !== size); });
  }
  const delivery = document.getElementById('short-delivery');
  if (delivery && !publicCatalogue) delivery.hidden = !(activeResults.days < 3 && visible.some(item => item.vehicle_type !== 'car'));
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
  if (period) period.textContent = startField.value && endField.value && startField.value <= endField.value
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
  const delivery = document.getElementById('short-delivery');
  if (delivery) delivery.hidden = true;
  updateDateSummary();
}
function publicDatesChanged() {
  updateDateSummary();
  dateMessage.hidden = true;
  if (browsing || checkedDates() && !checkingDates) {
    refreshCalculator();
    return;
  }
  searchNumber++;
  controller?.abort();
  checkingDates = false;
  browsing = true;
  draftSelection = null;
  draft.hidden = true;
  window.AnanasVisit.hide();
  if (publicBrowse) showResults(publicBrowse,undefined,undefined,true);
  else refreshCalculator();
}

function datesEdited(event) {
  if (!publicCatalogue) {
    clearSearch();
    return;
  }
  if (event.target !== startField && event.target !== endField) return;
  if (event.target === endField) datesFollowDays = !endField.value;
  const days = calculatorDays.valueAsNumber;
  if (event.target === startField && datesFollowDays && calculatorDaysValid(days)) {
    endField.value = startField.value ? afterDays(startField.value,days-1) : '';
  } else if (startField.value && endField.value) {
    const actualDays = numberOfDays(startField.value,endField.value);
    calculatorDays.value = calculatorDaysValid(actualDays) ? String(actualDays) : '';
  }
  if (startField.value && endField.value) budgetDays.value = calculatorDays.value;
  publicDatesChanged();
}
form.addEventListener("input", datesEdited);
clearDates.addEventListener("click", () => {
  datesFollowDays = true;
  startField.value = endField.value = "";
  if (publicCatalogue) {
    publicDatesChanged();
    document.getElementById('calculator-title').focus({preventScroll:true});
  } else {
    clearSearch();
    setDateControls(true);
    startField.focus({preventScroll:true});
  }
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
if (guestCatalogue)
  window.addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
if (publicCatalogue) {
  history.scrollRestoration = 'manual';
  window.addEventListener('popstate', () => {
    if (window.AnanasVisit.isReceiptPage()) return;
    const data = checkedDates() || publicBrowse;
    if (data) showResults(data,data.start,data.end,true);
    scrollTo({top:0,left:0,behavior:'instant'});
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted && !location.hash) scrollTo({top:0,left:0,behavior:'instant'});
  });
}
form.addEventListener("submit", event => {
  event.preventDefault();
  startField.min = bangkokDate.format(new Date());
  startField.max = endField.max = afterDays(startField.min, window.ananasDemoDays ?? 366);
  if (publicCatalogue) {
    if (checkingDates || !startField.reportValidity() || !endField.reportValidity()) return;
    calculatorDays.value = budgetDays.value = String(numberOfDays(startField.value,endField.value));
    loadCatalog(startField.value,endField.value);
    return;
  }
  if (form.reportValidity()) loadCatalog(startField.value, endField.value);
});
async function loadCatalog(start, end) {
  if (publicCatalogue && activeResults) {
    searchNumber++;
    controller?.abort();
    draftSelection = null;
    draft.hidden = true;
    window.AnanasVisit.hide();
    dateMessage.hidden = true;
  } else clearSearch();
  browsing = start === undefined;
  if (publicCatalogue) {
    checkingDates = !browsing;
    refreshCalculator();
  }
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
      const route = browsing ? (publicCatalogue ? 'catalog?view=overview' : 'catalog') : 'catalog?' + new URLSearchParams({start, end});
      let response = await window.AnanasVisit.request(route, {signal:abort.signal});
      if (browsing && publicCatalogue && [400,404].includes(response.status)) response = await window.AnanasVisit.request('catalog', {signal:abort.signal});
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
    if (current === searchNumber) {
      if (browsing && publicCatalogue) {
        publicBrowse = data;
        publicCalendarStart = /^\d{4}-\d\d-\d\d$/.test(data.calendar_start) ? data.calendar_start : null;
        publicOverview = new Map(data.items.map(item=>[item.slug,item]));
        populateCalculator(data.items);
      }
      checkingDates = false;
      showResults(data, start, end);
      if (publicCatalogue && start) {
        const target = calculatorBike.value ? calculatorBooking.querySelector('button') : document.getElementById('result-title');
        target?.focus();
      }
    }
  } catch {
    if (current !== searchNumber) return;
    if (browsing) {
      notice(statusLine, "Не удалось загрузить каталог.", "The catalogue could not be loaded.");
      retryBrowse.hidden = false;
      return;
    }
    setDateControls(true);
    if (!publicCatalogue) result.hidden = true;
    notice(dateMessage, "Не удалось проверить даты. Попробуйте ещё раз.", "Could not check your dates. Try again.");
    dateMessage.hidden = false;
    notice(statusLine, "", "");
  } finally {
    clearTimeout(timeout);
    if (publicCatalogue && current === searchNumber && checkingDates) {
      checkingDates = false;
      refreshCalculator();
    }
  }
}

document.addEventListener("rentlanguagechange", () => {
  for (const [el, pair] of notices) el.textContent = translate(...pair);
  if (!publicCatalogue) setDateControls(!dateControls.hidden);
  updateDateSummary();
  if (activeResults) showResults(activeResults, activeResults.start, activeResults.end, true);
  if (calculatorBike?.options.length) {
    calculatorBike.options[0].text = translate('Любой байк','Any bike');
    if (!activeResults) showCalculator(null,new URL(location.href).searchParams.has('bike'));
  }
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
  updateDateSummary();
  document.getElementById("access-note").hidden = true;
  showCalculator(null,new URL(location.href).searchParams.has('bike'));
  loadCatalog();
} else {
  setDateControls(!dateControls.hidden);
  startField.value = afterDays(today, 1);
  endField.min = startField.value;
  endField.value = afterDays(startField.value, 2);
  form.requestSubmit();
}
