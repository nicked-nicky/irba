import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";

export const authRouter: Router = Router();

authRouter.get("/me", requireAuth, (req, res) => {
	res.json(req.user);
});
