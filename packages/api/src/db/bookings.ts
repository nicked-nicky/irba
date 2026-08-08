/** @format */

import { query } from "./index.js";
import type { Booking, CreateBookingInput } from "@irba/shared";

export async function createBooking(
	userId: string,
	input: CreateBookingInput
): Promise<Booking> {
	const res = await query<Booking>(
		`INSERT INTO bookings (user_id, room_id, occasion, description, start_time, end_time)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, user_id as "userId", room_id as "roomId", occasion, description, 
               start_time as "startTime", end_time as "endTime", is_active as "isActive", created_at as "createdAt"`,
		[
			userId,
			input.roomId,
			input.occasion,
			input.description || null,
			input.startTime,
			input.endTime,
		]
	);
	return res.rows[0];
}

export async function getBookingsInRange(
	start: Date,
	end: Date
): Promise<Booking[]> {
	const res = await query<Booking>(
		`SELECT b.id, b.user_id as "userId", b.room_id as "roomId", b.occasion, b.description,
            b.start_time as "startTime", b.end_time as "endTime", b.is_active as "isActive", b.created_at as "createdAt",
            json_build_object(
              'id', u.id,
              'telegramId', u.telegram_id,
              'username', u.username,
              'createdAt', u.created_at
            ) as "user"
     FROM bookings b
     LEFT JOIN users u ON u.id = b.user_id
     WHERE b.is_active = TRUE
       AND b.end_time > $1
       AND b.start_time < $2
     ORDER BY b.start_time ASC`,
		[start, end]
	);
	return res.rows;
}
