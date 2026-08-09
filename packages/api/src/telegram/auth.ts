import crypto from "node:crypto";

const MAX_AUTH_AGE_MS = 24 * 60 * 60 * 1000;

export interface TelegramUser {
	id: number;
	first_name: string;
	last_name?: string;
	username?: string;
	photo_url?: string;
}

export interface TelegramInitData {
	query_id?: string;
	user?: TelegramUser;
	auth_date: number;
	hash: string;
	[key: string]: any;
}

export function parseAndValidateInitData(
	initData: string,
	botToken: string
): TelegramInitData | null {
	try {
		const params = new URLSearchParams(initData);
		const hash = params.get("hash");
		if (!hash) return null;

		params.delete("hash");

		const dataCheckString = Array.from(params.entries())
			.sort(([a], [b]) => a.localeCompare(b))
			.map(([k, v]) => `${k}=${v}`)
			.join("\n");

		const secretKey = crypto
			.createHmac("sha256", "WebAppData")
			.update(botToken)
			.digest();

		const calculatedHash = crypto
			.createHmac("sha256", secretKey)
			.update(dataCheckString)
			.digest("hex");

		if (calculatedHash !== hash) {
			console.warn("[auth] Invalid initData signature");
			return null;
		}

		const authDateMs = Number(params.get("auth_date")) * 1000;
		if (
			!Number.isFinite(authDateMs) ||
			Date.now() - authDateMs > MAX_AUTH_AGE_MS
		) {
			console.warn("[auth] initData expired or missing auth_date");
			return null;
		}

		const userStr = params.get("user");
		const user = userStr ? JSON.parse(userStr) : undefined;

		return {
			...Object.fromEntries(params.entries()),
			user,
			auth_date: Number(params.get("auth_date")),
			hash,
		} as TelegramInitData;
	} catch (err) {
		console.error("[auth] Failed to parse initData:", err);
		return null;
	}
}
