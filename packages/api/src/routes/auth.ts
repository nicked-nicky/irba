/** @format */

import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";

export const authRouter: Router = Router();

// Returns the currently authenticated user
authRouter.get("/me", requireAuth, (req, res) => {
	res.json(req.user);
});
