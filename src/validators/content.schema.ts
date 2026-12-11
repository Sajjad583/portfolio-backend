import { z } from "zod";

const data = z.record(z.string(), z.unknown());

export const createItemSchema = z.object({ data, published: z.boolean().optional() });
export const updateItemSchema = z
  .object({ data: data.optional(), published: z.boolean().optional() })
  .refine((v) => v.data !== undefined || v.published !== undefined, "Nothing to update");
export const reorderSchema = z.object({ ids: z.array(z.string().regex(/^[a-f\d]{24}$/i)).min(1).max(500) });
export const messageStatusSchema = z.object({ status: z.enum(["new", "read", "archived"]) });
