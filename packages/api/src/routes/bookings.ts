/** @format */

import { Router } from "express";
import { z } from "zod";
import { CreateBookingSchema } from "@irba/shared";
import { createBooking, getBookingsInRange } from "../db/bookings.js";
import { getRoomById } from "../db/rooms.js";
import { sendBookingNotification } from "../telegram/bot.js";
import { requireAuth } from "../middleware/auth.js";

export const bookingsRouter: Router = Router();

// 🔒 Protect all booking routes
bookingsRouter.use(requireAuth);

bookingsRouter.get("/", async (req, res) => {
	try {
		const start = req.query.start
			? new Date(req.query.start as string)
			: null;
		const end = req.query.end ? new Date(req.query.end as string) : null;

		if (
			!start ||
			!end ||
			Number.isNaN(start.getTime()) ||
			Number.isNaN(end.getTime())
		) {
			return res
				.status(400)
				.json({ error: "Missing or invalid start/end query params" });
		}

		const bookings = await getBookingsInRange(start, end);
		res.json(bookings);
	} catch (err) {
		console.error("[bookings] fetch error:", err);
		res.status(500).json({ error: "Failed to fetch bookings" });
	}
});

bookingsRouter.post("/", async (req, res) => {
	try {
		const input = CreateBookingSchema.parse(req.body);

		// ✅ Use authenticated user ID
		const booking = await createBooking(req.user!.id, input);

		const room = await getRoomById(input.roomId);
		if (room) {
			sendBookingNotification(booking, room, req.user!).catch(
				console.error
			);
		}

		res.status(201).json(booking);
	} catch (err: any) {
		if (err instanceof z.ZodError) {
			return res
				.status(400)
				.json({ error: "Validation failed", details: err.issues });
		}
		if (err.code === "23P01") {
			return res.status(409).json({
				error: "Time slot overlaps with an existing booking.",
			});
		}
		console.error("[bookings] creation error:", err);
		res.status(500).json({ error: "Failed to create booking" });
	}
});
