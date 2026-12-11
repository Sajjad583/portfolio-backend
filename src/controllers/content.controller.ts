import type { Request, Response } from "express";
import mongoose from "mongoose";
import { COLLECTIONS, isCollection, tagFor, type CollectionKey } from "../config/collections.js";
import { ContentItem } from "../models/ContentItem.js";
import { revalidateSite } from "../services/revalidate.js";
import { badRequest, notFound } from "../utils/HttpError.js";
import { cleanJson } from "../utils/sanitize.js";

const keyOf = (req: Request): CollectionKey => {
  const k = String(req.params.collection);
  if (!isCollection(k)) throw notFound(`Unknown collection "${k}"`);
  return k;
};
const idOf = (req: Request) => {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) throw badRequest("Invalid id");
  return id;
};
const view = (d: { _id: unknown; order: number; published: boolean; data: unknown; updatedAt?: Date }) => ({
  id: String(d._id),
  order: d.order,
  published: d.published,
  data: d.data,
  updatedAt: d.updatedAt,
});

/* ── public ─────────────────────────────────────────── */

/** GET /api/content/:collection — published items, in order, in the frontend's shape. */
export async function publicList(req: Request, res: Response) {
  const key = keyOf(req);
  const items = await ContentItem.find({ collectionKey: key, published: true }).sort({ order: 1, _id: 1 }).lean();
  res.set("Cache-Control", "public, max-age=30, stale-while-revalidate=300");
  res.json({ collection: key, items: items.map((i) => i.data) });
}

/* ── admin ──────────────────────────────────────────── */

export async function overview(_req: Request, res: Response) {
  const counts = await ContentItem.aggregate<{ _id: string; n: number }>([{ $group: { _id: "$collectionKey", n: { $sum: 1 } } }]);
  const by = Object.fromEntries(counts.map((c) => [c._id, c.n]));
  res.json({
    collections: Object.entries(COLLECTIONS).map(([key, meta]) => ({ key, ...meta, count: by[key] ?? 0 })),
  });
}

export async function adminList(req: Request, res: Response) {
  const key = keyOf(req);
  const items = await ContentItem.find({ collectionKey: key }).sort({ order: 1, _id: 1 }).lean();
  res.json({ collection: key, ...COLLECTIONS[key], items: items.map(view) });
}

export async function createItem(req: Request, res: Response) {
  const key = keyOf(req);
  const last = await ContentItem.findOne({ collectionKey: key }).sort({ order: -1 }).lean();
  const item = await ContentItem.create({
    collectionKey: key,
    order: (last?.order ?? -1) + 1,
    published: req.body.published ?? true,
    data: cleanJson(req.body.data),
  });
  void revalidateSite(tagFor(key));
  res.status(201).json({ item: view(item.toObject()) });
}

export async function updateItem(req: Request, res: Response) {
  const key = keyOf(req);
  const set: Record<string, unknown> = {};
  if (req.body.data !== undefined) set.data = cleanJson(req.body.data);
  if (req.body.published !== undefined) set.published = req.body.published;
  const item = await ContentItem.findOneAndUpdate({ _id: idOf(req), collectionKey: key }, { $set: set }, { new: true }).lean();
  if (!item) throw notFound("Item not found");
  void revalidateSite(tagFor(key));
  res.json({ item: view(item) });
}

export async function deleteItem(req: Request, res: Response) {
  const key = keyOf(req);
  const r = await ContentItem.deleteOne({ _id: idOf(req), collectionKey: key });
  if (!r.deletedCount) throw notFound("Item not found");
  void revalidateSite(tagFor(key));
  res.json({ ok: true });
}

export async function reorder(req: Request, res: Response) {
  const key = keyOf(req);
  const ids: string[] = req.body.ids;
  await ContentItem.bulkWrite(
    ids.map((id, order) => ({ updateOne: { filter: { _id: new mongoose.Types.ObjectId(id), collectionKey: key }, update: { $set: { order } } } })),
  );
  void revalidateSite(tagFor(key));
  res.json({ ok: true });
}
