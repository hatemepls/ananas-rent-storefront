// This file runs only inside the generated preview. No requests leave the browser.
(() => {
  const bikes = [
    {slug: "demo-adv", name: "Honda ADV 160", size: "large", photo: "adv", availability: "available", daily: 450},
    {slug: "demo-scoopy", name: "Honda Scoopy", size: "small", photo: null, availability: "on_request", daily: 250},
    {slug: "demo-nmax", name: "Yamaha NMAX", size: "medium", photo: null, availability: "busy", daily: 350},
    {slug: "demo-city", name: "Honda City", vehicle_type: "car", size: null, photo: null, availability: "on_request", daily: 1000}
  ];
  const today = new Intl.DateTimeFormat("sv-SE", {timeZone:"Asia/Bangkok"}).format(new Date());
  const dayCount = (start, end) => (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
  const validDays = days => Number.isInteger(days) && days >= 1 && days <= 367;
  function quote(bike, days) {
    const day = bike.daily * 100, month = day * 20;
    return {days, monthly_estimate:false, deposit_minor:200000,
      rate_minor:Math.floor(days / 30) * month + (days % 30) * day};
  }
  const json = (data, status = 200) => new Response(JSON.stringify(data), {status, headers: {"Content-Type": "application/json"}});
  window.fetch = async (input, options = {}) => {
    const url = new URL(input, "https://preview.invalid");
    if (url.origin !== "https://preview.invalid") return json({}, 404);
    if (url.pathname === "/rent/api/inquiries" && options.method === "POST") {
      const {request_key, slug, start, end} = JSON.parse(options.body);
      const bike = bikes.find(item => item.slug === slug);
      const days = dayCount(start, end);
      if (!bike || !validDays(days) || !/^[a-f0-9]{32}$/.test(request_key)) return json({}, 400);
      const {rate_minor, deposit_minor} = quote(bike, days);
      return json({reference:"R-" + request_key.slice(0, 10).toUpperCase(),
        receipt:{vehicle_name:bike.name, start, end, rate_minor, deposit_minor}}, 201);
    }
    if (url.pathname !== "/rent/api/catalog") return json({}, 404);
    const start = url.searchParams.get("start");
    const end = url.searchParams.get("end");
    const dated = Boolean(start || end);
    const days = dated ? dayCount(start, end) : Number(url.searchParams.get("days"));
    const params = url.searchParams;
    if ((dated || params.has("days")) && !validDays(days)) return json({}, 400);
    if (params.has("quote")) {
      const bike = bikes.find(item => item.slug === params.get("quote"));
      return bike ? json(quote(bike, days)) : json({}, 404);
    }
    if (params.has("budget")) {
      const candidates = bikes.filter(bike => bike.vehicle_type !== "car")
        .map(bike => ({slug:bike.slug, name:bike.name, ...quote(bike, days)}));
      return json({days, items:candidates.filter(item => item.rate_minor <= Number(params.get("budget")))});
    }
    const states = {available:"free", on_request:"unknown", busy:"busy"};
    const items = bikes.map(bike => ({
      ...bike, vehicle_type:bike.vehicle_type || "motorbike", rented_until:null,
      features:["helmets"], rates:{day:bike.daily * 100, month:bike.daily * 2000},
      calendar:Array(30).fill(states[bike.availability]),
      ...(dated ? quote(bike, days) : {})
    }));
    const period = dated ? {start, end, days} : {};
    return json({demo:false, inquiries_enabled:true, calendar_start:today, ...period, items});
  };
})();
