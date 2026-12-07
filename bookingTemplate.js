import {
  cfg, esc, nl2br, firstName, phoneLinks,
  formatDate, formatTime, formatShort, formatDayHeading, monthAbbr, dayNum,
} from "./bookingUtils.js";

/* =================================================================== */
/*  Design tokens                                                       */
/* =================================================================== */
const C = {
  ink: "#0f172a", text: "#334155", muted: "#64748b", line: "#e2e8f0", bg: "#eef1f5",
  soft: "#f8fafc", accent: "#f97316", accentDark: "#c2410c", accentSoft: "#fff7ed",
  green: "#16a34a", greenSoft: "#f0fdf4", red: "#dc2626",
};
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

/* =================================================================== */
/*  Email building blocks (table-based + inline styles for Gmail/Outlook) */
/* =================================================================== */
function emailShell({ preheader = "", content, footer = "" }) {
  const c = cfg();
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(c.businessName)}</title></head>
<body style="margin:0;padding:0;background:${C.bg};-webkit-font-smoothing:antialiased;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.bg};">
<tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;font-family:${FONT};">
  <tr><td style="background:${C.ink};border-radius:16px 16px 0 0;padding:20px 28px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
      <td style="font-family:${FONT};font-size:18px;font-weight:800;color:#ffffff;letter-spacing:.2px;">
        <span style="display:inline-block;background:${C.accent};border-radius:8px;padding:5px 8px;margin-right:10px;font-size:15px;line-height:1;">&#128295;</span>${esc(c.businessName)}
      </td>
      <td align="right" style="font-family:${FONT};font-size:12px;color:#94a3b8;">${esc(c.businessTagline)}</td>
    </tr></table>
  </td></tr>
  <tr><td style="height:4px;line-height:4px;font-size:0;background:${C.accent};">&nbsp;</td></tr>
  <tr><td style="background:#ffffff;padding:34px 28px 30px;border-radius:0 0 16px 16px;font-family:${FONT};color:${C.text};font-size:15px;line-height:1.6;">
    ${content}
  </td></tr>
  <tr><td style="padding:22px 28px;text-align:center;font-family:${FONT};font-size:12px;line-height:1.7;color:${C.muted};">
    ${footer || defaultFooter()}
  </td></tr>
</table>
</td></tr></table>
</body></html>`;
}

function defaultFooter() {
  const c = cfg();
  const bits = [
    `<strong style="color:${C.ink};">${esc(c.businessName)}</strong>`,
    c.businessAddress && esc(c.businessAddress),
    c.businessPhone && `<a href="${phoneLinks(c.businessPhone).tel}" style="color:${C.muted};">${esc(c.businessPhone)}</a>`,
    c.businessEmail && `<a href="mailto:${esc(c.businessEmail)}" style="color:${C.muted};">${esc(c.businessEmail)}</a>`,
  ].filter(Boolean);
  return bits.join(" &nbsp;·&nbsp; ");
}

function btn(href, label, { bg = C.accent, color = "#ffffff", border, size = "md" } = {}) {
  const pad = size === "sm" ? "10px 14px" : "14px 22px";
  const fs = size === "sm" ? "13px" : "15px";
  return `<a href="${esc(href)}" target="_blank" style="display:inline-block;background:${bg};color:${color};text-decoration:none;font-family:${FONT};font-weight:700;font-size:${fs};line-height:1.2;padding:${pad};border-radius:10px;border:2px solid ${border || bg};margin:5px 4px;mso-padding-alt:0;">${label}</a>`;
}
const pill = (href, label) => btn(href, label, { bg: "#ffffff", color: C.ink, border: C.line, size: "sm" });

const h1 = (t) => `<h1 style="margin:0 0 6px;font-family:${FONT};font-size:26px;line-height:1.25;font-weight:800;color:${C.ink};">${t}</h1>`;
const sectionTitle = (t) => `<div style="margin:30px 0 12px;font-family:${FONT};font-size:12px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:${C.muted};">${t}</div>`;
const badge = (t, bg = C.accentSoft, color = C.accentDark) =>
  `<span style="display:inline-block;background:${bg};color:${color};font-family:${FONT};font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;padding:6px 10px;border-radius:999px;">${t}</span>`;

function dateCard(dt, label = "Appointment", tone = C.accent) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.soft};border:1px solid ${C.line};border-radius:14px;">
<tr><td style="padding:16px;" width="70" valign="middle">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:64px;border:1px solid ${C.line};border-radius:10px;background:#ffffff;border-collapse:separate;">
    <tr><td align="center" style="background:${tone};border-radius:9px 9px 0 0;color:#ffffff;font-family:${FONT};font-size:11px;font-weight:800;letter-spacing:1px;padding:4px 0;">${monthAbbr(dt)}</td></tr>
    <tr><td align="center" style="font-family:${FONT};font-size:26px;font-weight:800;color:${C.ink};padding:6px 0 8px;">${dayNum(dt)}</td></tr>
  </table>
</td>
<td style="padding:16px 16px 16px 4px;font-family:${FONT};" valign="middle">
  <div style="font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:${C.muted};">${label}</div>
  <div style="font-size:18px;font-weight:800;color:${C.ink};line-height:1.35;">${formatDate(dt)}</div>
  <div style="font-size:16px;font-weight:700;color:${tone === C.green ? C.green : C.accentDark};">${formatTime(dt)}</div>
</td></tr></table>`;
}

function detailsTable(rows) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid ${C.line};border-radius:12px;border-collapse:separate;overflow:hidden;">
${rows.map(([k, v], i) => `<tr>
  <td style="padding:12px 16px;width:120px;font-family:${FONT};font-size:13px;color:${C.muted};${i ? `border-top:1px solid ${C.line};` : ""}" valign="top">${k}</td>
  <td style="padding:12px 16px;font-family:${FONT};font-size:14px;font-weight:600;color:${C.ink};${i ? `border-top:1px solid ${C.line};` : ""}">${v}</td>
</tr>`).join("")}
</table>`;
}

const quoteBlock = (html) =>
  `<div style="background:${C.soft};border-left:4px solid ${C.accent};border-radius:0 10px 10px 0;padding:14px 18px;font-family:${FONT};font-size:15px;color:${C.text};line-height:1.6;">${html}</div>`;

const link = (href, text) => `<a href="${esc(href)}" style="color:${C.accentDark};text-decoration:none;">${text}</a>`;

/* =================================================================== */
/*  1) ADMIN — new booking request                                       */
/* =================================================================== */
export function adminBookingEmail(b, links) {
  const phone = phoneLinks(b.contact);
  const content = `
${badge("● New booking request")}
<div style="height:14px;"></div>
${h1(esc(b.name))}
<p style="margin:0 0 22px;color:${C.muted};font-size:15px;">wants to book <strong style="color:${C.ink};">${esc(b.service)}</strong></p>

${dateCard(b.dateTime, "Requested time")}

<div style="text-align:center;margin:24px 0 6px;">
  ${btn(links.confirm, "&#10003;&nbsp; Confirm booking", { bg: C.green })}
  ${btn(links.reschedule, "&#128197;&nbsp; Offer another time")}
  ${btn(links.decline, "Decline", { bg: "#ffffff", color: C.text, border: C.line })}
</div>
<p style="margin:6px 0 0;text-align:center;font-size:12px;color:${C.muted};">Each button opens a short page. The customer gets nothing until you press <em>Send</em> there.</p>

${sectionTitle("Customer details")}
${detailsTable([
  ["Name", esc(b.name)],
  ["Phone", phone.tel ? link(phone.tel, esc(b.contact)) : esc(b.contact)],
  ["Email", `${link(`mailto:${b.email}`, esc(b.email))}<br><span style="font-size:12px;font-weight:400;">${link(links.copy, "&#128203; Copy email address")}</span>`],
  ["Service", esc(b.service)],
  ["Requested", formatShort(b.dateTime)],
  ["Reference", `<span style="font-family:Menlo,Consolas,monospace;">${esc(b.id)}</span>`],
])}

${sectionTitle("Their message")}
${quoteBlock(nl2br(b.description))}

${sectionTitle("Quick actions")}
<div>
  ${phone.tel ? pill(phone.tel, "&#128222; Call") : ""}
  ${phone.whatsapp ? pill(phone.whatsapp, "&#128172; WhatsApp") : ""}
  ${pill(`mailto:${b.email}?subject=${encodeURIComponent(`Your booking with ${cfg().businessName} (${b.id})`)}`, "&#9993;&#65039; Email customer")}
  ${pill(links.copy, "&#128203; Copy email")}
  ${pill(links.calendar, "&#128197; Add to my calendar")}
</div>`;
  return emailShell({
    preheader: `${b.name} · ${b.service} · ${formatShort(b.dateTime)}`,
    content,
    footer: `Received ${esc(b.receivedAt)} via your website booking form.<br>Action links are valid for 30 days. Reference ${esc(b.id)}.`,
  });
}

/* =================================================================== */
/*  2) CUSTOMER — request received (sent right after form submit)       */
/* =================================================================== */
function stepper(active) {
  const steps = ["Request received", "Being reviewed", "Confirmed"];
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0;"><tr>
${steps.map((s, i) => {
  const done = i < active, cur = i === active;
  const bg = done ? C.green : cur ? C.accent : "#ffffff";
  const col = done || cur ? "#ffffff" : C.muted;
  return `<td align="center" width="33%" style="font-family:${FONT};" valign="top">
    <div style="display:inline-block;width:30px;height:30px;line-height:30px;border-radius:50%;background:${bg};color:${col};font-weight:800;font-size:13px;border:2px solid ${done ? C.green : cur ? C.accent : C.line};">${done ? "&#10003;" : i + 1}</div>
    <div style="font-size:12px;font-weight:${cur ? 800 : 600};color:${done || cur ? C.ink : C.muted};margin-top:6px;">${s}</div>
  </td>`;
}).join("")}
</tr></table>`;
}

export function customerReceivedEmail(b) {
  const c = cfg();
  const content = `
${h1(`Thanks, ${esc(firstName(b.name))} — we've got your request!`)}
<p style="margin:8px 0 0;">Thank you for choosing <strong>${esc(c.businessName)}</strong>. Our team is reviewing your booking now, and we'll email you as soon as your time is confirmed.</p>
${stepper(1)}
${dateCard(b.dateTime, "Your requested time")}
<div style="height:14px;"></div>
${detailsTable([
  ["Service", esc(b.service)],
  ["Reference", `<span style="font-family:Menlo,Consolas,monospace;">${esc(b.id)}</span>`],
])}
<p style="margin:22px 0 0;">Need to change something? Just reply to this email${c.businessPhone ? ` or call us on ${link(phoneLinks(c.businessPhone).tel, esc(c.businessPhone))}` : ""}. We're happy to help.</p>
<p style="margin:22px 0 0;">Warm regards,<br><strong style="color:${C.ink};">The ${esc(c.businessName)} Team</strong></p>`;
  return emailShell({ preheader: `We received your booking request for ${formatShort(b.dateTime)}.`, content });
}

/* =================================================================== */
/*  3) CUSTOMER — booking confirmed                                     */
/* =================================================================== */
export function customerConfirmedEmail(b, { note = "", calendarUrl }) {
  const c = cfg();
  const content = `
<div style="text-align:center;">
  <div style="display:inline-block;width:68px;height:68px;line-height:68px;border-radius:50%;background:${C.greenSoft};border:2px solid #bbf7d0;color:${C.green};font-size:34px;font-weight:800;">&#10003;</div>
  <div style="height:14px;"></div>
  ${badge("Booking confirmed", C.greenSoft, C.green)}
  <div style="height:12px;"></div>
  ${h1(`You're all set, ${esc(firstName(b.name))}!`)}
  <p style="margin:6px auto 0;max-width:460px;">Thank you for choosing <strong>${esc(c.businessName)}</strong>. Your appointment is confirmed and our team is looking forward to welcoming you.</p>
</div>
<div style="height:24px;"></div>
${dateCard(b.dateTime, "Your appointment", C.green)}
<div style="height:14px;"></div>
${detailsTable([
  ["Service", esc(b.service)],
  ["Reference", `<span style="font-family:Menlo,Consolas,monospace;">${esc(b.id)}</span>`],
  ...(c.businessAddress ? [["Where", esc(c.businessAddress)]] : []),
])}
${note ? `${sectionTitle("A note from our team")}${quoteBlock(nl2br(note))}` : ""}
<div style="text-align:center;margin:26px 0 4px;">
  ${btn(calendarUrl, "&#128197;&nbsp; Add to Google Calendar")}
  ${c.businessPhone ? btn(phoneLinks(c.businessPhone).tel, "&#128222;&nbsp; Call us", { bg: "#ffffff", color: C.ink, border: C.line }) : ""}
</div>
<p style="margin:4px 0 0;text-align:center;font-size:12px;color:${C.muted};">A calendar file (.ics) is attached for Apple Calendar and Outlook.</p>

${sectionTitle("Before your visit")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
${[
  ["&#9200;", "Please arrive 5–10 minutes early so we can get started on time."],
  ["&#128196;", "Bring any relevant paperwork, such as vehicle registration or past service records."],
  ["&#128257;", "Need to reschedule? Just reply to this email or give us a call. No problem at all."],
].map(([i, t]) => `<tr><td width="34" valign="top" style="font-size:18px;padding:6px 0;">${i}</td><td style="font-family:${FONT};font-size:14px;color:${C.text};padding:6px 0;">${t}</td></tr>`).join("")}
</table>

<p style="margin:26px 0 0;">See you soon!<br><strong style="color:${C.ink};">The ${esc(c.businessName)} Team</strong></p>`;
  return emailShell({ preheader: `Confirmed: ${b.service} on ${formatShort(b.dateTime)}. See you then!`, content });
}

/* =================================================================== */
/*  4) CUSTOMER — we're offering a different time                       */
/* =================================================================== */
export function customerRescheduleEmail(b, { newDateTime, note = "", acceptUrl }) {
  const c = cfg();
  const subj = encodeURIComponent(`Different time please — ${b.id}`);
  const content = `
${badge("Updated time suggested")}
<div style="height:14px;"></div>
${h1(`Hi ${esc(firstName(b.name))}, let's find a time that works`)}
<p style="margin:8px 0 0;">Thank you for booking with <strong>${esc(c.businessName)}</strong>. We're sorry, but <strong>${formatShort(b.dateTime)}</strong> isn't available. We'd love to see you at this time instead:</p>
<div style="height:20px;"></div>
${dateCard(newDateTime, "Suggested time")}
${note ? `<div style="height:16px;"></div>${quoteBlock(nl2br(note))}` : ""}
<div style="text-align:center;margin:26px 0 4px;">
  ${btn(acceptUrl, "&#10003;&nbsp; Yes, book this time", { bg: C.green })}
  ${btn(`mailto:${c.businessEmail}?subject=${subj}`, "Ask for another time", { bg: "#ffffff", color: C.ink, border: C.line })}
</div>
<p style="margin:4px 0 0;text-align:center;font-size:12px;color:${C.muted};">Reference ${esc(b.id)} · ${esc(b.service)}</p>
<p style="margin:24px 0 0;">If neither works, just reply to this email${c.businessPhone ? ` or call ${link(phoneLinks(c.businessPhone).tel, esc(c.businessPhone))}` : ""} and we'll sort something out together.</p>
<p style="margin:22px 0 0;">Kind regards,<br><strong style="color:${C.ink};">The ${esc(c.businessName)} Team</strong></p>`;
  return emailShell({ preheader: `We've suggested ${formatShort(newDateTime)} for your ${b.service}.`, content });
}

/* =================================================================== */
/*  5) CUSTOMER — unable to accept                                       */
/* =================================================================== */
export function customerDeclinedEmail(b, { reason = "" }) {
  const c = cfg();
  const content = `
${h1(`Thank you for reaching out, ${esc(firstName(b.name))}`)}
<p style="margin:8px 0 0;">We really appreciate you thinking of <strong>${esc(c.businessName)}</strong> for your <strong>${esc(b.service)}</strong>. Unfortunately, we aren't able to take this booking for ${formatShort(b.dateTime)}.</p>
${reason ? `<div style="height:16px;"></div>${quoteBlock(nl2br(reason))}` : ""}
<p style="margin:18px 0 0;">We're sorry for the inconvenience and would be glad to help another time.</p>
<div style="text-align:center;margin:24px 0 4px;">
  ${c.websiteUrl ? btn(c.websiteUrl, "Book another time") : ""}
  ${btn(`mailto:${c.businessEmail}?subject=${encodeURIComponent(`Booking ${b.id}`)}`, "Contact us", { bg: "#ffffff", color: C.ink, border: C.line })}
</div>
<p style="margin:22px 0 0;">Warm regards,<br><strong style="color:${C.ink};">The ${esc(c.businessName)} Team</strong></p>`;
  return emailShell({ preheader: `An update on your booking request ${b.id}.`, content });
}

/* =================================================================== */
/*  6) ADMIN — customer accepted the suggested time                     */
/* =================================================================== */
export function adminAcceptedEmail(b, newDateTime) {
  const content = `
${badge("Customer accepted", C.greenSoft, C.green)}
<div style="height:14px;"></div>
${h1(`${esc(b.name)} accepted the new time`)}
<p style="margin:0 0 20px;color:${C.muted};">They've been sent a confirmation email automatically.</p>
${dateCard(newDateTime, "Confirmed appointment", C.green)}
<div style="height:14px;"></div>
${detailsTable([
  ["Service", esc(b.service)],
  ["Phone", esc(b.contact)],
  ["Email", link(`mailto:${b.email}`, esc(b.email))],
  ["Reference", esc(b.id)],
])}`;
  return emailShell({ preheader: `${b.name} confirmed ${formatShort(newDateTime)}`, content });
}

/* =================================================================== */
/*  Browser pages (opened from email buttons)                           */
/* =================================================================== */
function page({ title, body, script = "" }) {
  const c = cfg();
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${esc(title)} · ${esc(c.businessName)}</title>
<style>
*{box-sizing:border-box}body{margin:0;background:${C.bg};font-family:${FONT};color:${C.text};line-height:1.55}
.top{background:${C.ink};color:#fff;padding:16px 22px;font-weight:800;font-size:17px;border-bottom:4px solid ${C.accent}}
.top span{background:${C.accent};border-radius:8px;padding:3px 7px;margin-right:8px}
.wrap{max-width:640px;margin:28px auto;padding:0 14px}
.card{background:#fff;border-radius:16px;padding:28px;box-shadow:0 1px 2px rgba(15,23,42,.06),0 8px 24px rgba(15,23,42,.06)}
h1{margin:0 0 6px;font-size:24px;color:${C.ink};line-height:1.25}.muted{color:${C.muted}}
.sum{display:flex;gap:14px;align-items:center;background:${C.soft};border:1px solid ${C.line};border-radius:14px;padding:14px;margin:18px 0}
.tile{width:60px;border:1px solid ${C.line};border-radius:10px;overflow:hidden;text-align:center;background:#fff;flex:none}
.tile b{display:block;background:${C.accent};color:#fff;font-size:11px;letter-spacing:1px;padding:3px 0}.tile i{display:block;font-style:normal;font-size:24px;font-weight:800;color:${C.ink};padding:4px 0 6px}
.lbl{font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:${C.muted}}
.big{font-size:17px;font-weight:800;color:${C.ink}}.time{color:${C.accentDark};font-weight:700}
label.f{display:block;font-weight:700;color:${C.ink};margin:18px 0 6px;font-size:14px}
textarea,input[type=datetime-local],input[type=text]{width:100%;border:1.5px solid ${C.line};border-radius:10px;padding:11px 12px;font:inherit;color:${C.ink};background:#fff}
textarea:focus,input:focus{outline:none;border-color:${C.accent};box-shadow:0 0 0 3px ${C.accentSoft}}
textarea{min-height:90px;resize:vertical}
.btn{display:inline-block;border:0;border-radius:10px;padding:14px 22px;font:inherit;font-weight:800;font-size:15px;cursor:pointer;text-decoration:none;color:#fff;background:${C.accent}}
.btn.green{background:${C.green}}.btn.ghost{background:#fff;color:${C.ink};border:2px solid ${C.line}}.btn.red{background:${C.red}}
.btn:hover{filter:brightness(.95)}.btn:disabled{opacity:.6;cursor:wait}
.actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:22px}
.day{margin-top:16px}.day h3{margin:0 0 8px;font-size:14px;color:${C.ink}}
.slots{display:flex;flex-wrap:wrap;gap:8px}.slots input{position:absolute;opacity:0;pointer-events:none}
.slots label{border:1.5px solid ${C.line};border-radius:999px;padding:8px 14px;font-weight:700;font-size:14px;cursor:pointer;background:#fff;color:${C.ink}}
.slots label:hover{border-color:${C.accent}}.slots input:checked+label{background:${C.accent};border-color:${C.accent};color:#fff}
.chips{display:flex;flex-wrap:wrap;gap:8px}.chip{border:1.5px solid ${C.line};background:#fff;border-radius:999px;padding:7px 12px;font:inherit;font-size:13px;cursor:pointer}
.chip:hover{border-color:${C.accent}}
.copybox{display:flex;gap:8px;margin:10px 0}.copybox input{flex:1;font-family:Menlo,Consolas,monospace;font-size:15px}
.ok{font-size:44px;width:76px;height:76px;line-height:76px;text-align:center;border-radius:50%;margin:0 auto 14px}
.toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:${C.ink};color:#fff;padding:10px 16px;border-radius:10px;font-weight:700;opacity:0;transition:.2s}
.toast.show{opacity:1}
.hint{font-size:12px;color:${C.muted};margin-top:6px}
</style></head><body>
<div class="top"><span>&#128295;</span>${esc(c.businessName)}</div>
<div class="wrap"><div class="card">${body}</div></div>
<div class="toast" id="toast"></div>
<script>
function toast(m){var t=document.getElementById('toast');t.textContent=m;t.classList.add('show');setTimeout(function(){t.classList.remove('show')},1800)}
document.querySelectorAll('form').forEach(function(f){f.addEventListener('submit',function(){var b=f.querySelector('button[type=submit]');if(b){b.disabled=true;b.textContent='Sending…'}})});
${script}
</script></body></html>`;
}

function summary(b, dt = b.dateTime, label = "Requested time") {
  return `<div class="sum"><div class="tile"><b>${monthAbbr(dt)}</b><i>${dayNum(dt)}</i></div>
<div><div class="lbl">${label}</div><div class="big">${formatDate(dt)}</div><div class="time">${formatTime(dt)}</div></div></div>
<div class="muted" style="font-size:14px"><strong style="color:${C.ink}">${esc(b.name)}</strong> · ${esc(b.service)} · <span style="font-family:Menlo,Consolas,monospace">${esc(b.id)}</span></div>`;
}

export function confirmPage(b, t) {
  return page({
    title: "Confirm booking",
    body: `<h1>Confirm this booking?</h1>
<p class="muted">A confirmation email goes to <strong>${esc(b.email)}</strong>. It includes the appointment details, an Add to Calendar button and a calendar file.</p>
${summary(b)}
<form method="POST" action="confirm">
  <input type="hidden" name="t" value="${esc(t)}">
  <label class="f" for="note">Personal note to the customer <span class="muted" style="font-weight:400">(optional)</span></label>
  <textarea id="note" name="note" placeholder="e.g. Please bring the vehicle's registration. We'll have the parts ready."></textarea>
  <div class="actions"><button class="btn green" type="submit">&#10003; Send confirmation</button>
  <a class="btn ghost" href="reschedule?t=${encodeURIComponent(t)}">Offer another time instead</a></div>
</form>`,
  });
}

export function reschedulePage(b, t, days) {
  let n = 0;
  const grid = days.map((d) => `<div class="day"><h3>${formatDayHeading(d.date + "T00:00")}</h3><div class="slots">
${d.slots.map((s) => { const id = "s" + n++; return `<input type="radio" name="slot" id="${id}" value="${s}"><label for="${id}">${formatTime(s)}</label>`; }).join("")}
</div></div>`).join("");
  return page({
    title: "Offer another time",
    body: `<h1>Offer a different time</h1>
<p class="muted">Pick a slot. ${esc(firstName(b.name))} gets an email with a one-click <em>"Yes, book this time"</em> button. When they accept, you're notified and they're confirmed automatically.</p>
${summary(b)}
<form method="POST" action="reschedule">
  <input type="hidden" name="t" value="${esc(t)}">
  <label class="f">Next available slots</label>
  <div class="hint">Based on your opening hours. Check your own calendar before sending.</div>
  ${grid || `<p class="muted">No slots found in the coming days. Use a custom time below.</p>`}
  <label class="f" for="custom">…or choose a custom date &amp; time</label>
  <input type="datetime-local" id="custom" name="custom">
  <label class="f" for="note">Message to the customer <span class="muted" style="font-weight:400">(optional)</span></label>
  <textarea id="note" name="note" placeholder="e.g. We're fully booked that morning, but we can fit you in here."></textarea>
  <div class="actions"><button class="btn" type="submit">&#128197; Send new time</button></div>
</form>`,
    script: `document.getElementById('custom').addEventListener('input',function(){document.querySelectorAll('input[name=slot]').forEach(function(r){r.checked=false})});
document.querySelectorAll('input[name=slot]').forEach(function(r){r.addEventListener('change',function(){document.getElementById('custom').value=''})});
document.querySelector('form').addEventListener('submit',function(e){if(!document.querySelector('input[name=slot]:checked')&&!document.getElementById('custom').value){e.preventDefault();toast('Please pick a time first');var b=this.querySelector('button[type=submit]');b.disabled=false;b.textContent='Send new time'}});`,
  });
}

export function declinePage(b, t) {
  const presets = [
    "We're fully booked on that day.",
    "Unfortunately this isn't a service we currently offer.",
    "We need a bit more information before we can book this in. Please give us a call.",
  ];
  return page({
    title: "Decline booking",
    body: `<h1>Decline this request?</h1>
<p class="muted">${esc(firstName(b.name))} gets a polite, friendly email letting them know. Tip: <a href="reschedule?t=${encodeURIComponent(t)}">offering another time</a> usually keeps the customer.</p>
${summary(b)}
<form method="POST" action="decline">
  <input type="hidden" name="t" value="${esc(t)}">
  <label class="f" for="reason">Reason to share <span class="muted" style="font-weight:400">(optional)</span></label>
  <div class="chips">${presets.map((p) => `<button type="button" class="chip" data-v="${esc(p)}">${esc(p)}</button>`).join("")}</div>
  <div style="height:8px"></div>
  <textarea id="reason" name="reason" placeholder="Write a short, friendly reason…"></textarea>
  <div class="actions"><button class="btn red" type="submit">Send decline email</button>
  <a class="btn ghost" href="reschedule?t=${encodeURIComponent(t)}">Offer another time</a></div>
</form>`,
    script: `document.querySelectorAll('.chip').forEach(function(c){c.addEventListener('click',function(){document.getElementById('reason').value=c.dataset.v})});`,
  });
}

export function copyPage(b) {
  const phone = phoneLinks(b.contact);
  return page({
    title: "Customer contact",
    body: `<h1>${esc(b.name)}</h1><p class="muted">${esc(b.service)} · ${formatShort(b.dateTime)}</p>
<label class="f">Email</label>
<div class="copybox"><input type="text" id="em" value="${esc(b.email)}" readonly><button class="btn" type="button" data-copy="em">Copy</button></div>
<label class="f">Phone</label>
<div class="copybox"><input type="text" id="ph" value="${esc(b.contact)}" readonly><button class="btn ghost" type="button" data-copy="ph">Copy</button></div>
<div class="actions">
  <a class="btn ghost" href="mailto:${esc(b.email)}">&#9993;&#65039; Email</a>
  ${phone.tel ? `<a class="btn ghost" href="${phone.tel}">&#128222; Call</a>` : ""}
  ${phone.whatsapp ? `<a class="btn ghost" href="${phone.whatsapp}" target="_blank">&#128172; WhatsApp</a>` : ""}
</div>`,
    script: `function cp(id){var el=document.getElementById(id);el.select();(navigator.clipboard?navigator.clipboard.writeText(el.value):Promise.reject()).then(function(){toast('Copied!')},function(){try{document.execCommand('copy');toast('Copied!')}catch(e){toast('Press Ctrl+C to copy')}})}
document.querySelectorAll('[data-copy]').forEach(function(b){b.addEventListener('click',function(){cp(b.dataset.copy)})});
cp('em');`,
  });
}

export function acceptPage(b, dt, t) {
  return page({
    title: "Confirm your appointment",
    body: `<h1>Hi ${esc(firstName(b.name))}, does this time work?</h1>
<p class="muted">Tap the button below and we'll confirm your appointment straight away.</p>
${summary(b, dt, "Suggested time")}
<form method="POST" action="accept"><input type="hidden" name="t" value="${esc(t)}">
<div class="actions"><button class="btn green" type="submit">&#10003; Yes, book this time</button>
<a class="btn ghost" href="mailto:${esc(cfg().businessEmail)}?subject=${encodeURIComponent("Different time please — " + b.id)}">Ask for another time</a></div></form>`,
  });
}

export function resultPage({ title, message, tone = "green", extra = "" }) {
  const map = { green: [C.greenSoft, C.green, "&#10003;"], orange: [C.accentSoft, C.accentDark, "&#128197;"], grey: [C.soft, C.muted, "&#9993;"], red: ["#fef2f2", C.red, "!"] };
  const [bg, col, icon] = map[tone] || map.green;
  return page({
    title,
    body: `<div style="text-align:center"><div class="ok" style="background:${bg};color:${col}">${icon}</div>
<h1>${title}</h1><p class="muted">${message}</p>${extra}</div>`,
  });
}
