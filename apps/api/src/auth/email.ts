// Sends the emails that auth needs (for now, only the magic link).
// Locally we do not send anything: the link is printed in the terminal
// where `pnpm dev` runs. On staging and production we send through Resend.
type Email = {
  to: string;
  subject: string;
  text: string;
};

export async function sendEmail(env: CloudflareBindings, email: Email) {
  if (env.APP_ENV === "development") {
    console.log(`\n📧 Email to ${email.to}: ${email.subject}\n${email.text}\n`);
    return;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: env.EMAIL_FROM, ...email }),
  });

  if (!res.ok) {
    throw new Error(`Resend error ${res.status}: ${await res.text()}`);
  }
}
