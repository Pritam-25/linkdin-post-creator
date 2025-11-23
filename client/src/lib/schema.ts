import { z } from "zod";

export const LinkedInFormSchema = z.object({
  inputType: z.enum(["text", "url", "youtube", "document"]).default("text"),
  content: z.string().min(3, "Content is too short").max(20000),
  tone: z.enum(["insightful", "engaging", "motivational", "technical"]).default("engaging"),
  length: z.enum(["short", "medium", "long"]).default("medium"),
  instruction: z.string().max(500).optional(),
});

export type LinkedInFormType = z.infer<typeof LinkedInFormSchema>;
