const nodemailer = require('nodemailer');
const Email = require('../models/email.model');

// Setup a transporter (using Ethereal Email for dev, or SMTP from env)
let transporter;

// Asynchronous transporter generation if needed, but we can just configure static since it's local dev
async function getTransporter() {
  if (transporter) return transporter;

  if (process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT || 587,
      secure: process.env.EMAIL_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  } else {
    // Generate test SMTP service account from ethereal.email
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    console.log(`✉️ Nodemailer initialized with Ethereal test account: ${testAccount.user}`);
  }
  return transporter;
}

const sendEmail = async ({ to, subject, html, text, fromName = 'ConnectX Support', fromEmail = 'support@connectx.com', userId = null }) => {
  try {
    const tp = await getTransporter();

    // 1. Send via Nodemailer
    const info = await tp.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to,
      subject,
      text: text || html.replace(/<[^>]+>/g, ''),
      html
    });

    console.log(`✉️ Message sent: ${info.messageId}`);
    if (info.messageId.includes('ethereal')) {
       console.log(`Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
    }

    // 2. Save to database
    const emailRecord = await Email.create({
      subject,
      body: text || html.replace(/<[^>]+>/g, ''),
      htmlBody: html,
      from: `${fromName} <${fromEmail}>`,
      to,
      direction: 'outbound',
      status: 'sent',
      sentBy: userId,
      sentAt: new Date()
    });

    return emailRecord;
  } catch (error) {
    console.error('Email Delivery Failed:', error);
    throw error;
  }
};

module.exports = {
  sendEmail
};
