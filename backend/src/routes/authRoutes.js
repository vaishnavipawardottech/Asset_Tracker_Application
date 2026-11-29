import express from "express";
import {
  changePassword,
  getMe,
  getUsers,
  login,
  logout,
  refresh,
  registerEmployee,
  registerITAdmin,
  registerManager,
} from "../controllers/authController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.post("/auth/login", login);
router.post("/auth/refresh", refresh);
router.post("/auth/logout", authMiddleware, logout);
router.get("/auth/me", authMiddleware, getMe);
router.patch("/auth/change-password", authMiddleware, changePassword);
router.get("/users", authMiddleware, getUsers);

router.post("/users/managers", authMiddleware, registerManager);
router.post("/users/it-admins", authMiddleware, registerITAdmin);
router.post("/users/employees", authMiddleware, registerEmployee);

export default router;