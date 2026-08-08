/** @format */

import { query } from "./index.js";
import type { Room } from "@irba/shared";

export async function getAllRooms(): Promise<Room[]> {
	const res = await query<Room>(
		`SELECT id, name, floor, room_number as "roomNumber", capacity, purpose, picture_url as "pictureUrl" 
     FROM rooms ORDER BY floor, room_number`
	);
	return res.rows;
}

export async function getRoomById(id: number): Promise<Room | null> {
	const res = await query<Room>(
		`SELECT id, name, floor, room_number as "roomNumber", capacity, purpose, picture_url as "pictureUrl" 
     FROM rooms WHERE id = $1`,
		[id]
	);
	return res.rows[0] || null;
}
