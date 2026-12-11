import { Schema, model, type InferSchemaType } from "mongoose";

/* A meeting request from the contact page. Stored first, then emailed, so nothing is lost if mail fails. */
const messageSchema = new Schema(
  {
    source: { type: String, default: "booking" },
    name: { type: String, required: true },
    email: { type: String, required: true },
    company: String,
    website: String,
    budget: String,
    projectTypes: [String],
    message: { type: String, required: true },
    meeting: {
      type: { type: String },
      durationMin: Number,
      format: String,
      startUtc: Date,
      visitorTz: String,
    },
    status: { type: String, enum: ["new", "read", "archived"], default: "new", index: true },
    mail: {
      status: { type: String, enum: ["pending", "sent", "failed", "skipped"], default: "pending" },
      error: String,
      sentAt: Date,
    },
    userAgent: String,
  },
  { timestamps: true },
);

messageSchema.index({ createdAt: -1 });

export type MessageDoc = InferSchemaType<typeof messageSchema>;
export const Message = model("Message", messageSchema, "messages");
