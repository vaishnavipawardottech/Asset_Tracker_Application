import express from "express";
import {
  getAdminDashboard,
  getEmployeeDashboard,
  getITAdminDashboard,
  getManagerDashboard,
} from "../controllers/dashboardController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get("/admin", authMiddleware, getAdminDashboard);
router.get("/manager", authMiddleware, getManagerDashboard);
router.get("/it-admin", authMiddleware, getITAdminDashboard);
router.get("/employee", authMiddleware, getEmployeeDashboard);

export default router;
