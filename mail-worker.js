export async function sendMail(env, id, to, subject, text, replyTo) {
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {Authorization: 'Bearer ' + env.CONSULTATION_MAIL_KEY,
        'Content-Type': 'application/json', 'Idempotency-Key': 'uekinavi/' + id},
      body: JSON.stringify({from: env.CONSULTATION_FROM, to: [to], subject, text, ...(replyTo && {reply_to: replyTo})})
    });
    await response.body?.cancel();
    return response.status;
  } catch {
    return 0;
  }
}
