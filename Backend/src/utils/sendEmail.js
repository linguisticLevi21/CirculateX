const nodemailer = require('nodemailer');

/**
 * Utility to send emails
 * @param {Object} options - { email, subject, message, html }
 */
const sendEmail = async (options) => {
  let transporter;

  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    const isGmail = (process.env.SMTP_HOST || '').includes('gmail') || (process.env.SMTP_USER || '').endsWith('@gmail.com');
    const cleanPass = process.env.SMTP_PASS.replace(/\s+/g, '');

    transporter = isGmail
      ? nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: process.env.SMTP_USER,
            pass: cleanPass,
          },
        })
      : nodemailer.createTransport({
          host: process.env.SMTP_HOST || 'smtp.gmail.com',
          port: Number(process.env.SMTP_PORT) || 587,
          secure: process.env.SMTP_SECURE === 'true',
          auth: {
            user: process.env.SMTP_USER,
            pass: cleanPass,
          },
        });
  } else {
    // Auto-create real test account on Ethereal so actual emails deliver to preview URL
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
  }

  const mailOptions = {
    from: `${process.env.FROM_NAME || 'CirculateX'} <${process.env.FROM_EMAIL || 'noreply@circulatex.com'}>`,
    to: options.email,
    subject: options.subject,
    text: options.message,
    html: options.html || `<div style="font-family:sans-serif;padding:20px;"><h2>CirculateX Verification Code</h2><p style="font-size:24px;font-weight:bold;color:#8b5cf6;">${options.message}</p></div>`,
  };

  const info = await transporter.sendMail(mailOptions);
  console.log(`📧 Live Email Sent to ${options.email} | Message ID: ${info.messageId}`);
  if (nodemailer.getTestMessageUrl(info)) {
    console.log(`🔗 Preview Sent Email Live at: ${nodemailer.getTestMessageUrl(info)}`);
  }
};

module.exports = sendEmail;
