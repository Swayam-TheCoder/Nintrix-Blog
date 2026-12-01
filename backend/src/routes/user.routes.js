import { Router } from "express";
import { searchUsersController } from "../controllers/user.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/search", requireAuth, searchUsersController);

export default router;