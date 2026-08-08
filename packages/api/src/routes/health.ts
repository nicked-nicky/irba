/** @format */

import { Router } from "express";
import { HealthSchema } from "@irba/shared";

export const healthRouter: Router = Router();

healthRouter.get("/", (_req, res) => {
	const body = HealthSchema.parse({
		status: "ok",
		uptime: process.uptime(),
		timestamp: new Date().toISOString(),
	});
	res.json(body);
});
