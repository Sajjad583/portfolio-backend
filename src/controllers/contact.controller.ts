import type { Request, Response } from "express";
import { Message } from "../models/Message.js";
import { renderRequestEmail, sendMail } from "../services/mailer.js";
import type { ContactInput } from "../validators/contact.schema.js";

/** POST /api/contact — save the request, then email it. Responds 201 once saved, even if mail fails. */
export async function createContact(req: Request, res: Response) {
  const b = req.body as ContactInput;
  const start = b.start_utc ? new Date(b.start_utc) : undefined;
  const msg = await Message.create({
    name: b.name,
    email: b.email,
    company: b.company,
    website: b.website,
    budget: b.budget,
    projectTypes: b.project_types,
    message: b.message,
    meeting: {
      type: b.type,
      durationMin: b.duration_min,
      format: b.format,
      startUtc: start && !Number.isNaN(start.getTime()) ? start : undefined,
      visitorTz: b.visitor_tz,
    },
    userAgent: req.get("user-agent")?.slice(0, 300),
  });

  const when = msg.meeting?.startUtc
    ? msg.meeting.startUtc.toLocaleString("en-GB", { timeZone: "Asia/Karachi", dateStyle: "full", timeStyle: "short" }) + " (Islamabad)"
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
  const result = await sendMail({ subject: `Meeting request: ${b.type} — ${b.name}`, text, html, replyTo: b.email });
  await Message.updateOne(
    { _id: msg._id },
    { $set: { "mail.status": result.status, "mail.error": result.error, "mail.sentAt": result.status === "sent" ? new Date() : undefined } },
  );
  res.status(201).json({ ok: true, id: msg._id });
}
