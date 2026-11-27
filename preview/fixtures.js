// This file runs only inside the generated preview. No requests leave the browser.
(() => {
  const bikes = [
    {slug: "demo-adv", name: "Honda ADV 160", size: "large", photo: "adv", availability: "available", daily: 450},
    {slug: "demo-scoopy", name: "Honda Scoopy", size: "small", photo: null, availability: "on_request", daily: 250},
    {slug: "demo-nmax", name: "Yamaha NMAX", size: "medium", photo: null, availability: "busy", daily: 350}
  ];
  const json = (data, status = 200) => new Response(JSON.stringify(data), {status, headers: {"Content-Type": "application/json"}});
  window.fetch = async (input, options = {}) => {
    const url = new URL(input, "https://preview.invalid");
    if (url.origin !== "https://preview.invalid") return json({}, 404);
    if (url.pathname === "/rent/api/inquiries" && options.method === "POST") {
      const {request_key} = JSON.parse(options.body);
      if (!/^[a-f0-9]{32}$/.test(request_key)) return json({}, 400);
      return json({reference: "R-" + request_key.slice(0, 10).toUpperCase()}, 201);
    }
    if (url.pathname !== "/rent/api/catalog") return json({}, 404);
    const start = url.searchParams.get("start");
    const end = url.searchParams.get("end");
    const dated = Boolean(start || end);
    const days = (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
    if (dated && (!Number.isInteger(days) || days < 1)) return json({}, 400);
    const items = bikes.map(({daily, ...bike}) => ({
      ...bike, rented_until: null, monthly_estimate: false, deposit_minor: 200000,
      rate_minor: dated ? daily * days * 100 : null
    }));
    const period = dated ? {start, end, days} : {};
    return json({demo: dated, inquiries_enabled: true, ...period, items});
  };
})();
