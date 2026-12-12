import type { Request, Response } from "express";
import { Message } from "../models/Message.js";
import { renderRequestEmail, sendMail } from "../services/mailer.js";
import type { ContactInput } from "../validators/contact.schema.js";

/**
 * POST /api/contact: saves the request to MongoDB (admin Inbox) and emails it to MAIL_TO with Nodemailer.
 * Each half works even if the other fails: a database outage still sends the email, and a mail failure still keeps
 * the request in the Inbox (with the mail error). Responds 201 when at least one of them worked, 502 when both failed.
 */
export async function createContact(req: Request, res: Response) {
  const b = req.body as ContactInput;
  const start = b.start_utc ? new Date(b.start_utc) : undefined;
  const startUtc = start && !Number.isNaN(start.getTime()) ? start : undefined;

  let id: string | undefined;
  try {
    const msg = await Message.create({
      name: b.name,
      email: b.email,
      company: b.company,
      website: b.website,
      budget: b.budget,
      projectTypes: b.project_types,
      message: b.message,
      meeting: { type: b.type, durationMin: b.duration_min, format: b.format, startUtc, visitorTz: b.visitor_tz },
      userAgent: req.get("user-agent")?.slice(0, 300),
    });
    id = String(msg._id);
  } catch (err) {
    console.error("contact: could not save the request:", err instanceof Error ? err.message : err);
  }

  const when = startUtc
    ? startUtc.toLocaleString("en-GB", { timeZone: "Asia/Karachi", dateStyle: "full", timeStyle: "short" }) + " (Islamabad)"
    : "—";
  const { text, html } = renderRequestEmail(
    [
      ["Name", b.name],
      ["Email", b.email],
      ["Meeting", `${b.type}, ${b.duration_min} min, ${b.format || "—"}`],
      ["When", when],
      ["Visitor time zone", b.visitor_tz || "—"],
      ["Company", b.company || "—"],
      ["Website", b.website || "—"],
      ["Project", b.project_types.join(", ") || "—"],
      ["Budget", b.budget || "—"],
    ],
    b.message,
  );
  const result = await sendMail({ subject: `Meeting request: ${b.type} — ${b.name}`, text, html, replyTo: b.email, fromName: b.name });
  if (result.status !== "sent") console.error("contact: email not sent:", result.status, result.error);

  if (id) {
    await Message.updateOne(
      { _id: id },
      { $set: { "mail.status": result.status, "mail.error": result.error, "mail.sentAt": result.status === "sent" ? new Date() : undefined } },
    ).catch(() => {});
  }

  const emailed = result.status === "sent";
  if (!id && !emailed) {
    res.status(502).json({ ok: false, error: "Could not save or email the request" });
    return;
  }
  res.status(201).json({ ok: true, id, saved: Boolean(id), emailed });
}
