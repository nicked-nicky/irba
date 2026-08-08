/** @format */

import "dotenv/config";
import { createApp } from "./app.js";
import { waitForDb } from "./db/index.js";
import { startTelegramPolling } from "./telegram/updates.js";

const port = Number(process.env.PORT ?? 3000);

async function main() {
	await waitForDb();

	// ✅ Start Telegram update listener
	startTelegramPolling().catch((err) =>
		console.error("[telegram] fatal polling error:", err)
	);

	const app = createApp();
	app.listen(port, () => {
		console.log(`[api] listening on http://localhost:${port}`);
	});
}

main().catch((err) => {
	console.error("[api] fatal startup error", err);
	process.exit(1);
});
