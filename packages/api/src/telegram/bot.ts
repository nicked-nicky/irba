import { tryLoadBotConfig } from "./config.js";
import type { Booking, Room, User } from "@irba/shared";
import { OCCASION_LABELS } from "@irba/shared";

export async function sendBookingNotification(
	booking: Booking,
	room: Room,
	user: User
) {
	const config = tryLoadBotConfig();
	if (!config || !config.groupChatId) {
		console.warn("[telegram] Notification skipped: No config or chat ID");
		return;
	}

	const url = `https://api.telegram.org/bot${config.botToken}/sendMessage`;

	const startDate = new Date(booking.startTime);
	const endDate = new Date(booking.endTime);

	const message = `
🗓️ *Новое бронирование комнаты*

*Комната:* ${room.name} (Этаж ${room.floor}, №${room.roomNumber})
*Когда:* ${startDate.toLocaleString("ru-RU")} - ${endDate.toLocaleTimeString("ru-RU")}
*Кто:* ${user.username ? `@${user.username}` : user.telegramId}
*Повод:* ${OCCASION_LABELS[booking.occasion]}
${booking.description ? `*Заметки:* ${booking.description}` : ""}
  `.trim();

	const payload: Record<string, unknown> = {
		chat_id: config.groupChatId,
		text: message,
		parse_mode: "Markdown",
	};

	if (config.botUsername) {
		payload.reply_markup = {
			inline_keyboard: [
				[
					{
						text: "Открыть чат",
						url: `https://t.me/${config.botUsername}`,
					},
				],
			],
		};
	}

	try {
		const response = await fetch(url, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(payload),
		});

		if (!response.ok) {
			console.error(
				"[telegram] Failed to send notification:",
				await response.text()
			);
		}
	} catch (err) {
		console.error("[telegram] Notification error:", err);
	}
}
