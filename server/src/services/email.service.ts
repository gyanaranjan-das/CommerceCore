import { env } from '../config/env';

interface EmailPayload {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail(payload: EmailPayload): Promise<void> {
  if (!env.RESEND_API_KEY) {
    if (env.NODE_ENV !== 'test') {
      console.log(`[Email Fallback] To: ${payload.to} | Subject: ${payload.subject}`);
    }
    return;
  }

  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [payload.to],
        subject: payload.subject,
        html: payload.html,
      }),
    });
  } catch (err) {
    console.error('[Email Error] Failed to send via Resend:', err);
  }
}
