/** @format */

import express, {
	type Express,
	NextFunction,
	Request,
	Response,
} from "express";
import helmet from "helmet";
import cors from "cors";

import path from "node:path";
import { fileURLToPath } from "node:url";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import { healthRouter } from "./routes/health.js";
import { errorHandler, notFound } from "./routes/errors.js";
import { roomsRouter } from "./routes/rooms.js";
import { bookingsRouter } from "./routes/bookings.js";
import { authRouter } from "./routes/auth.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp(): Express {
	const app = express();

	app.use(helmet({ contentSecurityPolicy: false }));

	app.use(
		cors({
			origin: process.env.CORS_ORIGIN
				? process.env.CORS_ORIGIN.split(",")
				: ["http://localhost:5173", "http://localhost:4173"],
			credentials: true,
		})
	);

	app.use(express.json());
	app.use(cookieParser());
	app.use(
		rateLimit({
			windowMs: 15 * 60 * 1000,
			limit: 100,
			standardHeaders: "draft-8",
			legacyHeaders: false,
		})
	);

	app.get("/api", (_req, res) => {
		res.json({ name: "irba api", version: "0.1.0" });
	});

	app.use("/api/health", healthRouter);
	app.use("/api/rooms", roomsRouter);
	app.use("/api/bookings", bookingsRouter);
	app.use("/api/auth", authRouter);

	// In Docker, STATIC_DIR is /app/public.
	// Locally, __dirname is packages/api/dist, so ../../public resolves to packages/public
	const staticDir =
		process.env.STATIC_DIR ?? path.join(__dirname, "../../public");

	if (process.env.NODE_ENV === "production") {
		app.use(express.static(staticDir));

		app.get("/*splat", (req: Request, res: Response, next: NextFunction) => {
			if (req.path.startsWith("/api")) {
				return next();
			}
			res.sendFile(path.join(staticDir, "index.html"));
		});
	}

	app.use(notFound);
	app.use(errorHandler);

	return app;
}
