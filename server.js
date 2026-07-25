import express from "express";
import cors from "cors";
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Route to handle form submissions
app.post("/api/book-now", async (req, res) => {
  try {
    const { name, contact, email, service, description, dateTime } = req.body;

    // Validate fields
    if (!name || !contact || !email || !service || !description || !dateTime) {
      return res.status(400).json({
        success: false,
        error: "All fields including dateTime are required",
      });
    }

    // Format datetime (YYYY-MM-DD HH:MM)
    const formattedDateTime = String(dateTime).replace("T", " ");

    // Nodemailer transporter
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // Email options
    const mailOptions = {
      from: `"Custom Mechanics Form" <companymail348@gmail.com>`,
      to: [process.env.TO_EMAIL, "mskeditors@gmail.com", "custommechanics144@gmail.com"],
      replyTo: `"${name}" <${email}>`,
      subject: `New Booking Request from ${name}`,
      html: `
        <h2>New Booking Submission</h2>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Contact:</strong> ${contact}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Service:</strong> ${service}</p>
        <p><strong>Preferred Date & Time:</strong> ${formattedDateTime}</p>
        <p><strong>Description:</strong></p>
        <p>${description}</p>
      `,
    };

    // Send email
    await transporter.sendMail(mailOptions);

    console.log(`✅ Email sent successfully | ${name} | ${formattedDateTime}`);

    return res.status(200).json({
      success: true,
      message: "Booking email sent successfully!",
    });
  } catch (error) {
    console.error("❌ Email sending failed:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to send email",
    });
  }
});

// Export for Vercel serverless deployment
export default app;
