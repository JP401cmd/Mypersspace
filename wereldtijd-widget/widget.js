// The time now in 3 cities, which the person picks in the settings. The first one is the base for the differences in hours.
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
  ["Chicago", "America/Chicago", 41.88, -87.63],
  ["Darwin", "Australia/Darwin", -12.46, 130.84],
  ["Delhi", "Asia/Kolkata", 28.61, 77.21],
  ["Denver", "America/Denver", 39.74, -104.99],
  ["Dubai", "Asia/Dubai", 25.2, 55.27],
  ["Dublin", "Europe/Dublin", 53.35, -6.26],
  ["Helsinki", "Europe/Helsinki", 60.17, 24.94],
  ["Hobart", "Australia/Hobart", -42.88, 147.33],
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
  ["Sydney", "Australia/Sydney", -33.87, 151.21],
  ["Tokio", "Asia/Tokyo", 35.68, 139.69],
  ["Toronto", "America/Toronto", 43.65, -79.38],
  ["Willemstad", "America/Curacao", 12.11, -68.93],
].map(([name, zone, lat, lon]) => ({ name, zone, lat, lon }));
const NAMES = CITIES.map(c => c.name);
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([k, s]) => [k, s.default]));
const chosen = ctx => { const { city1, city2, city3 } = settingsOf(ctx); return [city1, city2, city3].map(n => CITIES.find(c => c.name === n) ?? CITIES[0]); };
const TABLE = [7, 9, 11, 13]; // hours in the first city
const M = Modifier, P = ColorProvider, HOUR = 3600000, DAY = 86400000;
const { Normal, SemiBold, Bold } = FontWeight;
const K = { ground: P("#FFFFFF", "#1F1F1F"), ink: P("#191919", "#EFEFEF"), soft: P("#595959", "#B7B7B7"), day: P("#9FD8FF", "#9FD8FF"), night: P("#2B3A6B", "#46578F"), sun: P("#FFF3C4", "#FFF3C4"), rays: P("#B35C00", "#B35C00"), moon: P("#FFE08A", "#FFE08A") };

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
// The sky over a city: a sun on blue, or a moon on night blue.
const sky = (s, up) => Canvas(M.size(s).semantics({ contentDescription: up ? "Dag" : "Nacht" }), { viewport: [72, 72] }, d => {
  d.drawCircle({ color: up ? K.day : K.night, radius: 36, center: Offset(36, 36) });
  d.translate(12, 12, () => {
    d.drawPath({ path: Path(up ? SUN : MOON), color: up ? K.rays : K.moon });
    if (up) d.drawCircle({ color: K.sun, radius: 10, center: Offset(24, 24) });
  });
});

widget = {
  settings: {
    city1: { title: "Stad 1 (basis)", type: "list", choices: NAMES, default: "Arnhem" },
    city2: { title: "Stad 2", type: "list", choices: NAMES, default: "Sydney" },
    city3: { title: "Stad 3", type: "list", choices: NAMES, default: "Perth" },
  },
  refreshMinutes: 360,
  // A picture ahead for each moment when a day, a difference, the sun or the hour (the lanes in large) changes. The clocks tick by themselves.
  timeline(ctx) {
    const picked = chosen(ctx), step = HOUR / 4, first = Math.ceil((ctx.now + 1) / step) * step;
    const key = t => picked.map(c => weekday(t, c.zone) + offsetOf(t, c.zone) + sunUp(t, c)).join() + Math.floor(t / HOUR);
    const out = [];
    for (let i = 0, last = key(ctx.now); i < 96; i++) {
      const t = first + i * step, k = key(t);
      if (k !== last) out.push({ at: t, state: {} });
      last = k;
    }
    return out;
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, E = W < 150 || H < 130 ? 16 : 20, w = W - 2 * E, h = H - 2 * E, h12 = ctx.units.hours === 12;
    const fit = (room, most) => [34, 28, 20, 17, 15].find(s => s <= most && s * 2.75 + (h12 ? 26 : 0) <= room) ?? 13;
    const picked = chosen(ctx), cities = picked.map((c, i) => ({ ...c, up: sunUp(ctx.now, c), day: weekday(ctx.now, c.zone), diff: i ? sayAhead(ahead(ctx.now, c, picked[0])) : "" }));
    const meta = c => c.day + (c.diff ? " · " + c.diff : "");
    const page = (...kids) => Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding(E), ...kids));
    const mid = { verticalAlignment: Alignment.CenterVertically };

    // One line for a city: sky, name over day and difference, time at the end.
    const line = (c, high, most) => {
      const gap = w < 260 ? 8 : 12, room = w - 2 * gap - Math.max(86, ...cities.map(c => wideOf(c.name, 15))), size = fit(room - 28, most), s = Math.max(28, Math.floor(Math.min(64, high * 0.78, room - size * 2.75 - (h12 ? 26 : 0))));
      return Row(M.fillMaxWidth(), { ...mid, horizontalArrangement: Arrangement.spacedBy(gap) }, sky(s, c.up),
        Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, say(c.name, 15, SemiBold, K.ink), say(meta(c), 13, Normal, K.soft)), clock(c, size, h12));
    };
    const spread = kids => Column(M.fillMaxWidth().weight(1), { verticalArrangement: Arrangement.SpaceBetween }, kids);

    if (f === "wide") {
      const col = (w - 16) / 3, flat = H < 160;
      if (!flat && col < 84) return page(spread(cities.map(c => line(c, h / 3, 28))));
      const s = Math.min(72, col, Math.floor(h - 92)), size = fit(col, flat ? 20 : 34);
      return page(Row(M.fillMaxSize(), { ...mid, horizontalArrangement: Arrangement.spacedBy(8) }, cities.map(c =>
        Column(M.weight(1).fillMaxHeight(), { verticalArrangement: flat ? Arrangement.Center : Arrangement.SpaceBetween },
          Column({ verticalArrangement: Arrangement.spacedBy(4) }, say(c.name, flat ? 13 : 15, SemiBold, K.ink), clock(c, size, h12), say(flat ? c.day : meta(c), 13, Normal, K.soft)),
          flat ? null : sky(s, c.up)))));
    }

    if (f === "small") {
      // The first city large, the two others as rows. AM or PM stands in the same text.
      const one = (c, size) => TextClock({ format24Hour: "HH:mm", format12Hour: "h:mm a", timeZone: c.zone, fontSize: size, fontWeight: Bold, color: K.ink });
      const s = w < 130 || h < 140 ? 0 : 44, of = (room, sizes) => sizes.find(x => x * (h12 ? 4.6 : 2.75) <= room) ?? 13;
      const row = (c, sizes, disc) => Row(M.fillMaxWidth(), { ...mid, horizontalArrangement: Arrangement.spacedBy(10) }, disc ? sky(s, c.up) : null,
        Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, say(wideOf(c.name + " · " + c.day, 12.5) > w - (disc ? s + 10 : 0) ? c.name : c.name + " · " + c.day, 13, Normal, K.soft), one(c, of(w - (disc ? s + 10 : 0), sizes))));
      return page(spread(cities.map((c, i) => row(c, i ? (h < 140 ? [15] : [20, 15]) : [28, 20], s && (i || !h12)))));
    }

    if (f === "tall") {
      // Sky beside the name; over it where the cell is high; a small one at the end where it is narrow.
      const each = h / 3, over = each >= 150, beside = !over && w >= 130, s = over ? Math.min(w, 96, Math.floor(each - 92)) : beside ? Math.min(56, Math.floor(each - 50), w - 10 - 84) : 20;
      const nameRoom = beside ? w - s - 10 : over ? (w >= 180 ? w - 72 : w) : w - s, long = cities.some(c => wideOf(c.name, 15) > nameRoom); // a long name: all names smaller
      const words = c => [say(c.name, long ? 13 : 15, SemiBold, K.ink, beside || over ? M : M.weight(1)), say(meta(c), 13, Normal, K.soft)];
      if (over && w >= 180) return page(spread(cities.map(c => Row(M.fillMaxWidth(), mid, Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, words(c), clock(c, fit(w - 84, 34), h12)), sky(72, c.up)))));
      return page(spread(cities.map(c => Column(M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(4) },
        over ? [sky(s, c.up), ...words(c)]
          : beside ? Row(M.fillMaxWidth(), { ...mid, horizontalArrangement: Arrangement.spacedBy(10) }, sky(s, c.up), Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, words(c)))
          : [Row(M.fillMaxWidth(), mid, words(c)[0], sky(s, c.up)), words(c)[1]],
        clock(c, fit(w, each < 88 ? 28 : 34), h12)))));
    }

    // large: the 3 cities, the light of the next 24 hours, and from 480 high a table to convert.
    const more = H >= 480, strip = Math.min(20, Math.max(12, Math.floor(h / 24))), hour0 = Math.floor(ctx.now / HOUR) * HOUR, name = Math.max(56, ...cities.map(c => wideOf(c.name, 13) + 6));
    const lane = c => Row(M.fillMaxWidth(), mid, say(c.name, 13, Normal, K.soft, M.width(name)),
      Row(M.weight(1).height(strip).clip(RoundedCornerShape(6)).semantics({ contentDescription: "Licht en donker in " + c.name }), Array.from({ length: 24 }, (_, i) => sunUp(hour0 + (i + 0.5) * HOUR, c)).reduce((runs, up) => { const last = runs[runs.length - 1]; if (last?.up === up) last.n++; else runs.push({ up, n: 1 }); return runs; }, [])
        .map(run => Box(M.weight(run.n).fillMaxHeight().background(run.up ? K.day : K.night)))));
    const hourText = n => { const x = (n % 24 + 24) % 24, hh = Math.floor(x), mm = String(Math.round((x - hh) * 60)).padStart(2, "0"); return h12 ? (hh % 12 || 12) + ":" + mm + (hh < 12 ? " AM" : " PM") : String(hh).padStart(2, "0") + ":" + mm; };
    const dayText = n => { const d = Math.floor(n / 24), t = hourText(n); return (h12 ? t.replace(":00", "") : t) + (d ? (d > 0 ? " +" : " −") + Math.abs(d) : ""); }; // +1: a day later than in the first city
    const cells = (texts, weight, color) => Row(M.fillMaxWidth(), texts.map((t, i) => say(t, 13, weight, color, M.weight(Math.max(62, wideOf(cities[i].name, 13))).padding({ end: 4 }), { fontFeatureSettings: "tnum", autoSize: TextAutoSize.StepBased({ minFontSize: 10, maxFontSize: 13 }) })));
    const block = (title, ...kids) => Column(M.fillMaxWidth().padding({ top: h < 300 ? 12 : 20 }), { verticalArrangement: Arrangement.spacedBy(h < 300 ? 4 : 8) }, say(title, 13, SemiBold, K.ink), ...kids);
    const rows = h - 20 - 24 - 3 * (Math.max(strip, 16) + 8) - (more ? 158 : 0);
    return page(spread(cities.map(c => line(c, rows / 3, 34))),
      block("Licht, komende 24 uur", cities.map(lane)),
      more ? block("Omrekenen", cells(cities.map(c => c.name), Normal, K.soft), TABLE.map(n => cells(cities.map(c => dayText(n + ahead(ctx.now, c, picked[0]))), SemiBold, K.ink))) : null);
  },
};
