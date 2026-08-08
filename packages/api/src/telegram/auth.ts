/** @format */

import crypto from "node:crypto";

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

		// Optional: Check if auth_date is too old (e.g., > 24 hours)
		// const authDate = Number(params.get("auth_date"));
		// if (Date.now() / 1000 - authDate > 86400) return null;

		params.delete("hash");

		// 1. Sort alphabetically
		const dataCheckString = Array.from(params.entries())
			.sort(([a], [b]) => a.localeCompare(b))
			.map(([k, v]) => `${k}=${v}`)
			.join("\n");

		// 2. Create secret key
		const secretKey = crypto
			.createHmac("sha256", "WebAppData")
			.update(botToken)
			.digest();

		// 3. Calculate hash
		const calculatedHash = crypto
			.createHmac("sha256", secretKey)
			.update(dataCheckString)
			.digest("hex");

		if (calculatedHash !== hash) {
			console.warn("[auth] Invalid initData signature");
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
