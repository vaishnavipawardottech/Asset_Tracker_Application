import express from "express";
import {
  changePassword,
  getMe,
  login,
  logout,
  refresh,
  updateProfile,
} from "../controllers/authController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.post("/auth/login", login);
router.post("/auth/refresh", refresh);
router.post("/auth/logout", authMiddleware, logout);
router.get("/auth/me", authMiddleware, getMe);
router.patch("/auth/profile", authMiddleware, updateProfile);
router.patch("/auth/change-password", authMiddleware, changePassword);

export default router;