/** @format */

import { Router } from "express";
import { getAllRooms } from "../db/rooms.js";
import { requireAuth } from "../middleware/auth.js";

export const roomsRouter: Router = Router();

roomsRouter.use(requireAuth);

roomsRouter.get("/", async (_req, res) => {
	try {
		const rooms = await getAllRooms();
		res.json(rooms);
	} catch (err) {
		res.status(500).json({ error: "Failed to fetch rooms" });
	}
});
