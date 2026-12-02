import pool from "../config/db.js";

const parseDepartmentId = (value) => {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const sendServerError = (res, message, error) => {
  console.error(message, error);
  return res.status(500).json({ message: "Internal server error" });
};

// GET /api/departments
export const getDepartments = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, description,
              created_at AS "createdAt"
       FROM departments
       ORDER BY name ASC`
    );

    return res.status(200).json({
      departments: result.rows,
    });
  } catch (error) {
    return sendServerError(res, "Get departments error:", error);
  }
};

// POST /api/departments
export const createDepartment = async (req, res) => {
  try {
    const name = typeof req.body?.name === "string"
      ? req.body.name.trim()
      : "";
    const description = typeof req.body?.description === "string"
      ? req.body.description.trim()
      : null;

    if (!name) {
      return res.status(400).json({
        message: "Department name is required",
      });
    }

    const result = await pool.query(
      `INSERT INTO departments (name, description)
       VALUES ($1, $2)
       RETURNING id, name, description,
                 created_at AS "createdAt"`,
      [name, description]
    );

    return res.status(201).json({
      message: "Department created successfully",
      department: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "Department name already exists",
      });
    }

    return sendServerError(res, "Create department error:", error);
  }
};

// GET /api/departments/:id
export const getDepartmentById = async (req, res) => {
  try {
    const departmentId = parseDepartmentId(req.params.id);

    if (!departmentId) {
      return res.status(400).json({
        message: "Invalid department ID",
      });
    }

    const result = await pool.query(
      `SELECT id, name, description,
              created_at AS "createdAt"
       FROM departments
       WHERE id = $1`,
      [departmentId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Department not found",
      });
    }

    return res.status(200).json({
      department: result.rows[0],
    });
  } catch (error) {
    return sendServerError(res, "Get department error:", error);
  }
};

// GET /api/departments/:id/employees
export const getDepartmentEmployees = async (req, res) => {
  try {
    const departmentId = parseDepartmentId(req.params.id);
    if (!departmentId) {
      return res.status(400).json({ message: "Invalid department ID" });
    }

    const result = await pool.query(
      `SELECT
         d.id AS "departmentId",
         d.name AS "departmentName",
         u.id,
         u.name,
         u.email,
         u.phone,
         u.designation,
         u.is_active AS "isActive",
         manager.name AS "managerName",
         u.created_at AS "createdAt"
       FROM departments d
       LEFT JOIN users u
         ON u.department_id = d.id
        AND EXISTS (
          SELECT 1
          FROM user_roles ur
          JOIN roles r ON r.id = ur.role_id
          WHERE ur.user_id = u.id AND r.name = 'EMPLOYEE'
        )
        AND NOT EXISTS (
          SELECT 1
          FROM user_roles excluded_ur
          JOIN roles excluded_role ON excluded_role.id = excluded_ur.role_id
          WHERE excluded_ur.user_id = u.id
            AND excluded_role.name IN ('MANAGER', 'IT_ADMIN', 'SUPER_ADMIN')
        )
       LEFT JOIN users manager ON manager.id = u.manager_id
       WHERE d.id = $1
       ORDER BY u.name ASC`,
      [departmentId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Department not found" });
    }

    const { departmentId: foundDepartmentId, departmentName } = result.rows[0];
    const employees = result.rows
      .filter((row) => row.id !== null)
      .map((row) => ({
        id: row.id,
        name: row.name,
        email: row.email,
        phone: row.phone,
        designation: row.designation,
        isActive: row.isActive,
        managerName: row.managerName,
        createdAt: row.createdAt,
      }));

    return res.status(200).json({
      department: { id: foundDepartmentId, name: departmentName },
      employees,
    });
  } catch (error) {
    return sendServerError(res, "Get department employees error:", error);
  }
};

// GET /api/departments/:id/managers
export const getDepartmentManagers = async (req, res) => {
  try {
    const departmentId = parseDepartmentId(req.params.id);
    if (!departmentId) {
      return res.status(400).json({ message: "Invalid department ID" });
    }

    const result = await pool.query(
      `SELECT
         d.id AS "departmentId",
         d.name AS "departmentName",
         u.id,
         u.name,
         u.email,
         u.phone,
         u.designation,
         u.is_active AS "isActive",
         manager.name AS "managerName",
         u.created_at AS "createdAt"
       FROM departments d
       LEFT JOIN users u
         ON u.department_id = d.id
        AND EXISTS (
          SELECT 1
          FROM user_roles ur
          JOIN roles r ON r.id = ur.role_id
          WHERE ur.user_id = u.id AND r.name = 'MANAGER'
        )
       LEFT JOIN users manager ON manager.id = u.manager_id
       WHERE d.id = $1
       ORDER BY u.name ASC`,
      [departmentId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Department not found" });
    }

    const { departmentId: foundDepartmentId, departmentName } = result.rows[0];
    const managers = result.rows
      .filter((row) => row.id !== null)
      .map((row) => ({
        id: row.id,
        name: row.name,
        email: row.email,
        phone: row.phone,
        designation: row.designation,
        isActive: row.isActive,
        managerName: row.managerName,
        createdAt: row.createdAt,
      }));

    return res.status(200).json({
      department: { id: foundDepartmentId, name: departmentName },
      managers,
    });
  } catch (error) {
    return sendServerError(res, "Get department managers error:", error);
  }
};