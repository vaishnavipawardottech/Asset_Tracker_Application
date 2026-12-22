import pool from "../config/db.js";


// GET LOGGED-IN EMPLOYEE'S ASSETS
export const getMyEmployeeAssets = async (req, res) => {
    try {
        const employeeId = req.user.userId;

        const result = await pool.query(
            `SELECT
                a.*,
                u.name AS employee_name
             FROM assets a
             INNER JOIN users u ON u.id = a.employee_id
             WHERE a.employee_id = $1
             ORDER BY a.id DESC`,
            [employeeId]
        );

        return res.status(200).json({
            success: true,
            assets: result.rows
        });
    } catch (error) {
        console.error("Get employee assets error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch employee assets"
        });
    }
};


// GET ALL EMPLOYEES
export const getEmployees = async (req, res) => {
    try {
        const managerId = req.user?.roles?.includes("MANAGER")
            ? req.user.userId
            : null;
        const result = await pool.query(
            `SELECT
                u.id,
                u.name,
                u.email,
                u.phone,
                u.is_active AS "isActive",
                d.name AS department,
                u.designation,
                manager.name AS "managerName",
                u.created_at,
                u.updated_at,
                COUNT(a.id)::INTEGER AS asset_count
             FROM users u
             JOIN user_roles ur ON ur.user_id = u.id
             JOIN roles r ON r.id = ur.role_id
             LEFT JOIN departments d ON d.id = u.department_id
             LEFT JOIN users manager ON manager.id = u.manager_id
             LEFT JOIN assets a ON a.employee_id = u.id
             WHERE r.name = 'EMPLOYEE'
               AND ($1::INTEGER IS NULL OR u.manager_id = $1)
             GROUP BY u.id, d.name, manager.name
             ORDER BY u.created_at DESC`,
            [managerId]
        );

        return res.status(200).json({
            employees: result.rows
        });

    } catch (error) {
        console.error("Get employees error:", error);

        return res.status(500).json({
            message: "Failed to fetch employees"
        });
    }
};


// GET EMPLOYEE BY ID
export const getEmployeeById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                message: "Invalid employee ID"
            });
        }

        const result = await pool.query(
            `SELECT u.id, u.name, u.email, u.phone,
                    d.name AS department, u.department_id AS "departmentId",
                    u.designation, u.created_at, u.updated_at
             FROM users u
             LEFT JOIN departments d ON d.id = u.department_id
             JOIN user_roles ur ON ur.user_id = u.id
             JOIN roles r ON r.id = ur.role_id
             WHERE u.id = $1 AND r.name = 'EMPLOYEE'`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Employee not found"
            });
        }

        return res.status(200).json({
            employee: result.rows[0]
        });

    } catch (error) {
        console.error("Get employee error:", error);

        return res.status(500).json({
            message: "Failed to fetch employee"
        });
    }
};


// UPDATE EMPLOYEE
export const updateEmployee = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            name,
            email,
            phone,
            department,
            departmentId,
            designation
        } = req.body;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                message: "Invalid employee ID"
            });
        }

        // Check whether at least one field is provided
        if (
            name === undefined &&
            email === undefined &&
            phone === undefined &&
            department === undefined &&
            departmentId === undefined &&
            designation === undefined
        ) {
            return res.status(400).json({
                message: "At least one field is required to update"
            });
        }

        const result = await pool.query(
            `UPDATE users
             SET
                name = COALESCE($1, name),
                email = COALESCE($2, email),
                phone = COALESCE($3, phone),
                department_id = COALESCE($4, department_id),
                designation = COALESCE($5, designation),
                updated_at = CURRENT_TIMESTAMP
             WHERE id = $6
             RETURNING id, name, email, phone, department_id AS "departmentId", designation,
                       created_at, updated_at`,
            [
                name?.trim() || null,
                email?.trim().toLowerCase() || null,
                phone ?? null,
                departmentId ?? null,
                designation ?? null,
                id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Employee not found"
            });
        }

        return res.status(200).json({
            message: "Employee updated successfully",
            employee: result.rows[0]
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                message: "Email already belongs to another employee"
            });
        }

        console.error("Update employee error:", error);

        return res.status(500).json({
            message: "Failed to update employee"
        });
    }
};


// GET EMPLOYEE WITH ASSIGNED ASSETS
export const getEmployeeWithAssets = async (req, res) => {
    try {
        const requestedId = req.params.id;
        const id = requestedId === "me"
            ? req.user.userId
            : req.user.roles?.includes("EMPLOYEE")
                ? req.user.userId
                : requestedId;
        const managerId = req.user.roles?.includes("MANAGER")
            ? req.user.userId
            : null;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                message: "Invalid employee ID"
            });
        }

        const employeeResult = await pool.query(
            `SELECT u.id, u.name, u.email, u.phone,
                    d.name AS department, u.department_id AS "departmentId",
                    u.designation, u.created_at, u.updated_at
             FROM users u
             LEFT JOIN departments d ON d.id = u.department_id
             JOIN user_roles ur ON ur.user_id = u.id
             JOIN roles r ON r.id = ur.role_id
             WHERE u.id = $1 AND r.name = 'EMPLOYEE'
               AND ($2::INTEGER IS NULL OR u.manager_id = $2)`,
            [id, managerId]
        );

        if (employeeResult.rows.length === 0) {
            return res.status(404).json({
                message: "Employee not found"
            });
        }

        const assetsResult = await pool.query(
            `SELECT *
             FROM assets
             WHERE employee_id = $1
             ORDER BY id DESC`,
            [id]
        );

        const requestsResult = await pool.query(
            `SELECT r.id, r.request_number AS "requestNumber", r.subject,
                    r.request_type AS "requestType", r.status, r.priority,
                    r.requested_asset_type AS "requestedAssetType",
                    r.asset_id AS "assetId", a.name AS "assetName",
                    r.created_at AS "createdAt"
             FROM requests r
             LEFT JOIN assets a ON a.id = r.asset_id
             WHERE r.requested_by = $1
             ORDER BY r.created_at DESC`,
            [id]
        );

        return res.status(200).json({
            employee: employeeResult.rows[0],
            assets: assetsResult.rows,
            assetCount: assetsResult.rows.length,
            requests: requestsResult.rows
        });

    } catch (error) {
        console.error("Get employee assets error:", error);

        return res.status(500).json({
            message: "Failed to fetch employee assets"
        });
    }
};