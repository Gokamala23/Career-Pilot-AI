import { z } from "zod";

export const assistantMessagesSchema = z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(2000) }).strict()).min(1).max(12).superRefine((messages, context) => {
  if (messages[0]?.role !== "user" || messages.at(-1)?.role !== "user") context.addIssue({ code: "custom", message: "A conversation must start and end with a user message." });
  messages.forEach((message, index) => {
    if (index > 0 && message.role === messages[index - 1]?.role) context.addIssue({ code: "custom", path: [index, "role"], message: "Conversation roles must alternate." });
  });
  if (messages.reduce((sum, message) => sum + message.content.length, 0) > 8000) context.addIssue({ code: "custom", message: "Conversation is too long." });
});

export const assistantResponseSchema = z.object({ response: z.string().trim().min(1).max(3000) }).strict();
export const assistantRequestSchema = z.object({ messages: assistantMessagesSchema }).strict();
