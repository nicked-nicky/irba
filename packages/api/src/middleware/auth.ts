/** @format */

import type { Request, Response, NextFunction } from "express";
import { parseAndValidateInitData } from "../telegram/auth.js";
import { tryLoadBotConfig } from "../telegram/config.js";
import { query } from "../db/index.js";
import { User } from "@irba/shared";

// Extend Express Request type to include our user
declare global {
	namespace Express {
		interface Request {
			user?: {
				id: string;
				telegramId: string;
				username: string | null;
				createdAt: string;
			};
		}
	}
}

export async function requireAuth(
	req: Request,
	res: Response,
	next: NextFunction
) {
	const authHeader = req.headers.authorization;
	if (!authHeader || !authHeader.startsWith("tma ")) {
		return res.status(401).json({ error: "Missing Telegram session" });
	}

	const initData = authHeader.substring(4);
	const config = tryLoadBotConfig();
	if (!config) return res.status(500).json({ error: "Bot not configured" });

	const parsed = parseAndValidateInitData(initData, config.botToken);
	if (!parsed || !parsed.user) {
		return res.status(401).json({ error: "Invalid Telegram session" });
	}

	const tgUser = parsed.user;
	const telegramId = String(tgUser.id);
	const username =
		tgUser.username || tgUser.first_name || `User_${tgUser.id}`;

	try {
		// Upsert user into our DB
		const userRes = await query<User>(
			`INSERT INTO users (telegram_id, username) 
       VALUES ($1, $2) 
       ON CONFLICT (telegram_id) DO UPDATE SET username = EXCLUDED.username
       RETURNING id, telegram_id as "telegramId", username`,
			[telegramId, username]
		);

		req.user = userRes.rows[0];
		next();
	} catch (err) {
		console.error("[auth] DB error:", err);
		res.status(500).json({ error: "Authentication failed" });
	}
}
