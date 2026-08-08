/** @format */

import { tryLoadBotConfig } from "./config.js";
import type { Booking, Room, User } from "@irba/shared";

// ... existing sendMiniAppButton function ...

export async function sendBookingNotification(
	booking: Booking,
	room: Room,
	user: User
) {
	const config = tryLoadBotConfig();
	if (!config || !config.notificationChatId) {
		console.warn("[telegram] Notification skipped: No config or chat ID");
		return;
	}

	const url = `https://api.telegram.org/bot${config.botToken}/sendMessage`;

	const startDate = new Date(booking.startTime);
	const endDate = new Date(booking.endTime);

	const message = `
🗓️ *New Room Booking*

*Room:* ${room.name} (Floor ${room.floor}, #${room.roomNumber})
*When:* ${startDate.toLocaleString()} - ${endDate.toLocaleTimeString()}
*Who:* ${user.username ? `@${user.username}` : user.telegramId}
*Occasion:* ${booking.occasion.replace(/_/g, " ")}
${booking.description ? `*Notes:* ${booking.description}` : ""}
  `.trim();

	const payload = {
		chat_id: config.notificationChatId,
		text: message,
		parse_mode: "Markdown",
	};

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
