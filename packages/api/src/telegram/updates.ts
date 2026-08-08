/** @format */

import { query } from "../db/index.js";
import { tryLoadBotConfig } from "./config.js";

export async function handleUpdate(update: any) {
	// Bot was added to a group or chat migrated
	if (
		update.my_chat_member?.new_chat_member.status === "member" ||
		update.my_chat_member?.new_chat_member.status === "administrator"
	) {
		const chat = update.my_chat_member.chat;
		await query(
			`INSERT INTO groups (id, title) VALUES ($1, $2)
       ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title`,
			[chat.id, chat.title ?? "Unknown"]
		);
		console.log(
			`[telegram] bot added to group: ${chat.id} (${chat.title})`
		);
	}

	// Bot was removed from group
	if (
		update.my_chat_member?.new_chat_member.status === "left" ||
		update.my_chat_member?.new_chat_member.status === "kicked"
	) {
		const chatId = update.my_chat_member.chat.id;
		await query("DELETE FROM groups WHERE id = $1", [chatId]);
		console.log(`[telegram] bot removed from group: ${chatId}`);
	}
}

/**
 * Call this once at startup to set up webhook or start polling.
 * For simplicity, we use getUpdates polling here.
 * In production, switch to webhooks.
 */
export async function startTelegramPolling() {
	const { botToken } = tryLoadBotConfig();
	let offset = 0;

	console.log("[telegram] polling started");

	while (true) {
		try {
			const res = await fetch(
				`https://api.telegram.org/bot${botToken}/getUpdates?offset=${offset}&timeout=30`
			);
			const data = (await res.json()) as { ok: boolean; result: any[] };

			if (data.ok && data.result.length > 0) {
				for (const update of data.result) {
					await handleUpdate(update);
					offset = update.update_id + 1;
				}
			}
		} catch (err) {
			console.error("[telegram] polling error:", err);
			await new Promise((r) => setTimeout(r, 5000));
		}
	}
}
