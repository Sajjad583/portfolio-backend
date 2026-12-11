import type { NextFunction, Request, Response } from "express";
import { z, type ZodType } from "zod";
import { badRequest } from "../utils/HttpError.js";

/** Validates req.body against a zod schema and replaces it with the parsed (typed, trimmed) value. */
export const validateBody =
  <T extends ZodType>(schema: T) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const r = schema.safeParse(req.body);
    if (!r.success) throw badRequest("Please check the form", z.flattenError(r.error).fieldErrors);
    req.body = r.data;
    next();
  };
