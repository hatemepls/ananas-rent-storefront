const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';

export function renderBreadcrumbs(cataloguePage, page) {
  const current = page === "terms.html" ? ["Условия проката", "Rental terms"] :
    page === "rides.html" ? ["Куда съездить", "Where to ride"] :
      page === "guide.html" ? ["Памятка райдера", "Rider’s guide"] : ["Каталог", "Catalogue"];
  const informationPage = ["terms.html", "rides.html", "guide.html"].includes(page);
  const catalogueLink = informationPage
    ? `<span aria-current="page" data-en="${current[1]}">${current[0]}</span>`
    : `<a href="${cataloguePage}#result" data-edition-link data-breadcrumb-catalog data-en="Catalogue">Каталог</a><span class="breadcrumb-separator" data-bike-crumb-divider hidden>›</span><span data-bike-crumb aria-current="page" hidden></span>`;
  return `<div class="site-breadcrumb-row"><nav class="breadcrumbs" aria-label="Хлебные крошки" data-en-label="Breadcrumbs"><a href="${cataloguePage}" data-edition-link data-en="Home">Главная</a><span class="breadcrumb-separator">›</span>${catalogueLink}</nav>${informationPage ? "" : `<button class="listing-return" type="button" data-listing-back hidden><span data-en="Back to the catalogue">Вернуться к каталогу</span>${arrow}</button>`}</div>`;
}

export function renderHero() {
  return `<header class="page-title site-hero"><div class="title-type"><p class="hero-eyebrow">ANANAS RENT CO. · PATTAYA</p><h1><span data-en="Motorbike rental">Аренда байков</span><span data-en="in&#160;Pattaya">в&#160;Паттайе</span></h1><p class="hero-lead" data-en="Choose a bike, check real availability and send a booking request in a few minutes.">Выберите байк, проверьте доступность и отправьте заявку на бронь за несколько минут.</p><div class="hero-actions"><a class="action forest hero-primary" href="#result" data-en="Choose a bike">Выбрать байк</a><a class="hero-secondary" href="#how" data-en="How to rent">Как арендовать</a></div><ul class="hero-assurances"><li><a href="terms.html#pickup" data-edition-link data-en="Your passport stays with you">Паспорт остаётся у вас</a></li><li><a href="terms.html#support" data-edition-link data-en="Roadside help in Pattaya">Помощь на дороге в Паттайе</a></li></ul></div><div class="title-photo" aria-hidden="true"><img src="/rent/api/photo?cover=mt07" alt="" width="1280" height="960" fetchpriority="high"></div></header>`;
}

export function renderCatalogHead() {
  return `<div class="catalog-head"><div class="catalog-title-block"><div class="result-label"><h2 id="result-title" tabindex="-1" data-en="Catalogue">Каталог</h2><span id="result-count" aria-hidden="true"></span></div><p id="period" class="period"></p></div><aside class="catalog-benefits" aria-label="Преимущества аренды" data-en-label="Rental benefits"><div><strong data-en="from 250 ฿">от 250 ฿</strong><span data-en="per day">за день</span></div><div><strong data-en="30 days">30 дней</strong><span data-en="for the price of 20">по цене 20</span></div><div><strong data-en="Your passport">Паспорт</strong><span data-en="stays with you">остаётся у вас</span></div></aside></div>`;
}

const guideItems = [
  ["Права и документы", "Licence and documents", "Для поездки на мотоцикле нужны права категории A, действующие в Таиланде. Возьмите национальные права и паспорт; международное удостоверение используйте вместе с национальным.", "You need a motorcycle licence valid in Thailand. Bring your national licence and passport; use an International Driving Permit together with your national licence."],
  ["Шлем и движение", "Helmet and traffic", "Надевайте шлем и убедитесь, что пассажир тоже экипирован. В Таиланде движение левостороннее: особенно внимательно поворачивайте и выезжайте со второстепенных дорог.", "Wear a helmet and make sure your passenger has one too. Traffic keeps left in Thailand: take extra care when turning and joining a main road."],
  ["Топливо и заправка", "Fuel and refuelling", "Перед поездкой проверьте уровень топлива и сохраните фото при выдаче. Возвращайте байк с согласованным уровнем; перед дальним маршрутом лучше заправиться заранее.", "Check the fuel level before your ride and keep a pick-up photo. Return the bike with the agreed level and refuel in advance before a longer route."],
  ["Плавное торможение", "Smooth braking", "Начните со спокойного темпа и привыкните к тормозам на свободном участке. Тормозите заранее и плавно, увеличивая дистанцию в дождь и на скользкой разметке.", "Start at a relaxed pace and get used to the brakes on a quiet stretch. Brake early and smoothly, leaving more distance in rain and on slippery road markings."],
  ["Keyless и Idling Stop", "Keyless and Idling Stop", "Перед выездом разберитесь с ключом, блокировкой руля и крышкой бака. Idling Stop глушит мотор на остановке и запускает его при нажатии на газ; при необходимости систему можно отключить.", "Before departure, learn the key, steering lock and fuel flap. Idling Stop switches the engine off at a standstill and restarts it with the throttle; you can switch the system off when needed."],
  ["Поломка или падение", "Breakdown or a fall", "Остановитесь в безопасном месте и не продолжайте поездку на повреждённом байке. Напишите нам, пришлите геолокацию и коротко опишите ситуацию — подскажем дальнейшие действия.", "Stop somewhere safe and do not ride a damaged bike. Message us with your map pin and a short description so we can help you decide what to do next."]
];

function renderGuideItems() {
  return guideItems.map(([ru, en, bodyRu, bodyEn], index) => `<details class="guide-item"${index === 0 ? " open" : ""}><summary><span class="guide-number">${String(index + 1).padStart(2, "0")}</span><span data-en="${en}">${ru}</span></summary><p data-en="${bodyEn}">${bodyRu}</p></details>`).join("");
}

function renderGuideTeaser() {
  return `<a class="travel-guide travel-guide-teaser" href="guide.html" data-edition-link aria-labelledby="travel-guide-title"><p class="section-kicker" data-en="Before your first ride">Перед первой поездкой</p><h2 id="travel-guide-title" data-en="A short rider’s guide">Короткая памятка райдера</h2><p class="guide-teaser-copy" data-en="Licence, helmet, fuel, braking and roadside help — the essentials in one short guide.">Права, шлем, топливо, торможение и помощь в дороге — всё самое важное в одной короткой памятке.</p><span class="guide-teaser-cta" data-en="Read the guide">Читать памятку</span></a>`;
}

export function renderGuidePage() {
  return `<header class="guide-page-head"><p class="section-kicker" data-en="Before your first ride">Перед первой поездкой</p><h1 data-en="A short rider’s guide">Короткая памятка райдера</h1><p data-en="Six practical reminders to help you prepare for the ride, feel confident on the road and know what to do if something goes wrong.">Шесть практических напоминаний, которые помогут подготовиться к поездке, увереннее чувствовать себя в дороге и знать, что делать в непредвиденной ситуации.</p></header><section class="travel-guide guide-page-card" aria-label="Основные рекомендации райдеру" data-en-label="Essential rider advice"><div class="travel-guide-grid">${renderGuideItems()}</div></section>`;
}

const reviewItems = [
  ["А", "Алексей", "Alexey", "Понравилось, что даты и стоимость видны заранее. Отдельно отметил бы понятную выдачу и ответы на вопросы перед поездкой.", "The dates and price were clear in advance. The pick-up explanation and answers before the ride were especially helpful."],
  ["М", "Марина", "Marina", "Здесь можно рассказать о состоянии байка, комплектации и впечатлении от доставки. Текст легко заменить реальным отзывом гостя.", "This space can describe the bike, included equipment and delivery. The sample text can easily be replaced with a genuine guest review."],
  ["И", "Илья", "Ilya", "Пример отзыва о долгой аренде: насколько удобно продлить срок, задать вопрос в дороге и договориться о возврате.", "A sample long-rental review: how easy it was to extend, ask a question on the road and arrange the return."],
  ["Е", "Елена", "Elena", "В этом месте гость может поделиться маршрутом, впечатлениями от байка и рекомендациями для следующих путешественников.", "Here a guest can share their route, impressions of the bike and tips for future travellers."]
];

function renderReviews() {
  const cards = reviewItems.map(([letter, ru, en, quoteRu, quoteEn], index) => `<article class="review-card"><div class="review-card-top"><span class="review-stars" aria-label="5 из 5 · демонстрация" data-en-label="5 out of 5 · demonstration">★★★★★</span><span class="review-demo" data-en="Sample">Демо</span></div><blockquote data-en="${quoteEn}">${quoteRu}</blockquote><footer><span class="review-avatar" aria-hidden="true">${letter}</span><div><strong data-en="${en}">${ru}</strong><span data-en="Sample review layout">Пример оформления отзыва</span></div></footer></article>`).join("");
  return `<section class="reviews" aria-labelledby="reviews-title"><header class="section-heading reviews-heading"><div><p class="section-kicker" data-en="Guest impressions">Впечатления гостей</p><h2 id="reviews-title" data-en="Guest reviews">Отзывы гостей</h2><p class="reviews-disclaimer" data-en="Layout preview · demonstration texts and rating">Макет блока · демонстрационные тексты и рейтинг</p></div><div class="reviews-summary" aria-label="Демонстрационный рейтинг 5 из 5" data-en-label="Demonstration rating, 5 out of 5"><strong>5,0</strong><span><span class="review-stars" aria-hidden="true">★★★★★</span><small data-en="Demo rating">Демо-рейтинг</small></span></div></header><div class="reviews-carousel"><div class="reviews-track" tabindex="0" role="region" aria-label="Демонстрационные отзывы. Используйте стрелки влево и вправо." data-en-label="Sample reviews. Use the left and right arrow keys.">${cards}</div><div class="reviews-controls"><p><span data-review-current>1</span> / ${reviewItems.length}</p><div><button type="button" data-review-previous aria-label="Предыдущий отзыв" data-en-label="Previous review"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button><button type="button" data-review-next aria-label="Следующий отзыв" data-en-label="Next review">${arrow}</button></div><a href="https://t.me/MaksimMilko" target="_blank" rel="noopener noreferrer" data-en="Leave a review">Оставить отзыв</a></div></div></section>`;
}

export function renderHomeSections() {
  return renderGuideTeaser() + renderReviews();
}
