// The time now in 4 cities, which the person picks in the settings. The first one is the base for the differences in hours.
// name, zone, latitude, longitude. A list holds 50 at most.
const CITIES = [
  ["Adelaide", "Australia/Adelaide", -34.93, 138.6],
  ["Amsterdam", "Europe/Amsterdam", 52.37, 4.9],
  ["Arnhem", "Europe/Amsterdam", 51.98, 5.91],
  ["Athene", "Europe/Athens", 37.98, 23.73],
  ["Auckland", "Pacific/Auckland", -36.85, 174.76],
  ["Bali", "Asia/Makassar", -8.65, 115.22],
  ["Bangkok", "Asia/Bangkok", 13.76, 100.5],
  ["Barcelona", "Europe/Madrid", 41.39, 2.17],
  ["Berlijn", "Europe/Berlin", 52.52, 13.4],
  ["Bogota", "America/Bogota", 4.71, -74.07],
  ["Boston", "America/New_York", 42.36, -71.06],
  ["Brisbane", "Australia/Brisbane", -27.47, 153.03],
  ["Brussel", "Europe/Brussels", 50.85, 4.35],
  ["Caïro", "Africa/Cairo", 30.04, 31.24],
  ["Canberra", "Australia/Sydney", -35.28, 149.13],
  ["Chicago", "America/Chicago", 41.88, -87.63],
  ["Darwin", "Australia/Darwin", -12.46, 130.84],
  ["Delhi", "Asia/Kolkata", 28.61, 77.21],
  ["Denver", "America/Denver", 39.74, -104.99],
  ["Dubai", "Asia/Dubai", 25.2, 55.27],
  ["Dublin", "Europe/Dublin", 53.35, -6.26],
  ["Helsinki", "Europe/Helsinki", 60.17, 24.94],
  ["Hongkong", "Asia/Hong_Kong", 22.32, 114.17],
  ["Honolulu", "Pacific/Honolulu", 21.31, -157.86],
  ["Istanbul", "Europe/Istanbul", 41.01, 28.98],
  ["Jakarta", "Asia/Jakarta", -6.21, 106.85],
  ["Kaapstad", "Africa/Johannesburg", -33.92, 18.42],
  ["Lissabon", "Europe/Lisbon", 38.72, -9.14],
  ["Londen", "Europe/London", 51.51, -0.13],
  ["Los Angeles", "America/Los_Angeles", 34.05, -118.24],
  ["Madrid", "Europe/Madrid", 40.42, -3.7],
  ["Manilla", "Asia/Manila", 14.6, 120.98],
  ["Melbourne", "Australia/Melbourne", -37.81, 144.96],
  ["Miami", "America/New_York", 25.76, -80.19],
  ["Mumbai", "Asia/Kolkata", 19.08, 72.88],
  ["Nairobi", "Africa/Nairobi", -1.29, 36.82],
  ["New York", "America/New_York", 40.71, -74.01],
  ["Oslo", "Europe/Oslo", 59.91, 10.75],
  ["Paramaribo", "America/Paramaribo", 5.87, -55.17],
  ["Parijs", "Europe/Paris", 48.86, 2.35],
  ["Perth", "Australia/Perth", -31.95, 115.86],
  ["Rome", "Europe/Rome", 41.9, 12.5],
  ["São Paulo", "America/Sao_Paulo", -23.55, -46.63],
  ["Seoul", "Asia/Seoul", 37.57, 126.98],
  ["Shanghai", "Asia/Shanghai", 31.23, 121.47],
  ["Singapore", "Asia/Singapore", 1.35, 103.82],
  ["Tasmanië", "Australia/Hobart", -42.88, 147.33],
  ["Tokio", "Asia/Tokyo", 35.68, 139.69],
  ["Toronto", "America/Toronto", 43.65, -79.38],
  ["Willemstad", "America/Curacao", 12.11, -68.93],
].map(([name, zone, lat, lon]) => ({ name, zone, lat, lon }));
const NAMES = CITIES.map(c => c.name);
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([k, s]) => [k, s.default]));
const chosen = ctx => { const { city1, city2, city3, city4 } = settingsOf(ctx), byName = n => CITIES.find(c => c.name === n), spare = Object.values(widget.settings); return [city1, city2, city3, city4].map((n, i) => byName(n) ?? byName(spare[i].default)); };
const TABLE = [7, 9, 11, 13]; // hours in the first city
const M = Modifier, P = ColorProvider, HOUR = 3600000, DAY = 86400000;
const { Normal, SemiBold, Bold } = FontWeight;
const K = { ground: P("#FFFFFF", "#1F1F1F"), ink: P("#191919", "#EFEFEF"), soft: P("#595959", "#B7B7B7"), day: P("#9FD8FF", "#9FD8FF"), night: P("#2B3A6B", "#46578F"), sun: P("#FFF3C4", "#FFF3C4"), rays: P("#B35C00", "#B35C00"), moon: P("#FFE08A", "#FFE08A"), grey: P("#4F7FA8", "#4F7FA8"), cloud: P("#FFFFFF", "#FFFFFF"), bolt: P("#FFE08A", "#FFE08A") };

const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
// Minutes that a zone is ahead of UTC at a moment.
const offsetOf = (now, zone) => {
  const p = {};
  for (const { type, value } of formatOf("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(new Date(now))) p[type] = +value;
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(now / 60000) * 60000) / 60000);
};
const weekday = (now, zone, more) => formatOf("nl-NL", { timeZone: zone, weekday: "short", ...more }).format(new Date(now));
// Is the sun up there? Low precision formula of the Astronomical Almanac, right to about 2 minutes.
const sunUp = (now, c) => {
  const r = Math.PI / 180, n = now / DAY - 10957.5, g = (357.528 + 0.9856003 * n) * r, l = (280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * r, e = 23.439 * r;
  const dec = Math.asin(Math.sin(e) * Math.sin(l)), ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), h = (280.46062 + 360.98564737 * n + c.lon) * r - ra;
  return Math.sin(c.lat * r) * Math.sin(dec) + Math.cos(c.lat * r) * Math.cos(dec) * Math.cos(h) > -0.01454;
};
const ahead = (now, c, base) => (offsetOf(now, c.zone) - offsetOf(now, base.zone)) / 60;
const sayAhead = n => n === 0 ? "gelijk" : (n < 0 ? "−" : "+") + String(Math.abs(n)).replace(".", ",") + " uur";

const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...more });
// About how wide a word gets, with room for a wider font.
const wideOf = (text, size) => Math.ceil([...text].reduce((n, c) => n + (/[mwMW]/.test(c) ? 0.98 : /[A-Z]/.test(c) ? 0.74 : /[iljtfr .·]/.test(c) ? 0.4 : 0.62), 0) * size);
// The time; with a 12 hour clock AM or PM stands small behind it.
const clock = (c, size, h12, m = M) => Row(m, { horizontalArrangement: Arrangement.spacedBy(3) },
  TextClock(M.alignByBaseline(), { format24Hour: "HH:mm", format12Hour: "h:mm", timeZone: c.zone, fontSize: size, fontWeight: Bold, color: K.ink }),
  h12 ? TextClock(M.alignByBaseline(), { format24Hour: "a", format12Hour: "a", timeZone: c.zone, fontSize: 13, color: K.soft }) : null);
const SUN = "M24 2L29 12L39.5 8.5L36 19L46 24L36 29L39.5 39.5L29 36L24 46L19 36L8.5 39.5L12 29L2 24L12 19L8.5 8.5L19 12z", MOON = "M29 6A19 19 0 1 0 42 31A16 16 0 0 1 29 6Z";
// WMO weather codes, as Open-Meteo gives them.
const kindOf = code => code == null ? null : code === 0 ? "clear" : code <= 2 ? "partly" : code === 3 ? "cloudy" : code < 50 ? "fog" : code >= 95 ? "storm" : (code >= 71 && code <= 77) || code === 85 || code === 86 ? "snow" : "rain";
const WORDS = { clear: "helder", partly: "half bewolkt", cloudy: "bewolkt", fog: "mist", rain: "regen", snow: "sneeuw", storm: "onweer" };
const CLOUD = "M13 34A8.5 8.5 0 0 1 13 17A12 12 0 0 1 35.5 14A10 10 0 0 1 36 34Z", BOLT = "M26 28L17 40L23 40L20 49L32 36L25.5 36L29 28Z";
// The sky over a city: a sun on blue or a moon on night blue, with the cloud, rain, snow, fog or lightning of this hour.
const sky = (s, up, kind) => Canvas(M.size(s).semantics({ contentDescription: (up ? "Dag" : "Nacht") + (kind ? ", " + WORDS[kind] : "") }), { viewport: [72, 72] }, d => {
  const open = !kind || kind === "clear", partly = kind === "partly";
  d.drawCircle({ color: !up ? K.night : open || partly ? K.day : K.grey, radius: 36, center: Offset(36, 36) });
  if (open || partly) d.translate(partly ? 20 : 12, partly ? 7 : 12, () => {
    d.drawPath({ path: Path(up ? SUN : MOON), color: up ? K.rays : K.moon });
    if (up) d.drawCircle({ color: K.sun, radius: 10, center: Offset(24, 24) });
  });
  if (!open) d.translate(partly ? 8 : 12, partly ? 22 : kind === "cloudy" ? 12 : 7, () => {
    const bar = (x1, y1, x2, y2) => d.drawLine({ color: K.cloud, start: Offset(x1, y1), end: Offset(x2, y2), strokeWidth: 3.5, cap: StrokeCap.Round });
    d.drawPath({ path: Path(CLOUD), color: K.cloud });
    if (kind === "rain") [14, 25, 36].forEach(x => bar(x, 40, x - 4, 49));
    if (kind === "snow") [[13, 41], [24, 47], [35, 41]].forEach(([x, y]) => d.drawCircle({ color: K.cloud, radius: 3, center: Offset(x, y) }));
    if (kind === "fog") { bar(9, 41, 39, 41); bar(14, 49, 34, 49); }
    if (kind === "storm") d.drawPath({ path: Path(BOLT), color: K.bolt });
  });
});

widget = {
  settings: {
    city1: { title: "Stad 1 (basis)", type: "list", choices: NAMES, default: "Arnhem", reload: true },
    city2: { title: "Stad 2", type: "list", choices: NAMES, default: "Canberra", reload: true },
    city3: { title: "Stad 3", type: "list", choices: NAMES, default: "Perth", reload: true },
    city4: { title: "Stad 4", type: "list", choices: NAMES, default: "Tasmanië", reload: true },
  },
  initialState: { weather: null }, // { city: { from: seconds, temp: [°C an hour], code: [WMO an hour] } }
  perSettings: ["weather"],
  refreshMinutes: 60,
  leftOut: { small: ["refresh"], wide: ["refresh"], tall: ["refresh"] },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  // The forecast by the hour for 3 days, so the picture of each hour ahead has its own weather.
  async load(ctx) {
    const picked = chosen(ctx);
    const res = await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + picked.map(c => c.lat).join(",") + "&longitude=" + picked.map(c => c.lon).join(",") + "&hourly=temperature_2m,weather_code&forecast_days=3&timezone=GMT&timeformat=unixtime");
    if (!res.ok) throw new Error("weather " + res.status);
    const list = await res.json();
    if (!Array.isArray(list) || list.length !== picked.length || list.some(one => !one?.hourly?.temperature_2m?.length)) throw new Error("weather shape");
    ctx.state.weather = Object.fromEntries(picked.map((c, i) => [c.name, { from: list[i].hourly.time[0], temp: list[i].hourly.temperature_2m, code: list[i].hourly.weather_code }]));
  },
  // A picture ahead for each moment when a day, a difference, the sun or the hour (the lanes in large) changes. The clocks tick by themselves.
  timeline(ctx) {
    const picked = chosen(ctx), step = HOUR / 4, first = Math.ceil((ctx.now + 1) / step) * step;
    const key = t => picked.map(c => weekday(t, c.zone) + offsetOf(t, c.zone) + sunUp(t, c)).join() + Math.floor(t / HOUR);
    const out = [];
    for (let i = 0, last = key(ctx.now); i < 64; i++) {
      const t = first + i * step, k = key(t);
      if (k !== last) out.push({ at: t, state: {} });
      last = k;
    }
    return out;
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, E = W < 150 || H < 130 ? 16 : 20, w = W - 2 * E, h = H - 2 * E, h12 = ctx.units.hours === 12;
    const fit = (room, most) => [34, 28, 20, 17, 15].find(s => s <= most && s * 2.75 + (h12 ? 26 : 0) <= room) ?? 13;
    const picked = chosen(ctx), weatherOf = c => {
      const one = ctx.state.weather?.[c.name], i = one ? Math.round((ctx.now / 1000 - one.from) / 3600) : -1, t = one?.temp[i], far = ctx.units.temperature === "fahrenheit";
      return t == null ? { temp: "", kind: null } : { temp: String(Math.round(far ? t * 1.8 + 32 : t) || 0).replace("-", "−") + (far ? "°F" : "°C"), kind: kindOf(one.code[i]) };
    };
    const cities = picked.map((c, i) => ({ ...c, ...weatherOf(c), up: sunUp(ctx.now, c), day: weekday(ctx.now, c.zone), diff: i ? sayAhead(ahead(ctx.now, c, picked[0])) : "" }));
    const join = (...parts) => parts.filter(Boolean).join(" · ");
    // Under a name: day, difference and temperature where all 3 fit for each city, else the temperature with the difference (or the day).
    const full = c => join(c.temp, c.day, c.diff), brief = c => c.temp ? join(c.temp, c.diff || c.day) : join(c.day, c.diff);
    const metaIn = room => cities.every(c => wideOf(full(c), 11.8) <= room) ? full : brief;
    const meta = c => join(c.day, c.diff);
    const page = (...kids) => Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding(E), ...kids));
    const mid = { verticalAlignment: Alignment.CenterVertically };

    // One line for a city: sky, name over day and difference, time at the end.
    const line = (c, high, most, m = M) => {
      const gap = w < 260 ? 8 : 12, need = Math.max(86, ...cities.map(c => Math.max(wideOf(c.name, 15), wideOf(brief(c), 13)))), room = w - 2 * gap - need, size = fit(room - 28, most), s = Math.max(28, Math.floor(Math.min(64, high * 0.78, room - size * 2.75 - (h12 ? 26 : 0))));
      const under = metaIn(w - 2 * gap - s - size * 2.75 - (h12 ? 26 : 0));
      return Row(M.fillMaxWidth().then(m), { ...mid, horizontalArrangement: Arrangement.spacedBy(gap) }, sky(s, c.up, c.kind),
        Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, say(c.name, 15, SemiBold, K.ink), say(under(c), 13, Normal, K.soft)), clock(c, size, h12));
    };
    const spread = kids => Column(M.fillMaxWidth().weight(1), { verticalArrangement: Arrangement.SpaceBetween }, kids);

    // Rows of at least `least` high: spread where all fit, else a list that scrolls and ends on a whole row.
    const rowsIn = (room, least, most) => {
      const k = Math.max(1, Math.floor(room / least));
      return k >= cities.length ? spread(cities.map(c => line(c, room / cities.length, most)))
        : LazyColumn(M.weight(1), itemsIndexed(cities, { key: (i, c) => i + c.name }, (i, c) => line(c, Math.min(room / k, 60), most, M.fillParentMaxHeight(1 / k))));
    };

    if (f === "wide") {
      if (H < 160) {
        // Flat: 4 columns of name, time and temperature.
        const share = c => Math.max(48, wideOf(c.name, 13)), all = cities.reduce((n, c) => n + share(c), 0), small = [13, 12].find(x => cities.every(c => wideOf(c.name, x) <= (w - 18) * share(c) / all)) ?? 11, col = (w - 18) * Math.min(...cities.map(share)) / all, size = [20, 17, 15].find(x => x * 2.75 <= col) ?? 13, ap = c => TextClock({ format24Hour: "a", format12Hour: "a", timeZone: c.zone, fontSize: 13, color: K.soft });
        return page(Row(M.fillMaxSize(), { ...mid, horizontalArrangement: Arrangement.spacedBy(6) }, cities.map(c => Column(M.weight(share(c)), { verticalArrangement: Arrangement.spacedBy(4) },
          say(c.name, small, SemiBold, K.ink, M.fillMaxWidth()), clock(c, size, false),
          Row({ horizontalArrangement: Arrangement.spacedBy(4) }, h12 ? ap(c) : null, c.temp && (!h12 || col >= 66) ? say(c.temp, 13, Normal, K.soft) : null)))));
      }
      // 2 by 2: sky, then name, time, and temperature with the difference.
      const cell = (w - 12) / 2, high = (h - 8) / 2, need = Math.max(...cities.map(c => Math.max(wideOf(c.name, 15), wideOf(brief(c), 13))), 77 + (h12 ? 26 : 0));
      if (cell - 38 < need || high < 74) return page(rowsIn(h, 40, 28));
      const s = Math.floor(Math.min(72, cell - 10 - need, high)), size = fit(cell - s - 10, high >= 84 ? 34 : 28);
      const tile = c => Row(M.weight(1), { ...mid, horizontalArrangement: Arrangement.spacedBy(10) }, sky(s, c.up, c.kind),
        Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, say(c.name, 15, SemiBold, K.ink), clock(c, size, h12), say(brief(c), 13, Normal, K.soft)));
      return page(spread([0, 2].map(i => Row(M.fillMaxWidth(), { horizontalArrangement: Arrangement.spacedBy(12) }, cities.slice(i, i + 2).map(tile)))));
    }

    // The time with AM or PM in the same text, and the largest size that fits.
    const one = (c, size) => TextClock({ format24Hour: "HH:mm", format12Hour: "h:mm a", timeZone: c.zone, fontSize: size, fontWeight: Bold, color: K.ink });
    const of = (room, sizes) => sizes.find(x => x * (h12 ? 4.6 : 2.75) <= room) ?? 13;

    if (f === "small") {
      // 4 equal rows: sky, name with temperature, time. A list, so the lowest cells scroll.
      const k = Math.min(4, Math.max(1, Math.floor(h / 40))), high = h / k, label = c => [c.name, c.temp].filter(Boolean).join(" ");
      const disc = Math.min(44, Math.floor(high) - 6), discs = w >= 130 && cities.every(c => wideOf(label(c), 11) <= w - disc - 8), room = w - (discs ? disc + 8 : 0);
      const day = cities.every(c => wideOf(join(label(c), c.day), 11.6) <= room), size = of(room, high >= 60 ? [28, 20, 15] : high >= 46 ? [20, 15] : [15]);
      return page(LazyColumn(M.weight(1), itemsIndexed(cities, { key: (i, c) => i + c.name }, (i, c) => Row(M.fillMaxWidth().fillParentMaxHeight(1 / k), { ...mid, horizontalArrangement: Arrangement.spacedBy(8) }, discs ? sky(disc, c.up, c.kind) : null,
        Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, say(day ? join(label(c), c.day) : label(c), 13, Normal, K.soft, M, { autoSize: TextAutoSize.StepBased({ minFontSize: 10, maxFontSize: 13 }) }), one(c, size))))));
    }

    if (f === "tall") {
      // Sky beside the name; over it where the cell is high; a small one at the end where it is narrow.
      const each = h / 4, over = each >= 150, beside = !over && w >= 130 && each >= 82, s = over ? Math.min(w, 96, Math.floor(each - 112)) : beside ? Math.min(56, Math.floor(each - 46), w - 10 - 88) : 20;
      const nameRoom = beside ? w - s - 10 : over ? (w >= 180 ? w - 72 : w) : w - s, long = cities.some(c => wideOf(c.name, 15) > nameRoom); // a long name: all names smaller
      const three = (beside && each >= 112) || over; // the temperature has a line of its own
      const words = c => [say(c.name, long ? 13 : 15, SemiBold, K.ink, beside || over ? M : M.weight(1)), three && c.temp ? say(c.temp, 13, SemiBold, K.ink) : null, say(three ? meta(c) : brief(c), 13, Normal, K.soft, M, { autoSize: TextAutoSize.StepBased({ minFontSize: 11, maxFontSize: 13 }) })];
      if (over && w >= 180) return page(spread(cities.map(c => Row(M.fillMaxWidth(), mid, Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, words(c), one(c, of(w - 84, [34, 28, 20]))), sky(72, c.up, c.kind)))));
      const pile = (c, m) => Column(M.fillMaxWidth().then(m), { verticalArrangement: Arrangement.spacedBy(4) },
        over ? [sky(s, c.up, c.kind), ...words(c)]
          : beside ? Row(M.fillMaxWidth(), { ...mid, horizontalArrangement: Arrangement.spacedBy(10) }, sky(s, c.up, c.kind), Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, words(c)))
          : [Row(M.fillMaxWidth(), mid, words(c)[0], sky(s, c.up, c.kind)), words(c)[2]],
        one(c, of(w, each < 104 ? [28, 20] : [34, 28, 20])));
      if (each >= 82) return page(spread(cities.map(c => pile(c, M))));
      const k = Math.max(1, Math.floor(h / 80));
      return page(LazyColumn(M.weight(1), itemsIndexed(cities, { key: (i, c) => i + c.name }, (i, c) => pile(c, M.fillParentMaxHeight(1 / k)))));
    }

    // large: the 4 cities, the light of the next 24 hours, and from 480 high a table to convert.
    const more = H >= 480 && W >= 320, strip = Math.min(20, Math.max(12, Math.floor(h / 24))), hour0 = Math.floor(ctx.now / HOUR) * HOUR, name = Math.max(56, ...cities.map(c => wideOf(c.name, 13) + 6));
    const lane = c => Row(M.fillMaxWidth(), mid, say(c.name, 13, Normal, K.soft, M.width(name)),
      Row(M.weight(1).height(strip).clip(RoundedCornerShape(6)).semantics({ contentDescription: "Licht en donker in " + c.name }), Array.from({ length: 24 }, (_, i) => sunUp(hour0 + (i + 0.5) * HOUR, c)).reduce((runs, up) => { const last = runs[runs.length - 1]; if (last?.up === up) last.n++; else runs.push({ up, n: 1 }); return runs; }, [])
        .map(run => Box(M.weight(run.n).fillMaxHeight().background(run.up ? K.day : K.night)))));
    const hourText = n => { const x = (n % 24 + 24) % 24, hh = Math.floor(x), mm = String(Math.round((x - hh) * 60)).padStart(2, "0"); return h12 ? (hh % 12 || 12) + ":" + mm + (hh < 12 ? " AM" : " PM") : String(hh).padStart(2, "0") + ":" + mm; };
    const dayText = n => { const d = Math.floor(n / 24), t = hourText(n); return (h12 ? t.replace(":00", "") : t) + (d ? (d > 0 ? " +" : " −") + Math.abs(d) : ""); }; // +1: a day later than in the first city
    const cells = (texts, weight, color) => Row(M.fillMaxWidth(), texts.map((t, i) => say(t, 13, weight, color, M.weight(Math.max(56, wideOf(cities[i].name, 13))).padding({ end: 4 }), { fontFeatureSettings: "tnum", autoSize: TextAutoSize.StepBased({ minFontSize: 10, maxFontSize: 13 }) })));
    const again = IconButton(M.size(20).requiredSize(32), { onClick: action("refresh") }, Icon("arrowClockwise", M.size(20), { tint: K.soft, contentDescription: "Weer verversen" }));
    const block = (title, ...kids) => Column(M.fillMaxWidth().padding({ top: h < 300 ? 12 : 20 }), { verticalArrangement: Arrangement.spacedBy(h < 300 ? 4 : 8) }, title, ...kids);
    const head = text => say(text, 13, SemiBold, K.ink, M.weight(1));
    const rows = h - 20 - 24 - 4 * (Math.max(strip, 16) + (h < 300 ? 4 : 8)) - (more ? 158 : 0);
    return page(rowsIn(rows, 38, 34),
      block(Row(M.fillMaxWidth(), mid, head("Licht, komende 24 uur"), again), cities.map(lane)),
      more ? block(Row(M.fillMaxWidth(), head("Omrekenen")), cells(cities.map(c => c.name), Normal, K.soft), TABLE.map(n => cells(cities.map(c => dayText(n + ahead(ctx.now, c, picked[0]))), SemiBold, K.ink))) : null);
  },
};
