import { z } from "zod";

export const conversationCreateSchema = z.object({
  recipient_id: z.string().uuid("Invalid recipient."),
});

export const messageBodySchema = z.object({
  body: z.string().trim().min(1, "Message cannot be empty.").max(2000, "Message is too long."),
});

export const conversationIdParams = z.object({ conversationId: z.string().uuid() });
export const announcementIdParams = z.object({ announcementId: z.string().uuid() });

export const announcementCreateSchema = z.object({
  title: z.string().trim().min(4, "Title is required.").max(140),
  body: z.string().trim().min(10, "Body must be at least 10 characters.").max(4000),
  live_link: z.string().trim().url("Enter a valid URL.")
    .refine((v) => v.startsWith("https://"), { message: "Link must use https://" })
    .optional().or(z.literal("")),
  batch_id: z.string().uuid().optional().or(z.literal("")),
  course_id: z.string().uuid().optional().or(z.literal("")),
}).refine((v) => Boolean(v.batch_id) || Boolean(v.course_id), {
  message: "Choose a batch or course.",
  path: ["batch_id"],
});
export type AnnouncementCreateInput = z.infer<typeof announcementCreateSchema>;

export const messagesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
