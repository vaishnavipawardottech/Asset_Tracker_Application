import { beforeEach, describe, expect, it, vi } from "vitest";

const pool = vi.hoisted(() => ({
  connect: vi.fn(),
  query: vi.fn(),
}));

vi.mock("../src/config/db.js", () => ({ default: pool }));

import {
  assignAsset,
  createAsset,
  getAssetAssignmentInfo,
  getMyAssets,
  markAssetLost,
  retireAsset,
  updateAsset,
} from "../src/controllers/assetsController.js";

const createResponse = () => ({
  status: vi.fn(function (statusCode) {
    this.statusCode = statusCode;
    return this;
  }),
  json: vi.fn(function (body) {
    this.body = body;
    return this;
  }),
});

const createClient = (queryHandler) => {
  const client = {
    query: vi.fn(async (sql, params) => {
      if (["BEGIN", "COMMIT", "ROLLBACK"].includes(sql)) {
        return { rows: [] };
      }
      return queryHandler(sql, params);
    }),
    release: vi.fn(),
  };
  pool.connect.mockResolvedValue(client);
  return client;
};

describe("asset management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates an unassigned asset with the database status and fields", async () => {
    const client = createClient((sql, params) => {
      expect(sql).toContain("INSERT INTO assets");
      return {
        rows: [{
          id: 5,
          name: params[0],
          type: params[1],
          status: params[3],
          employeeId: params[5],
        }],
      };
    });
    const response = createResponse();

    await createAsset({
      body: {
        name: "Laptop",
        type: "Computer",
        serialNumber: "SN-5",
        status: "Available",
      },
    }, response);

    expect(response.status).toHaveBeenCalledWith(201);
    expect(response.body.asset).toMatchObject({
      name: "Laptop",
      type: "Computer",
      status: "AVAILABLE",
      employeeId: null,
    });
    expect(client.query).toHaveBeenCalledWith("COMMIT");
    expect(client.release).toHaveBeenCalledOnce();
  });

  it("returns current assignment and employee details", async () => {
    pool.query.mockResolvedValue({
      rows: [{
        id: 8,
        name: "Laptop",
        employeeId: 12,
        employeeName: "Assigned Employee",
        employeeEmail: "employee@example.com",
        employeePhone: "555-0100",
        employeeDesignation: "Engineer",
        departmentId: 3,
        departmentName: "Engineering",
        managerName: "Manager",
      }],
    });

    const response = createResponse();

    await getAssetAssignmentInfo({
      params: { id: "8" },
      user: { userId: 4, permissions: ["asset.view_all"] },
    }, response);

    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.body.assignment).toEqual({
      employeeId: 12,
      name: "Assigned Employee",
      email: "employee@example.com",
      phone: "555-0100",
      designation: "Engineer",
      departmentId: 3,
      department: "Engineering",
      manager: "Manager",
    });
  });

  it("returns the assigned employee name with personal assets", async () => {
    pool.query.mockResolvedValue({
      rows: [{
        id: 8,
        employeeId: 12,
        employeeName: "Rakesh Sharma",
      }],
    });
    const response = createResponse();

    await getMyAssets({ user: { userId: 12 } }, response);

    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining('u.name AS "employeeName"'),
      [12]
    );
    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.body.assets[0].employeeName).toBe("Rakesh Sharma");
  });

  it("requires the assigned account to have the EMPLOYEE role", async () => {
    const client = createClient((sql) => {
      if (sql.includes("SELECT id, status FROM assets")) {
        return { rows: [{ id: 8, status: "AVAILABLE" }] };
      }
      if (sql.includes("FROM user_roles")) {
        return { rows: [] };
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    const response = createResponse();

    await assignAsset({
      params: { id: "8" },
      body: { employeeId: 12 },
    }, response);

    expect(response.status).toHaveBeenCalledWith(404);
    expect(client.query).toHaveBeenCalledWith("ROLLBACK");
    expect(client.query.mock.calls.some(([sql]) => sql.includes("UPDATE assets"))).toBe(false);
  });

  it("assigns an AVAILABLE asset to an active employee transactionally", async () => {
    const client = createClient((sql, params) => {
      if (sql.includes("SELECT id, status FROM assets")) {
        return { rows: [{ id: 8, status: "AVAILABLE" }] };
      }
      if (sql.includes("FROM user_roles")) {
        return { rows: [{ id: 12 }] };
      }
      if (sql.includes("UPDATE assets")) {
        expect(params).toEqual([12, 8]);
        return { rows: [{ id: 8, status: "ASSIGNED", employeeId: 12 }] };
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    const response = createResponse();

    await assignAsset({
      params: { id: "8" },
      body: { employeeId: 12 },
    }, response);

    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.body.asset).toMatchObject({
      status: "ASSIGNED",
      employeeId: 12,
    });
    expect(client.query).toHaveBeenCalledWith("COMMIT");
  });

  it("does not retire an assigned asset", async () => {
    const client = createClient((sql) => {
      if (sql.includes("SELECT id, status, employee_id")) {
        return { rows: [{ id: 8, status: "ASSIGNED", employeeId: 12 }] };
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    const response = createResponse();

    await retireAsset({ params: { id: "8" } }, response);

    expect(response.status).toHaveBeenCalledWith(409);
    expect(client.query).toHaveBeenCalledWith("ROLLBACK");
    expect(client.query.mock.calls.some(([sql]) => sql.includes("UPDATE assets"))).toBe(false);
  });

  it("marks an assigned asset lost without clearing its employee assignment", async () => {
    const client = createClient((sql, params) => {
      if (sql.includes("SELECT id, status, employee_id")) {
        return { rows: [{ id: 8, status: "ASSIGNED", employeeId: 12 }] };
      }
      if (sql.includes("UPDATE assets")) {
        expect(sql).not.toContain("employee_id =");
        expect(params).toEqual(["LOST", 8]);
        return { rows: [{ id: 8, status: "LOST", employeeId: 12 }] };
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    const response = createResponse();

    await markAssetLost({ params: { id: "8" } }, response);

    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.body.asset.employeeId).toBe(12);
    expect(client.query).toHaveBeenCalledWith("COMMIT");
  });

  it("rejects ASSIGNED status when no employee is assigned", async () => {
    const client = createClient((sql) => {
      if (sql.includes("SELECT id, status, employee_id")) {
        return { rows: [{ id: 8, status: "AVAILABLE", employeeId: null }] };
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });
    const response = createResponse();

    await updateAsset({
      params: { id: "8" },
      body: { status: "ASSIGNED" },
    }, response);

    expect(response.status).toHaveBeenCalledWith(409);
    expect(client.query).toHaveBeenCalledWith("ROLLBACK");
    expect(client.query.mock.calls.some(([sql]) => sql.includes("UPDATE assets"))).toBe(false);
  });
});
