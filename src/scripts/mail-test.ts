/* npm run mail:test — checks the Gmail login (APP_USER / APP_PASSWORD) and sends one test email to MAIL_TO. */
import { env } from "../config/env.js";
import { sendMail, verifyMail } from "../services/mailer.js";

async function main() {
  await verifyMail();
  console.log(`Gmail login OK for ${env.mail.user}`);
  const r = await sendMail({
    subject: "Portfolio API: test email",
    text: "Nodemailer is set up. Contact requests from the site will arrive like this.",
    html: "<p>Nodemailer is set up. Contact requests from the site will arrive like this.</p>",
  });
  console.log(r.status === "sent" ? `Test email sent to ${env.mail.to}` : `Mail ${r.status}: ${r.error}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
