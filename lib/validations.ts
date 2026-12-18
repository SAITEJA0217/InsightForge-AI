import { z } from "zod";

export const leadFormSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters").max(100, "Full name is too long"),
  email: z.string().email("Please enter a valid email address"),
  companyName: z.string().min(2, "Company name must be at least 2 characters").max(100, "Company name is too long"),
  websiteUrl: z.string().url("Please enter a valid URL (e.g., https://example.com)").refine((val) => val.startsWith('http://') || val.startsWith('https://'), {
    message: "URL must start with http:// or https://",
  }),
  industry: z.string().min(2, "Please specify your industry"),
  businessGoals: z.string().min(10, "Please provide more detail about your business goals (min 10 chars)"),
  painPoints: z.string().min(10, "Please provide more detail about your pain points (min 10 chars)"),
});

export type LeadFormInput = z.infer<typeof leadFormSchema>;

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z.object({
  displayName: z.string().min(2, "Full name must be at least 2 characters").max(80),
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters").max(128),
  companyName: z.string().max(100).optional().default(""),
});

export const profileUpdateSchema = z.object({
  displayName: z.string().min(2, "Display name must be at least 2 characters").max(80),
  companyName: z.string().max(100).optional().default(""),
  role: z.string().max(60).optional().default("Member"),
  notificationsEnabled: z.boolean().optional(),
  weeklyDigestEnabled: z.boolean().optional(),
});

export const assistantMessageSchema = z.object({
  message: z.string().min(1, "Message cannot be empty").max(2000, "Message is too long"),
  includeContext: z.boolean().optional().default(true),
  stream: z.boolean().optional().default(false),
});

export const analyticsQuerySchema = z.object({
  range: z.enum(["7d", "30d", "90d", "12m"]).default("30d"),
  search: z.string().max(100).optional().default(""),
  channel: z.string().max(60).optional().default("all"),
});

export const adminLeadsQuerySchema = z.object({
  search: z.string().max(100).optional().default(""),
  status: z
    .enum(["all", "pending", "scraping", "analyzing", "generating_pdf", "completed", "failed"])
    .default("all"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
});
