import express from "express";
import { verifyAccessToken } from "../../middleware/auth.middleware.js";
import validate from "../../middleware/validation.middleware.js";
import { getResume, saveResume } from "./resumeBuilder.controller.js";
import resumeUpdateSchema from "./resumeBuilder.validation.js";

const router = express.Router();

router.get("/", verifyAccessToken, getResume);
router.put("/", verifyAccessToken, validate(resumeUpdateSchema), saveResume);

export default router;
