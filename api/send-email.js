import nodemailer from 'nodemailer';

function json(res, status, body) {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return json(res, 405, { ok: false, error: 'Method Not Allowed' });
  }

  const expectedKey = process.env.EMAIL_API_KEY;
  const providedKey = req.headers['x-api-key'];
  if (!expectedKey || typeof providedKey !== 'string' || providedKey !== expectedKey) {
    return json(res, 401, { ok: false, error: 'Unauthorized' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const to = typeof body.to === 'string' ? body.to.trim() : '';
  const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
  const html = typeof body.html === 'string' ? body.html : '';

  if (!to || !subject || !html) {
    return json(res, 400, { ok: false, error: 'Missing required fields: to, subject, html' });
  }

  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  if (!user || !pass) {
    console.error('send-email: EMAIL_USER/EMAIL_PASS is not configured');
    return json(res, 500, { ok: false, error: 'Email service is not configured' });
  }

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
    });

    await transporter.sendMail({
      from: user,
      to,
      subject,
      html,
    });

    return json(res, 200, { ok: true });
  } catch (error) {
    console.error('send-email: failed to send email', error);
    return json(res, 500, { ok: false, error: 'Failed to send email' });
  }
}
