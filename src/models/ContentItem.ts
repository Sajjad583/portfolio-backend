import { Schema, model, type InferSchemaType } from "mongoose";
import { COLLECTIONS } from "../config/collections.js";

/* One editable item (a project, a service, an FAQ…). `data` holds the frontend's exact item shape. */
const contentItemSchema = new Schema(
  {
    collectionKey: { type: String, required: true, enum: Object.keys(COLLECTIONS), index: true },
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
    data: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true, minimize: false },
);

contentItemSchema.index({ collectionKey: 1, order: 1 });

export type ContentItemDoc = InferSchemaType<typeof contentItemSchema>;
export const ContentItem = model("ContentItem", contentItemSchema, "content_items");
