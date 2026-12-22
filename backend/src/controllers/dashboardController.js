import pool from "../config/db.js";

const hasRole = (req, role) =>
  Array.isArray(req.user?.roles) && req.user.roles.includes(role);

const forbidden = (res, role) =>
  res.status(403).json({ message: `${role} role required` });

const sendError = (res, label, error) => {
  console.error(label, error);
  return res.status(500).json({ message: "Internal server error" });
};

export const getAdminDashboard = async (req, res) => {
  if (!hasRole(req, "SUPER_ADMIN")) {
    return forbidden(res, "SUPER_ADMIN");
  }

  try {
    const [
      employeeResult,
      managerResult,
      itAdminResult,
      assetSummaryResult,
      requestSummaryResult,
      recentUsersResult,
      recentRequestsResult,
      assetStatusSummaryResult,
      requestStatusSummaryResult,
    ] = await Promise.all([
      pool.query(
        `SELECT COUNT(*)::INTEGER AS count
         FROM users u
         JOIN user_roles ur ON ur.user_id = u.id
         JOIN roles r ON r.id = ur.role_id
         WHERE r.name = 'EMPLOYEE'`
      ),
      pool.query(
        `SELECT COUNT(*)::INTEGER AS count
         FROM users u
         JOIN user_roles ur ON ur.user_id = u.id
         JOIN roles r ON r.id = ur.role_id
         WHERE r.name = 'MANAGER'`
      ),
      pool.query(
        `SELECT COUNT(*)::INTEGER AS count
         FROM users u
         JOIN user_roles ur ON ur.user_id = u.id
         JOIN roles r ON r.id = ur.role_id
         WHERE r.name = 'IT_ADMIN'`
      ),
      pool.query(
        `SELECT
           COUNT(*)::INTEGER AS total,
           COUNT(*) FILTER (WHERE status = 'AVAILABLE')::INTEGER AS available,
           COUNT(*) FILTER (WHERE status = 'ASSIGNED')::INTEGER AS assigned,
           COUNT(*) FILTER (WHERE status = 'UNDER_MAINTENANCE')::INTEGER AS under_maintenance
         FROM assets`
      ),
      pool.query(
        `SELECT
           COUNT(*)::INTEGER AS total,
           COUNT(*) FILTER (WHERE status = 'PENDING_APPROVAL')::INTEGER AS pending_approvals,
           COUNT(*) FILTER (WHERE status = 'IN_PROGRESS')::INTEGER AS in_progress
         FROM requests`
      ),
      pool.query(
        `SELECT u.id, u.name, u.email, u.created_at AS "createdAt",
                COALESCE(json_agg(DISTINCT r.name) FILTER (WHERE r.name IS NOT NULL), '[]') AS roles
         FROM users u
         LEFT JOIN user_roles ur ON ur.user_id = u.id
         LEFT JOIN roles r ON r.id = ur.role_id
         GROUP BY u.id
         ORDER BY u.created_at DESC
         LIMIT 5`
      ),
      pool.query(
        `SELECT r.id, r.request_number AS "requestNumber", r.subject,
                r.status, r.priority, r.created_at AS "createdAt",
                requester.name AS "requesterName"
         FROM requests r
         JOIN users requester ON requester.id = r.requested_by
         ORDER BY r.created_at DESC
         LIMIT 5`
      ),
      pool.query(
        `SELECT status, COUNT(*)::INTEGER AS count
         FROM assets
         GROUP BY status
         ORDER BY status`
      ),
      pool.query(
        `SELECT status, COUNT(*)::INTEGER AS count
         FROM requests
         GROUP BY status
         ORDER BY status`
      ),
    ]);

    return res.status(200).json({
      totalEmployees: employeeResult.rows[0].count,
      totalManagers: managerResult.rows[0].count,
      totalITAdmins: itAdminResult.rows[0].count,
      assets: {
        total: assetSummaryResult.rows[0].total,
        available: assetSummaryResult.rows[0].available,
        assigned: assetSummaryResult.rows[0].assigned,
        underMaintenance: assetSummaryResult.rows[0].under_maintenance,
      },
      requests: {
        total: requestSummaryResult.rows[0].total,
        pendingApprovals: requestSummaryResult.rows[0].pending_approvals,
        inProgress: requestSummaryResult.rows[0].in_progress,
      },
      recentUsers: recentUsersResult.rows,
      recentRequests: recentRequestsResult.rows,
      assetStatusSummary: assetStatusSummaryResult.rows,
      requestStatusSummary: requestStatusSummaryResult.rows,
    });
  } catch (error) {
    return sendError(res, "Get admin dashboard error:", error);
  }
};

export const getManagerDashboard = async (req, res) => {
  if (!hasRole(req, "MANAGER")) {
    return forbidden(res, "MANAGER");
  }

  try {
    const [
      employeeResult,
      pendingApprovalsResult,
      requestStatusSummaryResult,
      myRequestsResult,
      departmentAssetSummaryResult,
      recentRequestStatusesResult,
      recentEmployeesResult,
    ] = await Promise.all([
      pool.query(
        "SELECT COUNT(*)::INTEGER AS count FROM users WHERE manager_id = $1",
        [req.user.userId]
      ),
      pool.query(
        `SELECT COUNT(*)::INTEGER AS count
         FROM request_approvals approval
         JOIN requests r ON r.id = approval.request_id
         WHERE approval.approver_id = $1
           AND approval.status = 'PENDING'
           AND r.status = 'PENDING_APPROVAL'`,
        [req.user.userId]
      ),
      pool.query(
        `SELECT
           COUNT(*) FILTER (WHERE r.status = 'REJECTED')::INTEGER AS rejected,
           COUNT(*) FILTER (WHERE r.status = 'COMPLETED')::INTEGER AS completed,
           COUNT(*) FILTER (WHERE r.status = 'CANCELLED')::INTEGER AS cancelled
         FROM requests r
         LEFT JOIN users requester ON requester.id = r.requested_by
         WHERE requester.manager_id = $1
            OR r.department_id = (
              SELECT department_id FROM users WHERE id = $1
            )`,
        [req.user.userId]
      ),
      pool.query(
        `SELECT id, request_number AS "requestNumber", subject, status,
                created_at AS "createdAt"
         FROM requests
         WHERE requested_by = $1 OR requested_for = $1
         ORDER BY created_at DESC
         LIMIT 5`,
        [req.user.userId]
      ),
      pool.query(
        `SELECT a.status, COUNT(*)::INTEGER AS count
         FROM assets a
         JOIN users assigned ON assigned.id = a.employee_id
         WHERE assigned.department_id = (
           SELECT department_id FROM users WHERE id = $1
         )
         GROUP BY a.status
         ORDER BY a.status`,
        [req.user.userId]
      ),
      pool.query(
        `SELECT r.id, r.request_number AS "requestNumber", r.subject, r.status,
                r.created_at AS "createdAt", requester.name AS "requesterName"
         FROM requests r
         JOIN users requester ON requester.id = r.requested_by
         WHERE r.requested_by = $1
            OR r.requested_for = $1
            OR EXISTS (
              SELECT 1
              FROM users report
              WHERE report.manager_id = $1
                AND report.id IN (r.requested_by, r.requested_for)
            )
         ORDER BY r.created_at DESC
         LIMIT 5`,
        [req.user.userId]
      ),
      pool.query(
        `SELECT u.id, u.name, u.email, u.designation,
                u.created_at AS "createdAt"
         FROM users u
         JOIN user_roles ur ON ur.user_id = u.id
         JOIN roles role ON role.id = ur.role_id
         WHERE u.manager_id = $1 AND role.name = 'EMPLOYEE'
         ORDER BY u.created_at DESC
         LIMIT 5`,
        [req.user.userId]
      ),
    ]);

    return res.status(200).json({
      totalEmployeesReporting: employeeResult.rows[0].count,
      pendingApprovals: pendingApprovalsResult.rows[0].count,
      rejectedRequests: requestStatusSummaryResult.rows[0].rejected,
      completedRequests: requestStatusSummaryResult.rows[0].completed,
      cancelledRequests: requestStatusSummaryResult.rows[0].cancelled,
      myRequests: myRequestsResult.rows,
      departmentAssetSummary: departmentAssetSummaryResult.rows,
      recentRequestStatuses: recentRequestStatusesResult.rows,
      recentEmployees: recentEmployeesResult.rows,
    });
  } catch (error) {
    return sendError(res, "Get manager dashboard error:", error);
  }
};

export const getITAdminDashboard = async (req, res) => {
  if (!hasRole(req, "IT_ADMIN")) {
    return forbidden(res, "IT_ADMIN");
  }

  try {
    const [
      assetSummaryResult,
      requestSummaryResult,
      recentAssetsResult,
      recentRequestsResult,
      assetStatusSummaryResult,
      requestStatusSummaryResult,
    ] = await Promise.all([
      pool.query(
        `SELECT
           COUNT(*)::INTEGER AS total,
           COUNT(*) FILTER (WHERE status = 'AVAILABLE')::INTEGER AS available,
           COUNT(*) FILTER (WHERE status = 'ASSIGNED')::INTEGER AS assigned,
           COUNT(*) FILTER (WHERE status = 'UNDER_MAINTENANCE')::INTEGER AS under_maintenance,
           COUNT(*) FILTER (WHERE status = 'RETIRED')::INTEGER AS retired,
           COUNT(*) FILTER (WHERE status = 'LOST')::INTEGER AS lost
         FROM assets`
      ),
      pool.query(
        `SELECT
           COUNT(*) FILTER (WHERE status = 'APPROVED')::INTEGER AS approved_waiting,
           COUNT(*) FILTER (WHERE status = 'IN_PROGRESS')::INTEGER AS in_progress,
           COUNT(*) FILTER (WHERE status = 'COMPLETED')::INTEGER AS completed,
           COUNT(*) FILTER (WHERE status = 'CANCELLED')::INTEGER AS cancelled,
           COUNT(*) FILTER (WHERE status = 'REJECTED')::INTEGER AS rejected
         FROM requests`
      ),
      pool.query(
        `SELECT id, name, type, status, created_at AS "createdAt"
           FROM assets
           ORDER BY created_at DESC
           LIMIT 5`
      ),
      pool.query(
        `SELECT id, request_number AS "requestNumber", status,
                  created_at AS "createdAt"
           FROM requests
           ORDER BY created_at DESC
           LIMIT 5`
      ),
      pool.query(
        `SELECT status, COUNT(*)::INTEGER AS count
           FROM assets
           GROUP BY status
           ORDER BY status`
      ),
      pool.query(
        `SELECT status, COUNT(*)::INTEGER AS count
           FROM requests
           GROUP BY status
           ORDER BY status`
      ),
    ]);

    return res.status(200).json({
      assets: {
        total: assetSummaryResult.rows[0].total,
        available: assetSummaryResult.rows[0].available,
        assigned: assetSummaryResult.rows[0].assigned,
        underMaintenance: assetSummaryResult.rows[0].under_maintenance,
        retired: assetSummaryResult.rows[0].retired,
        lost: assetSummaryResult.rows[0].lost,
      },
      approvedRequestsWaitingForProcessing:
        requestSummaryResult.rows[0].approved_waiting,
      requestsInProgress: requestSummaryResult.rows[0].in_progress,
      completedRequests: requestSummaryResult.rows[0].completed,
      cancelledRequests: requestSummaryResult.rows[0].cancelled,
      rejectedRequests: requestSummaryResult.rows[0].rejected,
      recentAssets: recentAssetsResult.rows,
      recentRequests: recentRequestsResult.rows,
      assetStatusSummary: assetStatusSummaryResult.rows,
      requestStatusSummary: requestStatusSummaryResult.rows,
    });
  } catch (error) {
    return sendError(res, "Get IT admin dashboard error:", error);
  }
};

export const getEmployeeDashboard = async (req, res) => {
  if (!hasRole(req, "EMPLOYEE")) {
    return forbidden(res, "EMPLOYEE");
  }

  try {
    const [
      assetSummaryResult,
      assetsResult,
      requestSummaryResult,
      recentRequestsResult,
    ] = await Promise.all([
      pool.query(
        "SELECT COUNT(*)::INTEGER AS total FROM assets WHERE employee_id = $1",
        [req.user.userId]
      ),
      pool.query(
        `SELECT id, name, type, serial_number AS "serialNumber",
                status, purchase_date AS "purchaseDate",
                created_at AS "createdAt", updated_at AS "updatedAt"
         FROM assets
         WHERE employee_id = $1
         ORDER BY created_at DESC`,
        [req.user.userId]
      ),
      pool.query(
        `SELECT
           COUNT(*) FILTER (WHERE status = 'PENDING_APPROVAL')::INTEGER AS pending,
           COUNT(*) FILTER (WHERE status = 'APPROVED')::INTEGER AS approved,
           COUNT(*) FILTER (WHERE status = 'IN_PROGRESS')::INTEGER AS in_progress,
           COUNT(*) FILTER (WHERE status = 'COMPLETED')::INTEGER AS completed,
           COUNT(*) FILTER (WHERE status = 'CANCELLED')::INTEGER AS cancelled
         FROM requests
         WHERE requested_by = $1 OR requested_for = $1`,
        [req.user.userId]
      ),
      pool.query(
        `SELECT id, request_number AS "requestNumber", subject,
                request_type AS "requestType", status, priority,
                created_at AS "createdAt", updated_at AS "updatedAt"
         FROM requests
         WHERE requested_by = $1 OR requested_for = $1
         ORDER BY created_at DESC
         LIMIT 5`,
        [req.user.userId]
      ),
    ]);

    return res.status(200).json({
      totalAssignedAssets: assetSummaryResult.rows[0].total,
      assets: assetsResult.rows,
      pendingRequests: requestSummaryResult.rows[0].pending,
      approvedRequests: requestSummaryResult.rows[0].approved,
      requestsInProgress: requestSummaryResult.rows[0].in_progress,
      completedRequests: requestSummaryResult.rows[0].completed,
      cancelledRequests: requestSummaryResult.rows[0].cancelled,
      recentRequests: recentRequestsResult.rows,
    });
  } catch (error) {
    return sendError(res, "Get employee dashboard error:", error);
  }
};
