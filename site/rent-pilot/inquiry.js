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
  const channel = document.getElementById('inquiry-channel');
  const contactLabel = document.getElementById('inquiry-contact-label');
  const hotel = document.getElementById("inquiry-hotel");
  const send = document.getElementById("inquiry-send");
  const status = document.getElementById("inquiry-status");
  const another = document.getElementById("inquiry-another");
  const receiptTools = document.getElementById("receipt-tools");
  const receiptNumber = document.getElementById("receipt-number");
  const receiptCode = document.getElementById("receipt-code");
  const pdfLink = document.getElementById("receipt-pdf");
  const pdfRetry = document.getElementById("receipt-pdf-retry");
  const returnButton = document.getElementById("inquiry-close");
  const receiptPage = document.getElementById('receipt-page');
  const receiptMissing = document.getElementById('receipt-missing');
  const savedLink = document.getElementById('saved-request-link');
  const otherRequestLink = document.getElementById('other-request-link');
  const supportForm = document.getElementById('request-support-form');
  const supportCode = document.getElementById('request-support-code');
  const supportChannel = document.getElementById('request-support-channel');
  const catalogueSections = document.querySelectorAll('.site-hero, #dates, #how');
  const panelHome = panel?.parentElement;
  const panelNext = panel?.nextElementSibling;
  const attempts = new Map();
  const validReceipt = /^R-[0-9A-F]{10}$/;
  const publicReceiptKey = 'ananas-public-receipts-v1';
  const contactModes = new Set(['telegram','whatsapp','phone']);
  let current;
  let receiptView = false;
  let savedReceipts = [];
  const pendingMessage = (method = current?.attempt.method) => {
    if (method === 'telegram' || method === 'whatsapp') {
      const channelName = method === 'telegram' ? 'Telegram' : 'WhatsApp';
      return t('Мы проверим наличие и напишем вам в ' + channelName + '.',
        'We’ll check availability and message you on ' + channelName + '.');
    }
    if (method === 'phone') return t('Мы проверим наличие и позвоним вам.',
      'We’ll check availability and call you.');
    return t('Дождитесь подтверждения по указанному контакту. Мы проверим наличие и согласуем выдачу.',
      'Please wait for confirmation via the contact details you provided. We’ll check availability and arrange pick-up.');
  };
  const moneyText = amount => amount === null ? t('Уточнит прокат','To be confirmed') :
    new Intl.NumberFormat(RentEdition.locale,{maximumFractionDigits:2}).format(amount / 100) + ' ฿';

  function deliveryForDays(days) {
    return publicSite && (days === 1 || days === 2) ? 30_000 : 0;
  }

  function rentLine(rate, days, plainLabel, footnote = false) {
    const delivery = deliveryForDays(days);
    const label = delivery ? t('Аренда с доставкой по Паттайе','Rental with delivery in Pattaya') + (footnote ? '*' : '') : plainLabel;
    return [label, rate === null ? null : rate + delivery];
  }

  function renderContactLabel() {
    if (!channel) return;
    const labels = {
      telegram:t('Контакт в Telegram (@username или номер с кодом страны)','Telegram contact (@username or phone with country code)'),
      whatsapp:t('Номер WhatsApp (с кодом страны)','WhatsApp number (with country code)'),
      phone:t('Номер для звонка (с кодом страны)','Phone number (with country code)')};
    contactLabel.textContent = labels[channel.value] || t('Ваш контакт (зависит от способа связи)', 'Your contact (for the selected method)');
    contact.placeholder = channel.value === 'telegram' ? '@username / +66…' : channel.value ? '+66…' : '';
    contact.inputMode = ['whatsapp','phone'].includes(channel.value) ? 'tel' : 'text';
  }
  channel?.addEventListener('change', () => {
    contact.setCustomValidity('');
    renderContactLabel();
  });

  function contactIssue() {
    const value = contact.value.trim();
    if (!value) return t('Укажите контакт для связи.','Enter your contact details.');
    if (!channel?.value) return '';
    const phone = /^\+[1-9][\d ().-]*$/.test(value) && /^[1-9]\d{5,14}$/.test(value.replace(/\D/g,''));
    const telegram = /^(?:@|https:\/\/t\.me\/)?[a-z][a-z0-9_]{4,31}$/i.test(value);
    if (phone || (channel.value === 'telegram' && telegram)) return '';
    return channel.value === 'telegram'
      ? t('Введите @username или номер Telegram с кодом страны, например +66…',
        'Enter a Telegram @username or a number with country code, e.g. +66…')
      : t('Укажите номер с кодом страны, например +66…','Enter a number with country code, e.g. +66…');
  }

  const chats = document.getElementById('booking-chats');
  const chatLinks = [...(chats?.querySelectorAll('a[data-chat]') || [])];

  function statusMessageUrl(endpoint, reference) {
    const url = new URL(endpoint);
    url.searchParams.set('text',t(
      'Здравствуйте! Подскажите, пожалуйста, статус заявки ' + reference + '.',
      'Hello! Could you check the status of my request ' + reference + '?'));
    return url.href;
  }

  function renderChats() {
    if (!chats || !current) return;
    chats.hidden = !publicSite || current.demo || Boolean(current.attempt.terminal);
    const reference = current.attempt.reference;
    for (const link of chatLinks) {
      link.href = reference ? statusMessageUrl(link.dataset.chat,reference) : link.dataset.chat;
      const messenger = link.dataset.channel === 'whatsapp' ? 'WhatsApp' : 'Telegram';
      link.textContent = reference ? t('Написать в ' + messenger,'Message on ' + messenger) : messenger;
    }
  }
  for (const link of chatLinks) {
    link.addEventListener('click', event => {
      if (!current || chats.hidden) { event.preventDefault(); return; }
      const {item, attempt, getSummary} = current;
      if (attempt.reference) return;
      const person = name.value.trim(), place = hotel?.value.trim();
      if (!person) {
        event.preventDefault();
        name.setCustomValidity(t('Введите имя.','Enter your name.'));
        name.reportValidity();
        return;
      }
      const summary = getSummary();
      const url = new URL(link.dataset.chat);
      const [rentLabel, rentTotal] = rentLine(item.rate_minor, current.data.days, t('Аренда','Rent'));
      const lines = [
        person ? t('Здравствуйте! Меня зовут ','Hello! My name is ') + person + '.' : t('Здравствуйте!','Hello!'),
        t('Хочу арендовать ','I’d like to rent ') + item.name + '.',
        t('Срок: ','Dates: ') + summary.dates,
        rentLabel + ': ' + moneyText(rentTotal),
        t('Возвратный залог: ','Refundable deposit: ') + moneyText(item.deposit_minor)
      ];
      if (place) lines.push(t('Отель или адрес: ','Hotel or address: ') + place);
      lines.push(t('Подтвердите, пожалуйста, наличие и условия выдачи.', 'Could you confirm availability and pick-up details?'));
      url.searchParams.set('text',lines.join('\n'));
      link.href = url.href;
    });
  }

  function renderReceipt() {
    if (!receiptTools) return;
    const reference = current.attempt.reference;
    receiptTools.hidden = !reference;
    receiptNumber.value = reference || "";
    receiptNumber.hidden = !reference || current.copyState !== "manual";
    if (receiptCode) receiptCode.textContent = reference || '';
    document.getElementById("receipt-feedback").textContent = !reference ? "" :
      current.copyState === "copied" ? t("Код скопирован.", "Code copied.") :
      current.copyState === "manual" ? t("Код выделен. Нажмите «Копировать».", "Code selected. Choose Copy.") : "";
  }

  function receiptDetails({attempt,item,data}) {
    const details = attempt.snapshot;
    const amount = value => value === null || Number.isSafeInteger(value) && value >= 0;
    if (details && typeof details.vehicle_name === 'string' && details.vehicle_name &&
        details.vehicle_name.length <= 160 && details.start === data.start && details.end === data.end &&
        amount(details.rate_minor) && amount(details.deposit_minor)) return details;
    return {vehicle_name:item.name,start:data.start,end:data.end,rate_minor:null,deposit_minor:null};
  }

  function receiptRows(inquiry) {
    const details = receiptDetails(inquiry);
    const [label, total] = rentLine(details.rate_minor, inquiry.data.days, t('Стоимость аренды','Rental price'));
    return [[label,moneyText(total)],
      [t('Возвратный залог','Refundable deposit'),moneyText(details.deposit_minor)]];
  }

  let pdfLibrary;
  function loadPdfLibrary() {
    if (window.PDFLib) return Promise.resolve(window.PDFLib);
    pdfLibrary ??= new Promise((resolve,reject) => {
      const script=document.createElement('script');
      script.src='/rent-pilot/inquiry.js?asset=pdf-lib';
      script.onload=()=>window.PDFLib ? resolve(window.PDFLib) : reject(new Error('PDF library unavailable'));
      script.onerror=()=>reject(new Error('PDF library unavailable'));
      document.head.append(script);
    }).catch(error=>{pdfLibrary=null;throw error;});
    return pdfLibrary;
  }

  function logoForPdf() {
    return new Promise(resolve=>{
      const image=new Image();
      image.onload=()=>resolve(image);
      image.onerror=()=>resolve(null);
      image.src='/rent-pilot/assets/rent-avatar-original.png';
    });
  }

  async function makeReceiptPdf(inquiry) {
    const reference=inquiry.attempt.reference, details=receiptDetails(inquiry);
    const heading=t('Заявка на аренду','Rental request');
    const queued=t('Ожидает подтверждения проката','Awaiting rental team confirmation');
    const codeLabel=t('Код заявки','Request code');
    const dates=inquiry.getSummary().dates;
    const rows=receiptRows(inquiry);
    const message=pendingMessage(inquiry.attempt.method);
    const [{PDFDocument,StandardFonts,rgb},logo]=await Promise.all([loadPdfLibrary(),logoForPdf()]);
    const width=595, height=842, left=46, textWidth=width-2*left;
    const canvas=document.createElement('canvas');
    canvas.width=2*width;canvas.height=2*height;
    const ctx=canvas.getContext('2d');
    ctx.scale(2,2);ctx.textBaseline='top';
    ctx.fillStyle='#fbf8ee';ctx.fillRect(0,0,width,height);
    ctx.fillStyle='#17382b';ctx.fillRect(0,0,width,137);
    ctx.fillStyle='#edb45b';ctx.fillRect(0,134,width,3);
    if (logo) ctx.drawImage(logo,left,36,62,62);
    ctx.fillStyle='#fff8e9';ctx.font='bold 28px Georgia, serif';
    ctx.fillText('Ananas Rent Co.',logo?left+77:left,40);
    ctx.fillStyle='#ffd385';ctx.font='15px Arial, sans-serif';
    ctx.fillText(t('Аренда байков в Паттайе','Motorbike rental in Pattaya'),logo?left+77:left,79);

    let y=174;
    function paragraph(text,font,color,step) {
      ctx.font=font;ctx.fillStyle=color;
      const lines=[];
      let line='';
      for (const word of text.split(/\s+/u)) {
        const combined=line ? line+' '+word : word;
        if (ctx.measureText(combined).width <= textWidth) {line=combined;continue;}
        if (line) lines.push(line);
        line='';
        for (const char of word) {
          if (line && ctx.measureText(line+char).width>textWidth) {lines.push(line);line='';}
          line+=char;
        }
      }
      if (line) lines.push(line);
      for (const item of lines) {ctx.fillText(item,left,y);y+=step;}
    }
    paragraph(heading,'bold 31px Georgia, serif','#17382b',43);
    paragraph(queued,'bold 15px Arial, sans-serif','#6a4c22',24);
    y+=26;
    paragraph(details.vehicle_name,'bold 24px Arial, sans-serif','#17382b',31);
    paragraph(dates,'15px Arial, sans-serif','#425b4b',22);
    y+=13;
    for (const [label,value] of rows) {
      ctx.fillStyle='#ccd6c6';ctx.fillRect(left,y,textWidth,1);y+=14;
      paragraph(label,'14px Arial, sans-serif','#425b4b',21);
      paragraph(value,'bold 22px Arial, sans-serif','#17382b',33);
    }
    y+=6;
    ctx.fillStyle='#e5ecdf';ctx.fillRect(left-10,y-5,textWidth+20,61);
    paragraph(codeLabel,'14px Arial, sans-serif','#425b4b',22);
    const referenceY=y;
    y+=65;
    paragraph(message,'15px Arial, sans-serif','#425b4b',21);
    y=height-58;
    paragraph('ananasrent.cloud','bold 14px Arial, sans-serif','#17382b',20);
    const pdf=await PDFDocument.create();
    const page=pdf.addPage([width,height]);
    const image=await pdf.embedPng(canvas.toDataURL('image/png'));
    page.drawImage(image,{x:0,y:0,width,height});
    const font=await pdf.embedFont(StandardFonts.HelveticaBold);
    page.drawText(reference,{x:left,y:height-referenceY-18,size:18,font,color:rgb(.09,.22,.17)});
    pdf.setTitle('Ananas Rent Co. - Rental request');
    pdf.setSubject(reference);
    pdf.setAuthor('Ananas Rent Co.');
    return pdf.save();
  }

  function releasePdf() {
    if (!pdfLink) return;
    if (current?.pdf?.url) URL.revokeObjectURL(current.pdf.url);
    if (current) current.pdf=null;
    pdfLink.removeAttribute('href');
    pdfLink.hidden=true;
    pdfRetry.hidden=true;
  }

  async function prepareReceiptPdf() {
    if (!pdfLink) return;
    const inquiry=current, language=RentEdition.code;
    if (inquiry.pdf?.language===language) return;
    releasePdf();
    const job={language};
    inquiry.pdf=job;
    try {
      const bytes=await makeReceiptPdf(inquiry);
      if (current!==inquiry || inquiry.pdf!==job) return;
      job.url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
      pdfLink.href=job.url;
      pdfLink.download='Ananas-Rent-'+inquiry.attempt.reference+'.pdf';
      pdfLink.hidden=false;
    } catch {
      if (current===inquiry && inquiry.pdf===job) pdfRetry.hidden=false;
    }
  }
  pdfRetry?.addEventListener('click',()=>{
    releasePdf();
    void prepareReceiptPdf();
  });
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
      byte => byte.toString(16).padStart(2, "0")).join(""), reference:saved.reference,
      snapshot:saved.snapshot, busy:false};
    attempts.set(slot, attempt);
    return attempt;
  }
  function remember(slot, attempt) {
    try { sessionStorage.setItem(slot, JSON.stringify({key:attempt.key, reference:attempt.reference, snapshot:attempt.snapshot})); }
    catch { /* in-memory retries still reuse the key */ }
  }

  function safePublicReceipt(value) {
    if (!value || !validReceipt.test(value.reference)) return null;
    const {snapshot} = value;
    if (!snapshot || typeof snapshot.vehicle_name !== 'string' || !snapshot.vehicle_name.trim() ||
        snapshot.vehicle_name.length > 160) return null;
    const day = input => /^\d{4}-\d\d-\d\d$/.test(input) && !Number.isNaN(Date.parse(input)) &&
      new Date(input).toISOString().slice(0,10) === input;
    if (!day(snapshot.start) || !day(snapshot.end)) return null;
    const days = (Date.parse(snapshot.end) - Date.parse(snapshot.start)) / 86400000 + 1;
    const amount = input => input === null || (Number.isSafeInteger(input) && input >= 0);
    if (days < 1 || days > 367 || !amount(snapshot.rate_minor) || !amount(snapshot.deposit_minor)) return null;
    return {reference:value.reference, method:contactModes.has(value.method) ? value.method : '',
      snapshot:{vehicle_name:snapshot.vehicle_name, start:snapshot.start, end:snapshot.end,
        rate_minor:snapshot.rate_minor, deposit_minor:snapshot.deposit_minor}};
  }

  function saveReceipts() {
    const data = JSON.stringify(savedReceipts);
    try { localStorage.setItem(publicReceiptKey,data); return; } catch { /* private browsing fallback */ }
    try { sessionStorage.setItem(publicReceiptKey,data); } catch { /* current page still has the receipt */ }
  }

  function restoreReceipts() {
    function read(type) {
      try {
        const data = JSON.parse(window[type].getItem(publicReceiptKey));
        return Array.isArray(data) ? data.slice(0,5).map(safePublicReceipt).filter(Boolean) : [];
      } catch { return []; }
    }
    const recovered = read('localStorage');
    const fallback = recovered.length ? recovered : read('sessionStorage');
    if (fallback.length) savedReceipts = fallback;
    try {
      // Recover receipts saved by earlier versions in this tab.
      for (const key of Object.keys(sessionStorage).reverse()) {
        if (savedReceipts.length >= 5) break;
        if (!key.startsWith('ananas-inquiry-v1/public/')) continue;
        const entry = safePublicReceipt(JSON.parse(sessionStorage.getItem(key)));
        if (entry && !savedReceipts.some(row => row.reference === entry.reference)) savedReceipts.push(entry);
      }
    } catch { /* recent receipts are still available */ }
    if (savedReceipts.length) saveReceipts();
  }

  function receiptUrl(reference = '') {
    const url = new URL('/rent/', location.origin);
    url.searchParams.set('view','request');
    url.searchParams.set('lang',RentEdition.code);
    url.hash = reference;
    return url;
  }

  function updateSavedLink() {
    if (!savedLink) return;
    const latest = savedReceipts[0];
    savedLink.hidden = receiptView;
    savedLink.href = receiptUrl(latest?.reference);
    savedLink.textContent = latest ? t('Моя заявка','My request') : t('Связаться по заявке','Ask about a request');
    otherRequestLink.href = receiptUrl();
    otherRequestLink.textContent = t('Связаться по другому коду','Use another request code');
  }

  function savePublicReceipt(attempt) {
    const record = safePublicReceipt(attempt);
    if (!record) return false;
    savedReceipts = [record, ...savedReceipts.filter(row => row.reference !== record.reference)].slice(0,5);
    saveReceipts();
    updateSavedLink();
    return true;
  }

  supportCode?.addEventListener('input', () => supportCode.setCustomValidity(''));
  supportForm?.addEventListener('submit', event => {
    event.preventDefault();
    const reference = supportCode.value.trim().toUpperCase().replace(/\s*[-‑–—]\s*/g,'-');
    supportCode.setCustomValidity(validReceipt.test(reference) ? '' :
      t('Введите код в формате R-0000000000.','Enter a code in the format R-0000000000.'));
    if (!supportForm.reportValidity()) return;
    const messenger = chatLinks.find(link => link.dataset.channel === supportChannel.value);
    if (!messenger) return;
    history.replaceState(null,'',receiptUrl(reference));
    location.assign(statusMessageUrl(messenger.dataset.chat,reference));
  });

  function syncReceiptPage() {
    if (!receiptPage) return;
    const requested = new URLSearchParams(location.search).get('view') === 'request';
    if (!requested && !receiptView) { updateSavedLink(); return; }
    receiptView = requested;
    receiptPage.hidden = !requested;
    catalogueSections.forEach(section => { section.hidden = requested; });
    updateSavedLink();
    hide(true);
    if (!requested) {
      panelHome.insertBefore(panel,panelNext);
      scrollTo({top:0,left:0,behavior:'instant'});
      return;
    }
    const reference = location.hash.slice(1);
    const attempt = savedReceipts.find(row => row.reference === reference);
    receiptMissing.hidden = Boolean(attempt);
    if (attempt) {
      const {vehicle_name, start, end} = attempt.snapshot;
      const days = (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
      const getSummary = () => {
        const format = new Intl.DateTimeFormat(RentEdition.locale,{dateStyle:'medium',timeZone:'UTC'});
        const period = start === end ? format.format(new Date(start)) :
          format.format(new Date(start)) + ' — ' + format.format(new Date(end));
        const unit = RentEdition.code === 'en' ? (days === 1 ? 'day' : 'days') :
          ({one:'день',few:'дня',many:'дней'})[new Intl.PluralRules('ru').select(days)];
        return {dates:period + ' · ' + days + ' ' + unit, rows:[]};
      };
      current = {attempt:{...attempt}, data:{start,end,days}, item:{name:vehicle_name}, getSummary, demo:false};
      const cover = document.getElementById('inquiry-cover');
      cover.replaceChildren();
      cover.hidden = true;
      receiptPage.append(panel);
      panel.hidden = false;
      updateLanguage();
      title.focus({preventScroll:true});
    } else {
      supportCode.value = validReceipt.test(reference) ? reference : '';
      supportCode.setCustomValidity('');
    }
    scrollTo({top:0,left:0,behavior:'instant'});
  }

  function render() {
    const {attempt, demo} = current;
    const receipt = attempt.reference;
    title.textContent = receipt ? publicSite ? t("Заявка принята в работу","Request received") : t("Заявка ","Inquiry ") + receipt : publicSite
      ? t("Заявка на бронь","Booking request") : t("Заявка в прокат","Rental inquiry");
    form.hidden = Boolean(receipt);
    if (another) another.hidden = !receipt;
    panel.classList.toggle('received',publicSite && Boolean(receipt));
    if (publicSite && receipt) {
      const details = receiptDetails(current);
      document.getElementById('inquiry-bike').textContent = details.vehicle_name;
      document.getElementById('inquiry-prices').replaceChildren(...receiptRows(current).map(([label,value]) => {
        const row=document.createElement('div'), term=document.createElement('dt'), definition=document.createElement('dd');
        row.className='money-row';term.textContent=label;definition.textContent=value;
        row.append(term,definition);return row;
      }));
      void prepareReceiptPdf();
    }
    renderChats(); renderReceipt();
    if (otherRequestLink) otherRequestLink.hidden = !receiptView || !receipt;
    send.disabled = attempt.busy || Boolean(attempt.terminal);
    name.readOnly = contact.readOnly = attempt.busy || Boolean(attempt.payload);
    if (hotel) hotel.readOnly = name.readOnly;
    if (channel) channel.disabled = name.readOnly;
    renderContactLabel();
    send.textContent = attempt.busy ? t("Отправляем…","Sending…") : attempt.payload ? t("Повторить отправку","Retry submission") : t("Отправить заявку","Send inquiry");
    status.textContent = receipt ? (publicSite ? pendingMessage() : demo ? t("Учебный гараж принял тестовую заявку.","The demo garage received your test inquiry.") :
      t("Заявка передана владельцу. Бронь появится после его подтверждения.","Your inquiry has reached the owner. Your booking is confirmed once the owner agrees the details.")) :
      attempt.busy ? t("Ждём номер заявки…","Waiting for your reference…") : attempt.message ? t(...attempt.message) : "";
    returnButton.textContent = receiptView ? t('Вернуться в каталог','Back to the catalogue') :
      attempt.terminal ? t("Проверить даты заново","Check dates again") : t("Вернуться к байкам","Back to bikes");
  }

  function open(button, item, data, getSummary) {
    releasePdf();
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
    if (channel) channel.value = attempt.payload?.contact_method || '';
    if (hotel) hotel.value = attempt.payload?.hotel || "";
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
      publicSite ? t("Мы используем этот контакт, чтобы ответить на вашу заявку. После отправки дождитесь нашего сообщения или звонка.",
        "We’ll use these details to reply to your request. Once you submit it, wait for our message or call.") :
        t("Прокат свяжется с вами, чтобы согласовать выдачу и подтвердить бронь.","The rental team will contact you to arrange pick-up and confirm your booking.");
    name.setCustomValidity(""); contact.setCustomValidity("");
    render();
  }
  function hide(force = false) {
    if (receiptView && !force) return;
    releasePdf();
    current = null;
    panel.hidden = true;
    form.reset();
  }
  another?.addEventListener("click", () => {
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
    if (receiptView) {
      location.assign('/rent/?lang=' + RentEdition.code);
      return;
    }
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
    contact.setCustomValidity(contactIssue());
    if (!form.reportValidity()) return;
    attempt.payload ??= {request_key:attempt.key, slug:item.slug, start:data.start, end:data.end,
      name:name.value.trim(), contact:contact.value.trim(),
      ...(channel ? {contact_method:channel.value} : {}),
      ...(hotel?.value.trim() ? {hotel:hotel.value.trim()} : {}),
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
          attempt.message = ["Введите те же данные, что в первоначальной заявке.","Use the same details as in your original inquiry."];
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
        if (publicSite) {
          attempt.snapshot = response.receipt;
          attempt.method = attempt.payload.contact_method;
        }
        attempt.payload = null;
        remember(slot, attempt);
      }
    } catch {
      attempt.message = ["Номер заявки пока не получен. Повторите отправку, чтобы проверить результат.","No reference has arrived yet. Retry to check whether the inquiry was received."];
    } finally {
      clearTimeout(timeout);
      attempt.busy = false;
      const saved = publicSite && attempt.reference && savePublicReceipt(attempt);
      if (current?.attempt === attempt && saved) {
        history.pushState(null,'',receiptUrl(attempt.reference));
        syncReceiptPage();
      } else if (current?.attempt === attempt) {
        render();
        if (attempt.reference) {
          form.reset();
          title.focus();
        }
      }
    }
  });
  if (receiptPage) {
    restoreReceipts();
    syncReceiptPage();
    window.addEventListener('popstate',syncReceiptPage);
    for (const link of [savedLink,otherRequestLink]) {
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        history.pushState(null,'',link.href);
        syncReceiptPage();
      });
    }
    window.addEventListener('pageshow',event => {
      if (event.persisted) { restoreReceipts(); syncReceiptPage(); }
    });
    document.addEventListener('rentlanguagechange', () => {
      updateSavedLink();
      if (receiptView) history.replaceState(null,'',receiptUrl(location.hash.slice(1)));
    });
  }
  window.AnanasVisit = {request, uploadCover, mode, showMode, open, hide, updateLanguage, deliveryForDays, rentLine,
    isReceiptPage: () => receiptView};
})();
