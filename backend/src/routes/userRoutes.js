import express from "express";
import {
  createEmployee,
  createITAdmin,
  createManager,
  getUsers,
} from "../controllers/userController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get("/", authMiddleware, getUsers);
router.post("/managers", authMiddleware, createManager);
router.post("/it-admins", authMiddleware, createITAdmin);
router.post("/employees", authMiddleware, createEmployee);

export default router;