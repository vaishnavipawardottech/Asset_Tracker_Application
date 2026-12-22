import express from "express";

import {
  createDepartment,
  getDepartmentById,
  getDepartmentEmployees,
  getDepartments,
  getDepartmentManagers,
} from "../controllers/departmentController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

const router = express.Router();

const authorize = (permission) => (req, res, next) => {
  if (
    !Array.isArray(req.user?.permissions) ||
    !req.user.permissions.includes(permission)
  ) {
    return res.status(403).json({
      message: `${permission} permission required`,
    });
  }

  return next();
};

router.get("/", authMiddleware, getDepartments);
router.post("/", authMiddleware, authorize("department.manage"), createDepartment);
router.get("/:id/employees", authMiddleware, getDepartmentEmployees);
router.get("/:id/managers", authMiddleware, getDepartmentManagers);
router.get("/:id", authMiddleware, getDepartmentById);

export default router;
