import { BaseCrudService } from '@/integrations';

export async function POST({ request }: { request: Request }) {
  try {
    const body = await request.json();
    const providerId = body?.providerId as string | undefined;
    if (!providerId) {
      return new Response(JSON.stringify({ error: 'providerId is required' }), { status: 400 });
    }

    // Fetch provider
    const provider = await BaseCrudService.getById<any>('serviceproviders', providerId);
    if (!provider) {
      return new Response(JSON.stringify({ error: 'provider not found' }), { status: 404 });
    }

    // Mark approved
    const updated = { ...provider, isApproved: true };
    try {
      await BaseCrudService.update('serviceproviders', updated);
    } catch (err) {
      console.warn('Failed to update provider isApproved flag:', err);
    }

    // Send approval email via Brevo (Sendinblue) SMTP API
    // Prefer environment-configured API key, but allow a key provided in the
    // request body for quick testing (WARNING: passing credentials in request
    // bodies is insecure and should only be used for temporary local testing).
    const BREVO_API_KEY = process.env.BREVO_API_KEY || (body?.brevoApiKey as string | undefined);
    if (!BREVO_API_KEY) {
      console.warn('BREVO_API_KEY not set — cannot send approval email');
      return new Response(JSON.stringify({ error: 'BREVO_API_KEY not set' }), { status: 400 });
    }

    // Allow overriding sender via body for testing; otherwise fall back to env or default
    const fromEmail = (body?.fromEmail as string | undefined) || process.env.BREVO_FROM_EMAIL || 'no-reply@yourdomain.com';
    const fromName = (body?.fromName as string | undefined) || process.env.BREVO_FROM_NAME || 'EASYFIXX';

    // If provider record doesn't have an email, allow caller to pass `toEmail` in body
    const toEmail = provider.email || (body?.toEmail as string | undefined);
    if (!toEmail) {
      console.error('No recipient email found for provider and no toEmail provided');
      return new Response(JSON.stringify({ error: 'no recipient email' }), { status: 400 });
    }

    const appUrl = process.env.APP_URL || 'http://localhost:4321';
    const subject = 'Your provider account is approved';
    const html = `
      <p>Hi ${provider.providerName || 'Provider'},</p>
      <p>Your provider account on EASYFIXX has been approved. You can now sign in and manage your bookings:</p>
      <p><a href="${appUrl}/provider">Open Provider Dashboard</a></p>
      <p>Regards,<br/>EASYFIXX Team</p>
    `;
    const text = `Hi ${provider.providerName || 'Provider'},\n\nYour provider account on EASYFIXX has been approved. You can now sign in and manage your bookings: ${appUrl}/provider\n\nRegards,\nEASYFIXX Team`;

    const payload = {
      sender: { name: fromName, email: fromEmail },
      to: [{ email: toEmail }],
      subject,
      htmlContent: html,
      textContent: text,
    } as any;

    const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': BREVO_API_KEY,
      },
      body: JSON.stringify(payload),
    });

    if (!resp.ok) {
      const textResp = await resp.text();
      console.error('Brevo error', resp.status, textResp);
      return new Response(JSON.stringify({ error: 'failed to send email', detail: textResp }), { status: 502 });
    }

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (err) {
    console.error('approve provider error', err);
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Unknown error' }), { status: 500 });
  }
}
