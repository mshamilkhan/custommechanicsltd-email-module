import crypto from "crypto";

/* ------------------------------------------------------------------ */
/*  Config (read lazily so dotenv has loaded before we read env vars)  */
/* ------------------------------------------------------------------ */
const num = (v, d) => (v !== undefined && v !== "" && !isNaN(Number(v)) ? Number(v) : d);

export const cfg = () => ({
  businessName: process.env.BUSINESS_NAME || "Custom Mechanics",
  businessTagline: process.env.BUSINESS_TAGLINE || "Auto Repair & Servicing",
  businessPhone: process.env.BUSINESS_PHONE || "",
  businessEmail: process.env.BUSINESS_EMAIL || "contact@custommechanicsltd.com",
  businessAddress: process.env.BUSINESS_ADDRESS || "",
  websiteUrl: process.env.WEBSITE_URL || "",
  timeZone: process.env.BUSINESS_TZ || "Atlantic/Bermuda",
  openHour: num(process.env.OPEN_HOUR, 8),
  closeHour: num(process.env.CLOSE_HOUR, 17),
  slotMinutes: num(process.env.SLOT_MINUTES, 60),
  appointmentMinutes: num(process.env.APPOINTMENT_MINUTES, 60),
  workDays: (process.env.WORK_DAYS || "1,2,3,4,5,6").split(",").map(Number), // 0=Sun … 6=Sat
  defaultCountryCode: process.env.DEFAULT_COUNTRY_CODE || "1",
});

/* ------------------------------------------------------------------ */
/*  Small helpers                                                      */
/* ------------------------------------------------------------------ */
export const esc = (v = "") =>
  String(v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const nl2br = (v = "") => esc(v).replace(/\r?\n/g, "<br>");

export const isEmail = (v) => /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(String(v).trim());

export const firstName = (name = "") => String(name).trim().split(/\s+/)[0] || "there";

export const newBookingId = () => "CM-" + crypto.randomBytes(3).toString("hex").toUpperCase();

const pad = (n) => String(n).padStart(2, "0");

export function baseUrl(req) {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const proto = req.headers["x-forwarded-proto"] || req.protocol || "https";
  const host = req.headers["x-forwarded-host"] || req.get("host");
  return `${String(proto).split(",")[0]}://${host}`;
}

export function phoneLinks(raw = "") {
  const hadPlus = String(raw).trim().startsWith("+");
  const digits = String(raw).replace(/\D/g, "");
  if (!digits) return { tel: "", whatsapp: "" };
  const intl = !hadPlus && digits.length === 10 ? cfg().defaultCountryCode + digits : digits;
  return { tel: `tel:+${intl}`, whatsapp: `https://wa.me/${intl}` };
}

/* ------------------------------------------------------------------ */
/*  Signed tokens: booking data travels inside the action links, so    */
/*  no database is needed. Signature stops anyone editing the data.    */
/* ------------------------------------------------------------------ */
function secret() {
  const s = process.env.BOOKING_SECRET || process.env.EMAIL_PASS;
  if (!s) throw new Error("BOOKING_SECRET env variable is not set");
  return s;
}

export function signToken(data, ttlDays = 30) {
  const body = { ...data, exp: Date.now() + ttlDays * 86400000 };
  const payload = Buffer.from(JSON.stringify(body)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyToken(token, typ) {
  if (typeof token !== "string") return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.exp || data.exp < Date.now()) return null;
    if (typ && data.typ !== typ) return null;
    return data;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/*  Date/time — values are "YYYY-MM-DDTHH:MM" in the shop's local time */
/*  We do math in UTC on purpose so server time zone never matters.    */
/* ------------------------------------------------------------------ */
export function normalizeDateTime(v) {
  const m = String(v || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}` : null;
}

const toUtc = (dt) => {
  const [d, t = "00:00"] = dt.split("T");
  const [y, mo, da] = d.split("-").map(Number);
  const [h, mi] = t.split(":").map(Number);
  return new Date(Date.UTC(y, mo - 1, da, h, mi));
};

const fmt = (dt, opts) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...opts }).format(toUtc(dt));

export const formatDate = (dt) => fmt(dt, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
export const formatTime = (dt) => fmt(dt, { hour: "numeric", minute: "2-digit" });
export const formatShort = (dt) => `${fmt(dt, { weekday: "short", month: "short", day: "numeric" })} · ${formatTime(dt)}`;
export const formatDayHeading = (dt) => fmt(dt, { weekday: "long", month: "short", day: "numeric" });
export const monthAbbr = (dt) => fmt(dt, { month: "short" }).toUpperCase();
export const dayNum = (dt) => fmt(dt, { day: "numeric" });

export const addMinutes = (dt, mins) => new Date(toUtc(dt).getTime() + mins * 60000).toISOString().slice(0, 16);

export function nowLocal(tz = cfg().timeZone) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date()).map((x) => [x.type, x.value])
  );
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** Next open slots based on business hours (not a live calendar). */
export function upcomingSlots({ days = 6, exclude } = {}) {
  const c = cfg();
  const earliest = addMinutes(nowLocal(c.timeZone), 60); // at least 1h notice
  let day = toUtc(nowLocal(c.timeZone).slice(0, 10) + "T00:00");
  const out = [];
  for (let guard = 0; out.length < days && guard < 30; guard++) {
    const dateStr = day.toISOString().slice(0, 10);
    if (c.workDays.includes(day.getUTCDay())) {
      const slots = [];
      for (let m = c.openHour * 60; m + c.appointmentMinutes <= c.closeHour * 60; m += c.slotMinutes) {
        const dt = `${dateStr}T${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
        if (dt >= earliest && dt !== exclude) slots.push(dt);
      }
      if (slots.length) out.push({ date: dateStr, slots });
    }
    day = new Date(day.getTime() + 86400000);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/*  Calendar links + .ics attachment                                   */
/* ------------------------------------------------------------------ */
const compact = (dt) => dt.replace(/[-:]/g, "") + "00";

export function googleCalendarUrl({ title, dt, details = "", location = "" }) {
  const end = addMinutes(dt, cfg().appointmentMinutes);
  const p = new URLSearchParams({
    action: "TEMPLATE", text: title, dates: `${compact(dt)}/${compact(end)}`,
    details, location, ctz: cfg().timeZone,
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}

const icsText = (s = "") => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

export function buildIcs({ uid, title, dt, description = "", location = "" }) {
  const end = addMinutes(dt, cfg().appointmentMinutes);
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Custom Mechanics//Booking//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}@custommechanics`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${compact(dt)}`,
    `DTEND:${compact(end)}`,
    `SUMMARY:${icsText(title)}`,
    `DESCRIPTION:${icsText(description)}`,
    location ? `LOCATION:${icsText(location)}` : null,
    "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", "DESCRIPTION:Appointment reminder", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].filter(Boolean).join("\r\n");
}
