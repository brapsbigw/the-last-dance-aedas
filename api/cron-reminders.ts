export default async function handler(req: any, res: any) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && req.headers.authorization !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const brevoApiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL || 'goncalov072@gmail.com';

  if (!supabaseUrl || !serviceRoleKey || !brevoApiKey) {
    return res.status(500).json({ error: 'Missing environment variables' });
  }

  const month = new Date().getUTCMonth() + 1; // 2 = Feb, 3 = Mar, 4 = Apr
  let installmentLabel = '1.ª Prestação (10 €) — até ao último dia de fevereiro';
  let completedCodes = ['PRESTACAO_1_3', 'PRESTACAO_2_3', 'PRESTACAO_3_3'];

  if (month === 3) {
    installmentLabel = '2.ª Prestação (25 €) — até ao último dia de março';
    completedCodes = ['PRESTACAO_2_3', 'PRESTACAO_3_3'];
  } else if (month === 4) {
    installmentLabel = '3.ª Prestação (25 €) — até ao último dia de abril';
    completedCodes = ['PRESTACAO_3_3'];
  }

  const resp = await fetch(
    `${supabaseUrl}/rest/v1/payments?status=neq.paid&select=reference_code,profiles!payments_profile_id_fkey(full_name,email)`,
    {
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
    }
  );

  const payments = await resp.json();
  if (!Array.isArray(payments)) {
    return res.status(500).json({ error: 'Failed to fetch payments', details: payments });
  }

  const targets = payments.filter(
    (p: any) => !completedCodes.includes(p.reference_code) && p.profiles?.email
  );

  let sent = 0;
  const errors: any[] = [];
  for (const t of targets) {
    const emailResp = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': brevoApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'Baile de Finalistas 2027', email: senderEmail },
        to: [{ email: t.profiles.email, name: t.profiles.full_name }],
        subject: `Lembrete de Pagamento — ${installmentLabel}`,
        htmlContent: `
          <div style="background-color:#080B10;padding:32px 20px;font-family:Arial,sans-serif;color:#F5F3EF;">
            <div style="max-width:520px;margin:0 auto;background-color:#071B35;border:1px solid #C8A45D;border-radius:16px;padding:32px;">
              <p style="color:#C8A45D;font-size:11px;letter-spacing:2px;text-transform:uppercase;margin:0 0 8px;">The Last Dance · 9.º Ano 26/27</p>
              <h2 style="margin:0 0 16px;color:#F5F3EF;">Olá, ${t.profiles.full_name}</h2>
              <p style="font-size:14px;line-height:1.6;color:#F5F3EF;opacity:0.9;">
                Este é um lembrete automático de que ainda não foi registado o pagamento da <strong>${installmentLabel}</strong>.
              </p>
              <p style="font-size:13px;line-height:1.6;color:#F5F3EF;opacity:0.75;">
                Podes consultar as instruções de pagamento (MB WAY, Transferência ou Presencial) na tua Área Pessoal.
              </p>
            </div>
          </div>
        `,
      }),
    });
    if (emailResp.ok) {
      sent++;
    } else {
      errors.push(await emailResp.json().catch(() => emailResp.status));
    }
  }

  return res.status(200).json({ ok: true, month, checked: payments.length, sent, errors });
}
