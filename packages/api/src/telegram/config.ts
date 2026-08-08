/** @format */

import { z } from "zod";

export const botConfigSchema = z.object({
	botToken: z.string().min(1, "BOT_TOKEN is required"),
	notificationChatId: z.string().optional(),
});

export type BotConfig = z.infer<typeof botConfigSchema>;

export function tryLoadBotConfig(): BotConfig {
	return botConfigSchema.parse({
		botToken: process.env.BOT_TOKEN,
		notificationChatId: process.env.NOTIFICATION_CHAT_ID,
	});
}
