import type { Request, Response } from "express";
import mongoose, { type QueryFilter } from "mongoose";
import { ContentItem } from "../models/ContentItem.js";
import { Message, type MessageDoc } from "../models/Message.js";
import { badRequest, notFound } from "../utils/HttpError.js";

const idOf = (req: Request) => {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) throw badRequest("Invalid id");
  return id;
};

/** GET /api/admin/messages?status=new|read|archived|all&page=1 */
export async function listMessages(req: Request, res: Response) {
  const status = String(req.query.status ?? "inbox");
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = 30;
  const STATUSES = ["new", "read", "archived"] as const;
  const one = STATUSES.find((s) => s === status) ?? "new";
  const filter: QueryFilter<MessageDoc> =
    status === "all" ? {} : status === "inbox" ? { status: { $in: ["new", "read"] } } : { status: one };
  const [items, total, unread] = await Promise.all([
    Message.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Message.countDocuments(filter),
    Message.countDocuments({ status: "new" }),
  ]);
  res.json({ items, total, unread, page, pages: Math.max(1, Math.ceil(total / limit)) });
}

export async function getMessage(req: Request, res: Response) {
  const m = await Message.findById(idOf(req)).lean();
  if (!m) throw notFound("Message not found");
  res.json({ item: m });
}

export async function setMessageStatus(req: Request, res: Response) {
  const m = await Message.findByIdAndUpdate(idOf(req), { $set: { status: req.body.status } }, { new: true }).lean();
  if (!m) throw notFound("Message not found");
  res.json({ item: m });
}

export async function deleteMessage(req: Request, res: Response) {
  const r = await Message.deleteOne({ _id: idOf(req) });
  if (!r.deletedCount) throw notFound("Message not found");
  res.json({ ok: true });
}

/** GET /api/admin/stats — numbers for the dashboard. */
export async function stats(_req: Request, res: Response) {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [unread, total, last30, mailFailed, content, latest] = await Promise.all([
    Message.countDocuments({ status: "new" }),
    Message.countDocuments({}),
    Message.countDocuments({ createdAt: { $gte: since } }),
    Message.countDocuments({ "mail.status": { $in: ["failed", "skipped"] } }),
    ContentItem.countDocuments({}),
    Message.find({}).sort({ createdAt: -1 }).limit(5).lean(),
  ]);
  res.json({ unread, total, last30, mailFailed, content, latest });
}
