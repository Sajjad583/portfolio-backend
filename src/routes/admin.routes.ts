import { Router } from "express";
import * as content from "../controllers/content.controller.js";
import * as media from "../controllers/media.controller.js";
import * as messages from "../controllers/messages.controller.js";
import { requireAdmin, requireJson } from "../middleware/requireAdmin.js";
import { validateBody } from "../middleware/validate.js";
import { createItemSchema, messageStatusSchema, reorderSchema, updateItemSchema } from "../validators/content.schema.js";

/* Everything here needs an admin session. */
export const adminRoutes = Router();
adminRoutes.use(requireAdmin);

/* Cloudinary media library. Upload is multipart, so it sits before the JSON-only rule. */
adminRoutes.post("/media", media.receiveFile, media.uploadFile);

adminRoutes.use(requireJson);
adminRoutes.get("/media", media.list);
adminRoutes.delete("/media", media.remove);

adminRoutes.get("/stats", messages.stats);

adminRoutes.get("/messages", messages.listMessages);
adminRoutes.get("/messages/:id", messages.getMessage);
adminRoutes.patch("/messages/:id", validateBody(messageStatusSchema), messages.setMessageStatus);
adminRoutes.delete("/messages/:id", messages.deleteMessage);

adminRoutes.get("/content", content.overview);
adminRoutes.get("/content/:collection", content.adminList);
adminRoutes.post("/content/:collection", validateBody(createItemSchema), content.createItem);
adminRoutes.put("/content/:collection/order", validateBody(reorderSchema), content.reorder);
adminRoutes.patch("/content/:collection/:id", validateBody(updateItemSchema), content.updateItem);
adminRoutes.delete("/content/:collection/:id", content.deleteItem);
