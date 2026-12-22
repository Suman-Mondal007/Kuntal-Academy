import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const EMAIL_TIMEOUT_MS = 10000;

function isBrevoConfigured() {
  return Boolean(env.brevo.apiKey && env.brevo.senderEmail);
}

function isSmtpConfigured() {
  return Boolean(
    env.smtp.host &&
      env.smtp.user &&
      env.smtp.pass &&
      !env.smtp.user.includes('your_email@') &&
      !env.smtp.pass.includes('your_16_char')
  );
}

function isEmailConfigured() {
  return isBrevoConfigured() || isSmtpConfigured();
}

function createTransporter() {
  if (!isSmtpConfigured()) {
    return nodemailer.createTransport({ jsonTransport: true });
  }

  return nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    connectionTimeout: EMAIL_TIMEOUT_MS,
    socketTimeout: EMAIL_TIMEOUT_MS,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
  });
}

async function sendViaBrevo({ to, subject, html, text }) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), EMAIL_TIMEOUT_MS);

  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': env.brevo.apiKey,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        sender: {
          name: env.appName,
          email: env.brevo.senderEmail,
        },
        to: [{ email: to }],
        subject,
        htmlContent: html,
        ...(text ? { textContent: text } : {}),
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      let errorDetail = '';
      try {
        const errBody = await response.json();
        errorDetail = errBody?.message || JSON.stringify(errBody);
      } catch {
        errorDetail = await response.text().catch(() => '');
      }
      console.error(`[Email] Brevo API failed (HTTP ${response.status}): ${errorDetail}`);
      throw new Error(`Brevo API error (HTTP ${response.status}): ${errorDetail}`);
    }
  } finally {
    clearTimeout(timeoutId);
  }
}

async function deliverEmail({ to, subject, html, text }) {
  if (isBrevoConfigured()) {
    await sendViaBrevo({ to, subject, html, text });
    return;
  }

  const transporter = createTransporter();
  await transporter.sendMail({
    from: env.smtp.from,
    to,
    subject,
    ...(text ? { text } : {}),
    html,
  });
}

function buildOtpHtml({ otp, purpose }) {
  const isReset = purpose === 'reset_password';
  const heading = isReset ? 'Password Reset Verification' : 'Verify Your Email Address';
  const subtitle = isReset
    ? `Use the verification code below to reset your ${env.appName} student password.`
    : `Welcome to ${env.appName}! Enter the verification code below to complete your student registration.`;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${heading} — ${env.appName}</title>
</head>
<body style="margin:0;padding:0;background-color:#EEF5FF;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E293B;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#FFFFFF;border-radius:20px;border:1px solid #DBEAFE;box-shadow:0 12px 32px rgba(37,99,235,0.08);overflow:hidden;">
          <tr>
            <td style="background:linear-gradient(135deg,#3B82F6 0%,#2563EB 60%,#4F46E5 100%);padding:28px 32px;text-align:center;">
              <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#DBEAFE;">Classes 3 to 10 Coaching</p>
              <h1 style="margin:8px 0 0;font-size:26px;font-weight:700;color:#FFFFFF;font-family:Georgia,serif;">${env.appName}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h2 style="margin:0 0 10px;font-size:20px;font-weight:700;color:#1E293B;">${heading}</h2>
              <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#475569;">${subtitle}</p>
              <div style="background-color:#F0F7FF;border:1px dashed #60A5FA;border-radius:16px;padding:22px;text-align:center;margin-bottom:24px;">
                <p style="margin:0 0 6px;font-size:12px;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;color:#2563EB;">One-Time Passcode</p>
                <p style="margin:0;font-size:34px;font-weight:800;letter-spacing:10px;color:#1D4ED8;font-family:monospace;">${otp}</p>
              </div>
              <p style="margin:0 0 8px;font-size:13px;line-height:1.5;color:#64748B;">
                This code expires in <strong>5 minutes</strong> and allows up to 5 attempts.
              </p>
              <p style="margin:0;font-size:13px;line-height:1.5;color:#64748B;">
                If you did not request this code, you can safely ignore this email.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#F8FAFC;border-top:1px solid #E2E8F0;padding:18px 32px;text-align:center;">
              <p style="margin:0;font-size:12px;color:#94A3B8;">&copy; ${new Date().getFullYear()} ${env.appName} &middot; Concept-Based Learning for Classes 3–10</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildStatusHtml({ studentName, status }) {
  const isApproved = status === 'approved';
  const badgeColor = isApproved ? '#10B981' : '#F43F5E';
  const badgeBg = isApproved ? '#ECFDF5' : '#FFF1F2';
  const title = isApproved
    ? 'Your Admission Request is Approved!'
    : 'Update on Your Admission Request';
  const body = isApproved
    ? `Congratulations, <strong>${studentName}</strong>! Your ${env.appName} student registration has been approved by the teacher. You can now log in to your Student Portal anytime.`
    : `Hello <strong>${studentName}</strong>, thank you for applying to ${env.appName}. Unfortunately, your admission request could not be approved at this time. Please reach out to the teacher for further guidance.`;

  return `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:0;background-color:#EEF5FF;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E293B;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#FFFFFF;border-radius:20px;border:1px solid #DBEAFE;overflow:hidden;">
          <tr>
            <td style="background:linear-gradient(135deg,#3B82F6 0%,#2563EB 100%);padding:24px 32px;text-align:center;">
              <h1 style="margin:0;font-size:24px;color:#FFFFFF;font-family:Georgia,serif;">${env.appName}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <span style="display:inline-block;padding:6px 14px;border-radius:999px;background-color:${badgeBg};color:${badgeColor};font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px;">
                ${isApproved ? 'Approved' : 'Not Approved'}
              </span>
              <h2 style="margin:16px 0 12px;font-size:20px;color:#1E293B;">${title}</h2>
              <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#475569;">${body}</p>
              ${
                isApproved
                  ? `<a href="${env.clientUrl}" style="display:inline-block;padding:12px 24px;border-radius:12px;background:linear-gradient(135deg,#3B82F6,#2563EB);color:#FFFFFF;text-decoration:none;font-weight:600;font-size:14px;">Open Student Portal</a>`
                  : ''
              }
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendOtpEmail({ to, otp, purpose = 'signup' }) {
  const subject =
    purpose === 'reset_password'
      ? `${env.appName} — Password Reset Code`
      : `${env.appName} — Email Verification Code`;

  const text = `Your ${env.appName} verification code is ${otp}. It expires in 5 minutes.`;
  const html = buildOtpHtml({ otp, purpose });

  if (!isEmailConfigured()) {
    const transporter = createTransporter();
    await transporter.sendMail({ from: env.smtp.from, to, subject, text, html });
    if (!env.isProd) {
      console.log(`[Email Dev Mode] Email transport not configured. OTP for ${to} (${purpose}): ${otp}`);
    }
    return { simulated: true };
  }

  try {
    await deliverEmail({ to, subject, html, text });
    return { simulated: false };
  } catch (error) {
    console.error('[Email] Failed to send OTP email:', error.message);
    throw new AppError('Could not deliver verification email. Please verify SMTP settings.', 502);
  }
}

export async function sendStudentStatusEmail({ to, studentName, status }) {
  if (!isEmailConfigured()) {
    return;
  }

  try {
    await deliverEmail({
      to,
      subject:
        status === 'approved'
          ? `${env.appName} — Admission Approved`
          : `${env.appName} — Admission Status Update`,
      html: buildStatusHtml({ studentName, status }),
    });
  } catch (error) {
    // Non-blocking notification failure
    console.warn(`[Email] Status notification skipped for ${to}: ${error.message}`);
  }
}

export async function sendPortalNotificationEmail({
  to,
  studentName = 'Student',
  subject,
  heading,
  body,
  ctaPath = '/student',
  ctaLabel = 'Open Student Portal',
}) {
  if (!isEmailConfigured()) {
    return;
  }

  try {
    await deliverEmail({
      to,
      subject,
      html: `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:0;background-color:#EEF5FF;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E293B;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:28px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#FFFFFF;border-radius:20px;border:1px solid #DBEAFE;overflow:hidden;">
          <tr>
            <td style="background:linear-gradient(135deg,#3B82F6 0%,#2563EB 100%);padding:22px 28px;text-align:center;">
              <h1 style="margin:0;font-size:22px;color:#FFFFFF;font-family:Georgia,serif;">${env.appName}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <p style="margin:0 0 8px;font-size:13px;color:#64748B;">Hello ${studentName},</p>
              <h2 style="margin:0 0 12px;font-size:19px;color:#1E293B;">${heading}</h2>
              <p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#475569;">${body}</p>
              <a href="${env.clientUrl}${ctaPath}" style="display:inline-block;padding:12px 22px;border-radius:12px;background:linear-gradient(135deg,#3B82F6,#2563EB);color:#FFFFFF;text-decoration:none;font-weight:600;font-size:14px;">${ctaLabel}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
    });
  } catch (error) {
    console.warn(`[Email] Portal notification skipped for ${to}: ${error.message}`);
  }
}
