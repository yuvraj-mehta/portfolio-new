import { Router } from "express";
import { initProfile } from "../controllers/profile.controller.js";
import { validateSchema } from "../middlewares/validateSchema.middleware.js";

const router = Router();

/**
 * POST /api/profile/init
 * Save a validated profile submission separately from the published portfolio.
 */
router.post("/profile/init", validateSchema, initProfile);

export default router;
