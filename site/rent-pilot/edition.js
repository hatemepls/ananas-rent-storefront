"use strict";

// Capture the original labels once. Model names, contacts and other record data are never translated.
const RentEdition = (() => {
  const key = "ananas-rent-language";
  const mounted = document.body.dataset.sitePilot === "owner" && window.parent !== window;
  const buttons = [...document.querySelectorAll("#language-switch [data-lang]")];
  const editionLinks = [...document.querySelectorAll('a[data-edition-link]')];
  const labels = [...document.querySelectorAll("[data-en], [data-en-label]")].map(el => ({
    el, text:el.dataset.en === undefined ? null : el.textContent, label:el.getAttribute("aria-label")
  }));
  let stored, parentLanguage;
  try { stored = localStorage.getItem(key); } catch { /* optional in private browsing */ }
  if (mounted) parentLanguage = window.parent.document.documentElement.lang;
  const explicit = new URLSearchParams(location.search).get("lang");
  const supported = value => value === "ru" || value === "en";
  const preferred = (parentLanguage || navigator.language || "ru").toLowerCase().split("-")[0];
  let language = [explicit, stored, preferred].find(supported) || "en";

  function paint() {
    document.documentElement.lang = language;
    for (const {el, text, label} of labels) {
      if (text !== null) el.textContent = language === "en" ? el.dataset.en : text;
      if (el.dataset.enLabel !== undefined) el.setAttribute("aria-label", language === "en" ? el.dataset.enLabel : label);
    }
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.lang === language));
    for (const link of editionLinks) {
      const url = new URL(link.href);
      url.searchParams.set('lang', language);
      link.href = url.pathname + url.search + url.hash;
    }
    if (mounted) window.parent.postMessage({type:"ananas:site-language",language}, window.parent.location.origin);
  }
  for (const button of buttons) button.addEventListener("click", () => {
    if (language === button.dataset.lang) return;
    language = button.dataset.lang;
    try { localStorage.setItem(key, language); } catch { /* selection still applies in this tab */ }
    if (explicit && !mounted) {
      try {
        const url = new URL(location.href);
        url.searchParams.set("lang", language);
        history.replaceState(null, "", url);
      } catch { /* file previews may restrict history changes */ }
    }
    paint();
    document.dispatchEvent(new Event("rentlanguagechange"));
  });
  paint();
  return {
    get code() { return language; },
    get locale() { return language === "en" ? "en-GB" : "ru-RU"; },
    t(ru, en) { return language === "en" ? en : ru; }
  };
})();
