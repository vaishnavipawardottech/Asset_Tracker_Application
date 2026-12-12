import express from "express";
import {
  changePassword,
  createManager,
  createUserAccount,
  getMe,
  login,
  logout,
  refresh,
} from "../controllers/authController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.post("/login", login);
router.post("/refresh", refresh);
router.post("/logout", authMiddleware, logout);
router.get("/me", authMiddleware, getMe);
router.patch("/change-password", authMiddleware, changePassword);

router.post("/users/managers", authMiddleware, createManager);
router.post("/users", authMiddleware, createUserAccount);

export default router;