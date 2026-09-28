/**
 * utils/sendSMS.js
 * Mobile SMS OTP sender utility.
 * Supports Fast2SMS (India Quick OTP), Twilio, or console simulator fallback.
 */

const sendSMS = async ({ phone, message, otp }) => {
  // Strip non-digits and get last 10 digits for Indian mobile numbers
  const digitsOnly = (phone || '').replace(/\D/g, '');
  const cleanPhone = digitsOnly.length >= 10 ? digitsOnly.slice(-10) : digitsOnly;

  if (cleanPhone.length !== 10) {
    throw new Error('Please enter a valid 10-digit mobile number.');
  }

  // 1. Check Fast2SMS
  const fast2smsKey = process.env.FAST2SMS_API_KEY;
  if (fast2smsKey && fast2smsKey !== 'your_fast2sms_api_key_here') {
    try {
      // Extract OTP from message or use otp parameter
      const otpCode = otp || (message.match(/\b\d{6}\b/) ? message.match(/\b\d{6}\b/)[0] : '123456');

      const response = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          'authorization': fast2smsKey.trim(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'otp',
          variables_values: otpCode,
          numbers: cleanPhone,
        }),
      });

      const data = await response.json();
      if (data && data.return === true) {
        console.log(`📱 [SMS Sent via Fast2SMS] To: +91${cleanPhone} | Request ID: ${data.request_id}`);
        return data;
      } else {
        const errMsg = Array.isArray(data.message) ? data.message.join(', ') : (data.message || 'Fast2SMS dispatch failed');
        console.warn(`⚠️ Fast2SMS provider notice (${errMsg}). Falling back to Dev OTP Simulator.`);
      }
    } catch (err) {
      console.warn('⚠️ Fast2SMS error:', err.message, 'Falling back to Dev OTP Simulator.');
    }
  }

  // 2. Check Twilio
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromPhone = process.env.TWILIO_PHONE_NUMBER;

  if (accountSid && authToken && fromPhone) {
    try {
      const twilio = require('twilio')(accountSid, authToken);
      const toPhone = phone.startsWith('+') ? phone : `+91${cleanPhone}`;
      const result = await twilio.messages.create({
        body: message,
        from: fromPhone,
        to: toPhone,
      });
      console.log(`📱 [SMS SENT via Twilio] SID: ${result.sid} To: ${toPhone}`);
      return result;
    } catch (err) {
      console.error('❌ Twilio SMS send failed:', err.message);
      throw err;
    }
  }

  // 3. Fallback / Dev Simulator if no SMS API credentials set
  console.log(`\n📱 [DEV MOBILE SMS SIMULATOR - No SMS API Key Configured]`);
  console.log(`📱 To Mobile: +91 ${cleanPhone}`);
  console.log(`📱 Message: ${message}`);
  console.log(`💡 To send real SMS to mobile, add FAST2SMS_API_KEY in Backend/.env\n`);
  return { simulated: true, phone: cleanPhone };
};

module.exports = sendSMS;

