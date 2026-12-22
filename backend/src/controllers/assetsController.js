import pool from "../config/db.js";

const ASSET_STATUSES = [
  "AVAILABLE",
  "ASSIGNED",
  "UNDER_MAINTENANCE",
  "RETIRED",
  "LOST",
];

const parsePositiveId = (value) => {
  if (typeof value !== "string" && typeof value !== "number") {
    return null;
  }
  if (typeof value === "string" && !/^\d+$/.test(value.trim())) {
    return null;
  }

  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const parseAssetId = parsePositiveId;

const normalizeAssetStatus = (value) => {
  if (typeof value !== "string") {
    return "";
  }

  const status = value.trim().toUpperCase();
  return status === "MAINTENANCE" ? "UNDER_MAINTENANCE" : status;
};

const isValidDate = (value) => {
  if (value === undefined || value === null || value === "") {
    return true;
  }
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsedDate = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === value;
};

const isEmployeeIdProvided = (body) =>
  Object.prototype.hasOwnProperty.call(body, "employeeId") ||
  Object.prototype.hasOwnProperty.call(body, "employee_id");

const getRequestedEmployeeId = (body) =>
  Object.prototype.hasOwnProperty.call(body, "employeeId")
    ? body.employeeId
    : body.employee_id;

const hasPermission = (req, permission) =>
  Array.isArray(req.user?.permissions) && req.user.permissions.includes(permission);

const sendServerError = (res, message, error) => {
  console.error(message, error);
  return res.status(500).json({ message: "Internal server error" });
};

export const createAsset = async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const name = body.name ?? body.asset_name;
  const type = body.type ?? body.asset_type;
  const serialNumber = body.serialNumber ?? body.serial_number;
  const purchaseDate = body.purchaseDate ?? body.purchase_date ?? null;
  const requestedStatus = normalizeAssetStatus(body.status ?? "AVAILABLE");
  const employeeIdProvided = isEmployeeIdProvided(body);
  const rawEmployeeId = employeeIdProvided ? getRequestedEmployeeId(body) : null;
  const employeeId = rawEmployeeId === null || rawEmployeeId === ""
    ? null
    : parsePositiveId(rawEmployeeId);

  if (
    typeof name !== "string" || !name.trim() || name.trim().length > 100 ||
    typeof type !== "string" || !type.trim() || type.trim().length > 50 ||
    typeof serialNumber !== "string" || !serialNumber.trim() || serialNumber.trim().length > 100
  ) {
    return res.status(400).json({
      message: "Name, type, and serialNumber are required and must fit the asset fields",
    });
  }
  if (!isValidDate(purchaseDate)) {
    return res.status(400).json({ message: "purchaseDate must be a valid YYYY-MM-DD date" });
  }
  if (!["AVAILABLE", "ASSIGNED", "UNDER_MAINTENANCE"].includes(requestedStatus)) {
    return res.status(400).json({
      message: "New assets must use AVAILABLE or UNDER_MAINTENANCE status unless assigned",
    });
  }
  if (rawEmployeeId !== null && rawEmployeeId !== "" && employeeId === null) {
    return res.status(400).json({ message: "employeeId must be a positive integer" });
  }
  if (employeeId !== null && !hasPermission(req, "asset.assign")) {
    return res.status(403).json({ message: "asset.assign permission required" });
  }
  if ((requestedStatus === "ASSIGNED") !== (employeeId !== null)) {
    return res.status(400).json({
      message: "Use an employee assignment to create an asset with ASSIGNED status",
    });
  }

  let client;
  let transactionStarted = false;
  try {
    client = await pool.connect();
    await client.query("BEGIN");
    transactionStarted = true;

    if (employeeId !== null) {
      const employeeResult = await client.query(
        `SELECT u.id
         FROM users u
         WHERE u.id = $1 AND u.is_active = TRUE
           AND EXISTS (
             SELECT 1
             FROM user_roles ur
             JOIN roles r ON r.id = ur.role_id
             WHERE ur.user_id = u.id AND r.name = 'EMPLOYEE'
           )
         FOR UPDATE OF u`,
        [employeeId]
      );
      if (employeeResult.rows.length === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;
        return res.status(404).json({ message: "Active employee not found" });
      }
    }

    const result = await client.query(
      `INSERT INTO assets (name, type, serial_number, status, purchase_date, employee_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, type, serial_number AS "serialNumber",
                 status, purchase_date AS "purchaseDate", employee_id AS "employeeId",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [
        name.trim(),
        type.trim(),
        serialNumber.trim(),
        requestedStatus,
        purchaseDate || null,
        employeeId,
      ]
    );

    await client.query("COMMIT");
    transactionStarted = false;
    return res.status(201).json({
      message: "Asset created successfully",
      asset: result.rows[0],
    });
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Create asset transaction rollback error:", rollbackError);
      }
    }
    if (error.code === "23505") {
      return res.status(409).json({ message: "Serial number already exists" });
    }
    return sendServerError(res, "Create asset error:", error);
  } finally {
    client?.release();
  }
};

export const getAllAssets = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT a.id, a.name, a.type, a.serial_number AS "serialNumber",
              a.status, a.purchase_date AS "purchaseDate",
              a.employee_id AS "employeeId", u.name AS "employeeName",
              a.created_at AS "createdAt", a.updated_at AS "updatedAt"
       FROM assets a
       LEFT JOIN users u ON u.id = a.employee_id
       ORDER BY a.id DESC`
    );

    return res.status(200).json({ assets: result.rows });
  } catch (error) {
    return sendServerError(res, "Get all assets error:", error);
  }
};

export const getMyAssets = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT a.id, a.name, a.type, a.serial_number AS "serialNumber",
              a.status, a.purchase_date AS "purchaseDate",
              a.employee_id AS "employeeId", u.name AS "employeeName",
              a.created_at AS "createdAt", a.updated_at AS "updatedAt"
       FROM assets a
       LEFT JOIN users u ON u.id = a.employee_id
       WHERE a.employee_id = $1
       ORDER BY a.id DESC`,
      [req.user.userId]
    );

    return res.status(200).json({ assets: result.rows });
  } catch (error) {
    return sendServerError(res, "Get my assets error:", error);
  }
};

export const getAssetById = async (req, res) => {
  const assetId = parseAssetId(req.params.id);
  if (!assetId) {
    return res.status(400).json({ message: "Invalid asset ID" });
  }

  try {
    const result = await pool.query(
      `SELECT a.id, a.name, a.type, a.serial_number AS "serialNumber",
              a.status, a.purchase_date AS "purchaseDate",
              a.employee_id AS "employeeId", u.name AS "employeeName",
              a.created_at AS "createdAt", a.updated_at AS "updatedAt"
       FROM assets a
       LEFT JOIN users u ON u.id = a.employee_id
       WHERE a.id = $1`,
      [assetId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Asset not found" });
    }

    const asset = result.rows[0];
    if (
      !hasPermission(req, "asset.view_all") &&
      (!hasPermission(req, "asset.view_own") ||
       Number(asset.employeeId) !== Number(req.user.userId))
    ) {
      return res.status(403).json({ message: "You cannot access this asset" });
    }

    return res.status(200).json({ asset });
  } catch (error) {
    return sendServerError(res, "Get asset error:", error);
  }
};

export const getAssetAssignmentInfo = async (req, res) => {
  const assetId = parseAssetId(req.params.id);
  if (!assetId) {
    return res.status(400).json({ message: "Invalid asset ID" });
  }

  try {
    const result = await pool.query(
      `SELECT a.id, a.name, a.type, a.serial_number AS "serialNumber",
              a.status, a.purchase_date AS "purchaseDate",
              a.employee_id AS "employeeId",
              u.name AS "employeeName", u.email AS "employeeEmail",
              u.phone AS "employeePhone", u.designation AS "employeeDesignation",
              d.id AS "departmentId", d.name AS "departmentName",
              manager.name AS "managerName"
       FROM assets a
       LEFT JOIN users u ON u.id = a.employee_id
       LEFT JOIN departments d ON d.id = u.department_id
       LEFT JOIN users manager ON manager.id = u.manager_id
       WHERE a.id = $1`,
      [assetId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Asset not found" });
    }

    const asset = result.rows[0];
    if (
      !hasPermission(req, "asset.view_all") &&
      (!hasPermission(req, "asset.view_own") ||
       Number(asset.employeeId) !== Number(req.user.userId))
    ) {
      return res.status(403).json({ message: "You cannot access this asset" });
    }

    const assignment = asset.employeeId === null
      ? null
      : {
          employeeId: asset.employeeId,
          name: asset.employeeName,
          email: asset.employeeEmail,
          phone: asset.employeePhone,
          designation: asset.employeeDesignation,
          departmentId: asset.departmentId,
          department: asset.departmentName,
          manager: asset.managerName,
        };

    return res.status(200).json({
      asset: {
        id: asset.id,
        name: asset.name,
        type: asset.type,
        serialNumber: asset.serialNumber,
        status: asset.status,
        purchaseDate: asset.purchaseDate,
      },
      assignment,
    });
  } catch (error) {
    return sendServerError(res, "Get asset assignment info error:", error);
  }
};

export const updateAsset = async (req, res) => {
  const assetId = parseAssetId(req.params.id);
  if (!assetId) {
    return res.status(400).json({ message: "Invalid asset ID" });
  }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  const allowedFields = {
    name: "name",
    asset_name: "name",
    type: "type",
    asset_type: "type",
    serialNumber: "serial_number",
    serial_number: "serial_number",
    purchaseDate: "purchase_date",
    purchase_date: "purchase_date",
  };
  const updates = [];

  for (const [field, column] of Object.entries(allowedFields)) {
    if (body[field] !== undefined && !updates.some((item) => item.column === column)) {
      let value = body[field];
      if (["name", "asset_name", "type", "asset_type", "serialNumber", "serial_number"].includes(field)) {
        const maxLength = column === "type" ? 50 : 100;
        if (typeof value !== "string" || !value.trim() || value.trim().length > maxLength) {
          return res.status(400).json({
            message: `${field} must be a non-empty string with at most ${maxLength} characters`,
          });
        }
        value = value.trim();
      }
      if (column === "purchase_date" && !isValidDate(value)) {
        return res.status(400).json({
          message: "purchaseDate must be a valid YYYY-MM-DD date",
        });
      }
      updates.push({ column, value });
    }
  }

  const statusProvided = body.status !== undefined;
  const requestedStatus = statusProvided ? normalizeAssetStatus(body.status) : null;
  if (statusProvided && !ASSET_STATUSES.includes(requestedStatus)) {
    return res.status(400).json({ message: "Invalid asset status" });
  }
  if (["RETIRED", "LOST"].includes(requestedStatus)) {
    return res.status(400).json({
      message: `Use the dedicated ${requestedStatus.toLowerCase()} endpoint to change this status`,
    });
  }
  const assignmentProvided = isEmployeeIdProvided(body);
  const rawEmployeeId = assignmentProvided ? getRequestedEmployeeId(body) : null;
  const requestedEmployeeId = rawEmployeeId === null || rawEmployeeId === ""
    ? null
    : parsePositiveId(rawEmployeeId);
  if (
    assignmentProvided &&
    rawEmployeeId !== null &&
    rawEmployeeId !== "" &&
    requestedEmployeeId === null
  ) {
    return res.status(400).json({ message: "employeeId must be a positive integer or null" });
  }

  if (updates.length === 0 && !statusProvided && !assignmentProvided) {
    return res.status(400).json({ message: "At least one asset field is required" });
  }

  let client;
  let transactionStarted = false;
  try {
    client = await pool.connect();
    await client.query("BEGIN");
    transactionStarted = true;

    const currentResult = await client.query(
      `SELECT id, status, employee_id AS "employeeId"
       FROM assets
       WHERE id = $1
       FOR UPDATE`,
      [assetId]
    );
    if (currentResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(404).json({ message: "Asset not found" });
    }

    const currentAsset = currentResult.rows[0];
    const currentEmployeeId = currentAsset.employeeId === null
      ? null
      : Number(currentAsset.employeeId);
    if (
      (statusProvided || assignmentProvided) &&
      ["RETIRED", "LOST"].includes(currentAsset.status)
    ) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(409).json({ message: "Retired or lost assets cannot be reassigned" });
    }

    if (
      assignmentProvided &&
      requestedEmployeeId !== currentEmployeeId &&
      !hasPermission(req, "asset.assign")
    ) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(403).json({ message: "asset.assign permission required" });
    }

    let employeeId = assignmentProvided ? requestedEmployeeId : currentEmployeeId;
    if (
      assignmentProvided &&
      employeeId !== null &&
      !(
        (currentAsset.status === "AVAILABLE" && currentEmployeeId === null) ||
        (currentAsset.status === "ASSIGNED" && currentEmployeeId === employeeId)
      )
    ) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(409).json({
        message: "Only an unassigned AVAILABLE asset can be assigned",
      });
    }

    if (
      assignmentProvided &&
      employeeId !== null &&
      employeeId !== currentEmployeeId
    ) {
      const employeeResult = await client.query(
        `SELECT u.id
         FROM users u
         WHERE u.id = $1 AND u.is_active = TRUE
           AND EXISTS (
             SELECT 1
             FROM user_roles ur
             JOIN roles r ON r.id = ur.role_id
             WHERE ur.user_id = u.id AND r.name = 'EMPLOYEE'
           )
         FOR UPDATE OF u`,
        [employeeId]
      );
      if (employeeResult.rows.length === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;
        return res.status(404).json({ message: "Active employee not found" });
      }
    }

    let status = statusProvided ? requestedStatus : currentAsset.status;
    if (assignmentProvided && !statusProvided) {
      status = employeeId !== null
        ? "ASSIGNED"
        : currentAsset.status === "ASSIGNED"
          ? "AVAILABLE"
          : currentAsset.status;
    }
    if (employeeId !== null && status !== "ASSIGNED") {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(409).json({
        message: "An assigned asset must use ASSIGNED status",
      });
    }
    if (status === "ASSIGNED" && employeeId === null) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(409).json({
        message: "Assign an active employee before setting ASSIGNED status",
      });
    }
    if (statusProvided || assignmentProvided) {
      updates.push({ column: "status", value: status });
    }
    if (assignmentProvided) {
      updates.push({ column: "employee_id", value: employeeId });
    }

    const result = await client.query(
      `UPDATE assets
       SET ${updates.map((item, index) => `${item.column} = $${index + 1}`).join(", ")},
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $${updates.length + 1}
       RETURNING id, name, type, serial_number AS "serialNumber",
                 status, purchase_date AS "purchaseDate", employee_id AS "employeeId",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [...updates.map((item) => item.value), assetId]
    );

    await client.query("COMMIT");
    transactionStarted = false;
    return res.status(200).json({
      message: "Asset updated successfully",
      asset: result.rows[0],
    });
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Update asset transaction rollback error:", rollbackError);
      }
    }
    if (error.code === "23505") {
      return res.status(409).json({ message: "Serial number already exists" });
    }
    return sendServerError(res, "Update asset error:", error);
  } finally {
    client?.release();
  }
};

export const assignAsset = async (req, res) => {
  const assetId = parseAssetId(req.params.id);
  const employeeId = parsePositiveId(req.body?.employeeId);
  if (!assetId || !employeeId) {
    return res.status(400).json({ message: "Valid asset ID and employeeId are required" });
  }

  let client;
  let transactionStarted = false;
  try {
    client = await pool.connect();
    await client.query("BEGIN");
    transactionStarted = true;

    const assetResult = await client.query(
      "SELECT id, status FROM assets WHERE id = $1 FOR UPDATE",
      [assetId]
    );
    if (assetResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(404).json({ message: "Asset not found" });
    }
    if (assetResult.rows[0].status !== "AVAILABLE") {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(409).json({ message: "Only AVAILABLE assets can be assigned" });
    }

    const employeeResult = await client.query(
      `SELECT u.id
       FROM users u
       WHERE u.id = $1 AND u.is_active = TRUE
         AND EXISTS (
           SELECT 1
           FROM user_roles ur
           JOIN roles r ON r.id = ur.role_id
           WHERE ur.user_id = u.id AND r.name = 'EMPLOYEE'
         )
       FOR UPDATE OF u`,
      [employeeId]
    );
    if (employeeResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(404).json({ message: "Active employee not found" });
    }

    const result = await client.query(
      `UPDATE assets
       SET employee_id = $1, status = 'ASSIGNED', updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, name, type, serial_number AS "serialNumber",
                 status, purchase_date AS "purchaseDate", employee_id AS "employeeId",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [employeeId, assetId]
    );
    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(200).json({
      message: "Asset assigned successfully",
      asset: result.rows[0],
    });
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Assign asset transaction rollback error:", rollbackError);
      }
    }
    return sendServerError(res, "Assign asset error:", error);
  } finally {
    client?.release();
  }
};

const updateTerminalAssetStatus = async (req, res, status) => {
  const assetId = parseAssetId(req.params.id);
  if (!assetId) {
    return res.status(400).json({ message: "Invalid asset ID" });
  }

  let client;
  let transactionStarted = false;
  try {
    client = await pool.connect();
    await client.query("BEGIN");
    transactionStarted = true;

    const assetResult = await client.query(
      `SELECT id, status, employee_id AS "employeeId"
       FROM assets
       WHERE id = $1
       FOR UPDATE`,
      [assetId]
    );
    if (assetResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(404).json({ message: "Asset not found" });
    }

    const asset = assetResult.rows[0];
    if (status === "RETIRED" &&
        (!["AVAILABLE", "UNDER_MAINTENANCE"].includes(asset.status) ||
         asset.employeeId !== null)) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(409).json({
        message: "Only unassigned AVAILABLE or UNDER_MAINTENANCE assets can be retired",
      });
    }
    if (status === "LOST" && ["RETIRED", "LOST"].includes(asset.status)) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(409).json({
        message: "Retired assets cannot be marked lost and lost assets cannot be marked again",
      });
    }

    const result = await client.query(
      `UPDATE assets
       SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, name, type, serial_number AS "serialNumber",
                 status, purchase_date AS "purchaseDate", employee_id AS "employeeId",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [status, assetId]
    );
    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(200).json({
      message: status === "RETIRED"
        ? "Asset retired successfully"
        : "Asset marked as lost successfully",
      asset: result.rows[0],
    });
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Update asset status transaction rollback error:", rollbackError);
      }
    }
    return sendServerError(res, "Update asset status error:", error);
  } finally {
    client?.release();
  }
};

export const retireAsset = (req, res) =>
  updateTerminalAssetStatus(req, res, "RETIRED");

export const markAssetLost = (req, res) =>
  updateTerminalAssetStatus(req, res, "LOST");