import express from "express";
import {
  addComment,
  approveRequest,
  assignRequest,
  cancelRequest,
  createRequest,
  getApprovedRequests,
  getAssignableAssets,
  getComments,
  getHistory,
  getRequestHandlers,
  getMyRequests,
  getPendingApprovals,
  getRequestById,
  getRequestees,
  getRequests,
  issueRequestAsset,
  rejectRequest,
  updateRequestStatus,
} from "../controllers/requestController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

const router = express.Router();

const authorize = (permission) => (req, res, next) => {
  if (!req.user?.permissions?.includes(permission)) {
    return res.status(403).json({ message: `${permission} permission required` });
  }
  return next();
};

const authorizeRequestCreator = (req, res, next) => {
  const allowedRoles = ["EMPLOYEE", "MANAGER", "IT_ADMIN", "SUPER_ADMIN"];
  const hasSupportedRole = req.user?.roles?.some((role) => allowedRoles.includes(role));
  if (!hasSupportedRole) {
    return res.status(403).json({ message: "A supported request-creator role is required" });
  }
  return next();
};

const authorizeMyRequests = (req, res, next) => {
  const permissions = req.user?.permissions || [];
  const canViewRequests = [
    "request.view_own",
    "request.view_department",
    "request.view_all",
    "request.assign",
    "request.resolve",
  ].some((permission) => permissions.includes(permission));

  if (!canViewRequests) {
    return res.status(403).json({ message: "Request viewing permission required" });
  }
  return next();
};

router.get("/requestees", authMiddleware, getRequestees);
router.post("/", authMiddleware, authorizeRequestCreator, createRequest);
router.get("/my", authMiddleware, authorizeMyRequests, getMyRequests);
router.get("/pending-approvals", authMiddleware, authorize("request.view_department"), getPendingApprovals);
router.get("/approved", authMiddleware, authorize("request.view_all"), getApprovedRequests);
router.get("/handlers", authMiddleware, authorize("request.assign"), getRequestHandlers);
router.get("/:id/available-assets", authMiddleware, getAssignableAssets);
router.get("/", authMiddleware, getRequests);
router.patch("/:id/issue-asset", authMiddleware, issueRequestAsset);
router.get("/:id/comments", authMiddleware, getComments);
router.get("/:id/history", authMiddleware, getHistory);
router.post("/:id/comments", authMiddleware, addComment);
router.patch("/:id/cancel", authMiddleware, cancelRequest);
router.patch("/:id/approve", authMiddleware, authorize("request.approve"), approveRequest);
router.patch("/:id/reject", authMiddleware, authorize("request.reject"), rejectRequest);
router.patch("/:id/assign", authMiddleware, authorize("request.assign"), assignRequest);
router.patch("/:id/status", authMiddleware, updateRequestStatus);
router.get("/:id", authMiddleware, getRequestById);

export default router;