import { z } from "zod";

/* Body sent by the booking scheduler on the contact page (frontend BookingScheduler.submit). */
export const contactSchema = z.object({
  type: z.string().trim().min(1).max(80),
  duration_min: z.coerce.number().int().min(5).max(480),
  format: z.string().trim().max(60).default(""),
  start_utc: z.string().trim().max(40).default(""),
  visitor_tz: z.string().trim().max(80).default(""),
  name: z.string().trim().min(2, "Enter your name").max(120),
  email: z.email("Enter a valid email").trim().max(200),
  company: z.string().trim().max(160).default(""),
  website: z.string().trim().max(300).default(""),
  project_types: z.array(z.string().trim().max(80)).max(12).default([]),
  budget: z.string().trim().max(60).default(""),
  message: z.string().trim().min(1, "Add a short note").max(5000),
  created_at: z.string().optional(),
});

export type ContactInput = z.infer<typeof contactSchema>;
