/** @format */

import { z } from "zod";

export const botConfigSchema = z.object({
	botToken: z.string().min(1, "BOT_TOKEN is required"),
	groupChatId: z.string().optional(),
	botUsername: z.string().optional(),
});

export type BotConfig = z.infer<typeof botConfigSchema>;

export function tryLoadBotConfig(): BotConfig {
	return botConfigSchema.parse({
		botToken: process.env.BOT_TOKEN,
		groupChatId: process.env.GROUP_CHAT_ID,
		botUsername: process.env.BOT_USERNAME,
	});
}
