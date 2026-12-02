import bcrypt from "bcryptjs";
import pool from "../config/db.js";

const defaultPasswords = {
  MANAGER: "manager@test",
  IT_ADMIN: "itadmin@test",
  EMPLOYEE: "employee@test",
};

const isValidId = (value) => Number.isInteger(Number(value)) && Number(value) > 0;

const hasRole = (req, role) =>
  Array.isArray(req.user?.roles) && req.user.roles.includes(role);

const validateNameAndEmail = (body) => {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

  if (!name || !email) {
    return { error: "Name and email are required" };
  }

  return { name, email };
};

const getUserWithAccess = async (userId, queryable = pool) => {
  const result = await queryable.query(
    `SELECT
       u.id,
       u.name,
       u.email,
       u.phone,
       u.department_id AS "departmentId",
       u.designation,
       u.manager_id AS "managerId",
       u.is_active AS "isActive",
       COALESCE(
         json_agg(DISTINCT r.name) FILTER (WHERE r.name IS NOT NULL),
         '[]'
       ) AS roles,
       COALESCE(
         json_agg(DISTINCT p.name) FILTER (WHERE p.name IS NOT NULL),
         '[]'
       ) AS permissions
     FROM users u
     LEFT JOIN user_roles ur ON ur.user_id = u.id
     LEFT JOIN roles r ON r.id = ur.role_id
     LEFT JOIN role_permissions rp ON rp.role_id = r.id
     LEFT JOIN permissions p ON p.id = rp.permission_id
     WHERE u.id = $1
     GROUP BY u.id`,
    [userId]
  );

  return result.rows[0] || null;
};

const createUserTransaction = async ({
  req,
  name,
  email,
  phone,
  designation,
  departmentId,
  creatorRole,
  roleNames,
  passwordRole,
}) => {
  let client;
  let transactionStarted = false;

  try {
    client = await pool.connect();
    await client.query("BEGIN");
    transactionStarted = true;

    const creatorResult = await client.query(
      `SELECT u.department_id AS "departmentId"
       FROM users u
       JOIN user_roles ur ON ur.user_id = u.id
       JOIN roles r ON r.id = ur.role_id
       WHERE u.id = $1 AND u.is_active = TRUE AND r.name = $2`,
      [req.user.userId, creatorRole]
    );

    if (creatorResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return { status: 403, message: `${creatorRole} role required` };
    }

    const creatorDepartmentId = creatorResult.rows[0].departmentId;
    const assignedDepartmentId = creatorRole === "MANAGER"
      ? creatorDepartmentId
      : departmentId;

    if (!assignedDepartmentId) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return {
        status: 400,
        message: creatorRole === "MANAGER"
          ? "Your account must have a department before creating employees"
          : "A department is required",
      };
    }

    const departmentResult = await client.query(
      "SELECT id FROM departments WHERE id = $1",
      [assignedDepartmentId]
    );
    if (departmentResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return { status: 400, message: "Selected department does not exist" };
    }

    const roleResult = await client.query(
      "SELECT id, name FROM roles WHERE name = ANY($1::varchar[])",
      [roleNames]
    );
    const roleIds = new Map(roleResult.rows.map((role) => [role.name, role.id]));
    if (roleNames.some((roleName) => !roleIds.has(roleName))) {
      throw new Error("One or more required roles do not exist");
    }

    const passwordHash = await bcrypt.hash(defaultPasswords[passwordRole], 12);
    const userResult = await client.query(
      `INSERT INTO users
         (name, email, password_hash, phone, department_id, designation, manager_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [
        name,
        email,
        passwordHash,
        phone,
        assignedDepartmentId,
        designation,
        req.user.userId,
      ]
    );

    for (const roleName of roleNames) {
      await client.query(
        "INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)",
        [userResult.rows[0].id, roleIds.get(roleName)]
      );
    }

    const user = await getUserWithAccess(userResult.rows[0].id, client);
    await client.query("COMMIT");
    transactionStarted = false;

    return { user };
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Create user transaction rollback error:", rollbackError);
      }
    }

    throw error;
  } finally {
    client?.release();
  }
};

const respondToCreateError = (res, error, roleName) => {
  if (error.code === "23505") {
    return res.status(409).json({
      message: "A user with this email already exists",
    });
  }

  console.error(`Create ${roleName} error:`, error);
  return res.status(500).json({ message: "Internal server error" });
};

export const getUsers = async (req, res) => {
  if (!req.user?.permissions?.includes("user.manage")) {
    return res.status(403).json({ message: "User management permission required" });
  }

  try {
    const result = await pool.query(
      `SELECT
         u.id,
         u.name,
         u.email,
         u.phone,
         u.department_id AS "departmentId",
         d.name AS department,
         u.designation,
         u.manager_id AS "managerId",
         manager.name AS "managerName",
         u.is_active AS "isActive",
         u.created_at AS "createdAt",
         COALESCE(
           json_agg(DISTINCT r.name) FILTER (WHERE r.name IS NOT NULL),
           '[]'
         ) AS roles
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
       LEFT JOIN users manager ON manager.id = u.manager_id
       LEFT JOIN user_roles ur ON ur.user_id = u.id
       LEFT JOIN roles r ON r.id = ur.role_id
       GROUP BY u.id, d.name, manager.name
       ORDER BY u.created_at DESC`
    );

    return res.status(200).json({ users: result.rows });
  } catch (error) {
    console.error("Get users error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const createManager = async (req, res) => {
  if (!hasRole(req, "SUPER_ADMIN")) {
    return res.status(403).json({ message: "SUPER_ADMIN role required" });
  }

  const { name, email, error } = validateNameAndEmail(req.body);
  const departmentId = Number(req.body?.departmentId);
  if (error) {
    return res.status(400).json({ message: error });
  }
  if (!isValidId(departmentId)) {
    return res.status(400).json({ message: "A valid department is required" });
  }

  try {
    const result = await createUserTransaction({
      req,
      name,
      email,
      phone: typeof req.body?.phone === "string" ? req.body.phone.trim() || null : null,
      designation: typeof req.body?.designation === "string"
        ? req.body.designation.trim() || null
        : null,
      departmentId,
      creatorRole: "SUPER_ADMIN",
      roleNames: ["MANAGER", "EMPLOYEE"],
      passwordRole: "MANAGER",
    });

    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }

    return res.status(201).json({
      message: "Manager created successfully",
      user: result.user,
    });
  } catch (error) {
    return respondToCreateError(res, error, "manager");
  }
};

export const createITAdmin = async (req, res) => {
  if (!hasRole(req, "SUPER_ADMIN")) {
    return res.status(403).json({ message: "SUPER_ADMIN role required" });
  }

  const { name, email, error } = validateNameAndEmail(req.body);
  const departmentId = Number(req.body?.departmentId ?? req.body?.department);
  if (error) {
    return res.status(400).json({ message: error });
  }
  if (!isValidId(departmentId)) {
    return res.status(400).json({ message: "A valid department is required" });
  }

  try {
    const result = await createUserTransaction({
      req,
      name,
      email,
      phone: typeof req.body?.phone === "string" ? req.body.phone.trim() || null : null,
      designation: typeof req.body?.designation === "string"
        ? req.body.designation.trim() || null
        : null,
      departmentId,
      creatorRole: "SUPER_ADMIN",
      roleNames: ["IT_ADMIN", "EMPLOYEE"],
      passwordRole: "IT_ADMIN",
    });

    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }

    return res.status(201).json({
      message: "IT Admin created successfully",
      user: result.user,
    });
  } catch (error) {
    return respondToCreateError(res, error, "IT Admin");
  }
};

export const createEmployee = async (req, res) => {
  if (!hasRole(req, "MANAGER")) {
    return res.status(403).json({ message: "MANAGER role required" });
  }

  const { name, email, error } = validateNameAndEmail(req.body);
  if (error) {
    return res.status(400).json({ message: error });
  }

  try {
    const result = await createUserTransaction({
      req,
      name,
      email,
      phone: typeof req.body?.phone === "string" ? req.body.phone.trim() || null : null,
      designation: typeof req.body?.designation === "string"
        ? req.body.designation.trim() || null
        : null,
      departmentId: null,
      creatorRole: "MANAGER",
      roleNames: ["EMPLOYEE"],
      passwordRole: "EMPLOYEE",
    });

    if (result.status) {
      return res.status(result.status).json({ message: result.message });
    }

    return res.status(201).json({
      message: "Employee created successfully",
      user: result.user,
    });
  } catch (error) {
    return respondToCreateError(res, error, "employee");
  }
};