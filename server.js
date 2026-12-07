import express from "express";
import cors from "cors";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
import {
  cfg, esc, isEmail, newBookingId, baseUrl, signToken, verifyToken, normalizeDateTime,
  formatShort, nowLocal, upcomingSlots, googleCalendarUrl, buildIcs,
} from "./bookingUtils.js";
import {
  adminBookingEmail, customerReceivedEmail, customerConfirmedEmail, customerRescheduleEmail,
  customerDeclinedEmail, adminAcceptedEmail,
  confirmPage, reschedulePage, declinePage, copyPage, acceptPage, resultPage,
} from "./bookingTemplates.js";

dotenv.config();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false })); // for the action-page forms

/* ------------------------------------------------------------------ */
/*  Mail helpers                                                       */
/* ------------------------------------------------------------------ */
let transporter;
function getTransporter() {
  if (!transporter) {
    transporter =
      process.env.EMAIL_DRY_RUN === "true"
        ? nodemailer.createTransport({ jsonTransport: true }) // local testing: nothing is sent
        : nodemailer.createTransport({
            service: "gmail",
            auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
          });
  }
  return transporter;
}

const adminRecipients = () =>
  [process.env.TO_EMAIL, "mskeditors@gmail.com", "custommechanics144@gmail.com"].filter(Boolean);

// Emails to the CUSTOMER come from the business name, and replies go to the business inbox
const businessFrom = () => `"${cfg().businessName}" <${process.env.EMAIL_USER || "companymail348@gmail.com"}>`;

async function sendMail(opts) {
  const info = await getTransporter().sendMail(opts);
  if (process.env.EMAIL_DRY_RUN === "true") console.log(`📭 [dry run] ${opts.subject} → ${[].concat(opts.to).join(", ")}`);
  return info;
}

async function sendConfirmation(b, note = "") {
  const c = cfg();
  const details = `Reference: ${b.id}\nService: ${b.service}${c.businessPhone ? `\nPhone: ${c.businessPhone}` : ""}`;
  const title = `${b.service} · ${c.businessName}`;
  await sendMail({
    from: businessFrom(),
    to: { name: b.name, address: b.email },
    replyTo: c.businessEmail,
    subject: `✅ Booking confirmed: ${formatShort(b.dateTime)} (${b.id})`,
    html: customerConfirmedEmail(b, {
      note,
      calendarUrl: googleCalendarUrl({ title, dt: b.dateTime, details, location: c.businessAddress }),
    }),
    attachments: [{
      filename: "appointment.ics",
      content: buildIcs({ uid: b.id, title, dt: b.dateTime, description: details, location: c.businessAddress }),
      contentType: "text/calendar; charset=utf-8; method=PUBLISH",
    }],
  });
}

const sendPage = (res, html, status = 200) => res.status(status).type("html").send(html);
const invalidLink = (res) =>
  sendPage(res, resultPage({
    title: "This link has expired",
    message: "This link is no longer valid. It may be more than 30 days old, or it was copied incorrectly. Please contact us directly.",
    tone: "red",
  }), 400);
const failed = (res, err) => {
  console.error("❌ Action failed:", err);
  return sendPage(res, resultPage({ title: "Something went wrong", message: "The email could not be sent. Please try again in a moment.", tone: "red" }), 500);
};

/* ------------------------------------------------------------------ */
/*  1) Form submission                                                 */
/* ------------------------------------------------------------------ */
app.post("/api/book-now", async (req, res) => {
  try {
    const { name, contact, email, service, description, dateTime } = req.body;

    // Validate fields
    if (!name || !contact || !email || !service || !description || !dateTime) {
      return res.status(400).json({ success: false, error: "All fields including dateTime are required" });
    }
    if (!isEmail(email)) {
      return res.status(400).json({ success: false, error: "Please enter a valid email address" });
    }
    const dt = normalizeDateTime(dateTime);
    if (!dt) {
      return res.status(400).json({ success: false, error: "Invalid dateTime format" });
    }

    const booking = {
      id: newBookingId(),
      name: String(name).trim().slice(0, 120),
      contact: String(contact).trim().slice(0, 40),
      email: String(email).trim().slice(0, 200),
      service: String(service).trim().slice(0, 200),
      description: String(description).trim().slice(0, 1500),
      dateTime: dt,
      receivedAt: formatShort(nowLocal()),
    };

    // Signed action links (no database needed)
    const base = `${baseUrl(req)}/api/booking`;
    const t = encodeURIComponent(signToken({ typ: "admin", b: booking }));
    const links = {
      confirm: `${base}/confirm?t=${t}`,
      reschedule: `${base}/reschedule?t=${t}`,
      decline: `${base}/decline?t=${t}`,
      copy: `${base}/copy?t=${t}`,
      calendar: googleCalendarUrl({
        title: `${booking.service} · ${booking.name}`,
        dt: dt,
        details: `Customer: ${booking.name}\nPhone: ${booking.contact}\nEmail: ${booking.email}\nRef: ${booking.id}\n\n${booking.description}`,
      }),
    };

    // Email to the shop
    await sendMail({
      from: `"Custom Mechanics Form" <companymail348@gmail.com>`,
      to: adminRecipients(),
      replyTo: { name: booking.name, address: booking.email },
      subject: `🔧 New booking: ${booking.name} · ${formatShort(dt)}`,
      html: adminBookingEmail(booking, links),
    });

    // "We received your request" email to the customer (set CUSTOMER_ACK=false to turn off)
    if (process.env.CUSTOMER_ACK !== "false") {
      sendMail({
        from: businessFrom(),
        to: { name: booking.name, address: booking.email },
        replyTo: cfg().businessEmail,
        subject: `We've received your booking request (${booking.id})`,
        html: customerReceivedEmail(booking),
      }).catch((e) => console.error("⚠️ Customer acknowledgement failed:", e.message));
    }

    console.log(`✅ Email sent successfully | ${booking.id} | ${booking.name} | ${dt}`);

    return res.status(200).json({ success: true, message: "Booking email sent successfully!", bookingId: booking.id });
  } catch (error) {
    console.error("❌ Email sending failed:", error);
    return res.status(500).json({ success: false, error: "Failed to send email" });
  }
});

/* ------------------------------------------------------------------ */
/*  2) Confirm booking                                                 */
/*  GET shows a page; the email is only sent on POST, so email link    */
/*  scanners (Gmail/Outlook preview bots) can't trigger it by accident. */
/* ------------------------------------------------------------------ */
app.get("/api/booking/confirm", (req, res) => {
  const data = verifyToken(req.query.t, "admin");
  if (!data) return invalidLink(res);
  sendPage(res, confirmPage(data.b, req.query.t));
});

app.post("/api/booking/confirm", async (req, res) => {
  const data = verifyToken(req.body.t, "admin");
  if (!data) return invalidLink(res);
  try {
    await sendConfirmation(data.b, String(req.body.note || "").trim().slice(0, 1000));
    sendPage(res, resultPage({
      title: "Confirmation sent!",
      message: `${esc(data.b.name)} has received a confirmation email at <strong>${esc(data.b.email)}</strong>.`,
    }));
  } catch (e) { failed(res, e); }
});

/* ------------------------------------------------------------------ */
/*  3) Offer another time (next available slots)                       */
/* ------------------------------------------------------------------ */
app.get("/api/booking/reschedule", (req, res) => {
  const data = verifyToken(req.query.t, "admin");
  if (!data) return invalidLink(res);
  sendPage(res, reschedulePage(data.b, req.query.t, upcomingSlots({ exclude: data.b.dateTime })));
});

app.post("/api/booking/reschedule", async (req, res) => {
  const data = verifyToken(req.body.t, "admin");
  if (!data) return invalidLink(res);
  const newDt = normalizeDateTime(req.body.custom) || normalizeDateTime(req.body.slot);
  if (!newDt) return sendPage(res, resultPage({ title: "Pick a time", message: "Please go back and choose a slot or a custom time.", tone: "red" }), 400);
  try {
    const b = data.b;
    const acceptToken = encodeURIComponent(signToken({ typ: "accept", b, dt: newDt }));
    await sendMail({
      from: businessFrom(),
      to: { name: b.name, address: b.email },
      replyTo: cfg().businessEmail,
      subject: `Your booking: we've suggested ${formatShort(newDt)} (${b.id})`,
      html: customerRescheduleEmail(b, {
        newDateTime: newDt,
        note: String(req.body.note || "").trim().slice(0, 1000),
        acceptUrl: `${baseUrl(req)}/api/booking/accept?t=${acceptToken}`,
      }),
    });
    sendPage(res, resultPage({
      title: "New time sent",
      message: `${esc(b.name)} has been offered <strong>${formatShort(newDt)}</strong>. You'll get an email when they accept.`,
      tone: "orange",
    }));
  } catch (e) { failed(res, e); }
});

/* ------------------------------------------------------------------ */
/*  4) Decline                                                         */
/* ------------------------------------------------------------------ */
app.get("/api/booking/decline", (req, res) => {
  const data = verifyToken(req.query.t, "admin");
  if (!data) return invalidLink(res);
  sendPage(res, declinePage(data.b, req.query.t));
});

app.post("/api/booking/decline", async (req, res) => {
  const data = verifyToken(req.body.t, "admin");
  if (!data) return invalidLink(res);
  try {
    const b = data.b;
    await sendMail({
      from: businessFrom(),
      to: { name: b.name, address: b.email },
      replyTo: cfg().businessEmail,
      subject: `An update on your booking request (${b.id})`,
      html: customerDeclinedEmail(b, { reason: String(req.body.reason || "").trim().slice(0, 1000) }),
    });
    sendPage(res, resultPage({ title: "Customer notified", message: `A polite email has been sent to ${esc(b.name)}.`, tone: "grey" }));
  } catch (e) { failed(res, e); }
});

/* ------------------------------------------------------------------ */
/*  5) Copy email / contact page                                       */
/* ------------------------------------------------------------------ */
app.get("/api/booking/copy", (req, res) => {
  const data = verifyToken(req.query.t, "admin");
  if (!data) return invalidLink(res);
  sendPage(res, copyPage(data.b));
});

/* ------------------------------------------------------------------ */
/*  6) Customer accepts the suggested time                             */
/* ------------------------------------------------------------------ */
app.get("/api/booking/accept", (req, res) => {
  const data = verifyToken(req.query.t, "accept");
  if (!data) return invalidLink(res);
  sendPage(res, acceptPage(data.b, data.dt, req.query.t));
});

app.post("/api/booking/accept", async (req, res) => {
  const data = verifyToken(req.body.t, "accept");
  if (!data) return invalidLink(res);
  try {
    const b = { ...data.b, dateTime: data.dt };
    await sendConfirmation(b);
    await sendMail({
      from: `"Custom Mechanics Form" <companymail348@gmail.com>`,
      to: adminRecipients(),
      replyTo: { name: b.name, address: b.email },
      subject: `✅ ${b.name} accepted ${formatShort(b.dateTime)} (${b.id})`,
      html: adminAcceptedEmail(b, b.dateTime),
    });
    sendPage(res, resultPage({
      title: "You're booked in!",
      message: `Thank you! Your appointment on <strong>${formatShort(b.dateTime)}</strong> is confirmed. A confirmation email is on its way.`,
    }));
  } catch (e) { failed(res, e); }
});

// Export for Vercel serverless deployment
export default app;
