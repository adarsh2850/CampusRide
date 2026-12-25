async function sendMail({ to, subject, text }) {
  if (!process.env.SMTP_HOST) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[mail skipped] to=${to} ${subject}\n${text}`);
    }
    return;
  }
  const nodemailer = require('nodemailer');
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: false,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await transport.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
  });
}

function sendEmailOtp(email, otp) {
  return sendMail({
    to: email,
    subject: 'CampusRide email verification',
    text: `Your CampusRide code is ${otp}. It expires in 10 minutes.`,
  });
}

module.exports = { sendMail, sendEmailOtp };
