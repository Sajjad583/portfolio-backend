import { Router } from "express";
import { createContact } from "../controllers/contact.controller.js";
import { publicList } from "../controllers/content.controller.js";
import { contactLimiter } from "../middleware/rateLimits.js";
import { validateBody } from "../middleware/validate.js";
import { contactSchema } from "../validators/contact.schema.js";

export const publicRoutes = Router();
publicRoutes.get("/content/:collection", publicList);
publicRoutes.post("/contact", contactLimiter, validateBody(contactSchema), createContact);
