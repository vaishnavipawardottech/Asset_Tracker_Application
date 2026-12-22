import { beforeEach, describe, expect, it, vi } from "vitest";

const pool = vi.hoisted(() => ({
  connect: vi.fn(),
  query: vi.fn(),
}));

vi.mock("../src/config/db.js", () => ({ default: pool }));

import {
  createEmployee,
  createITAdmin,
  createManager,
} from "../src/controllers/userController.js";

const createHarness = ({ departmentId = 20, roleNames, failRoleAssignment = false } = {}) => {
  const queries = [];
  const client = {
    query: vi.fn(async (sql, params = []) => {
      queries.push({ sql, params });

      if (sql === "BEGIN" || sql === "COMMIT" || sql === "ROLLBACK") {
        return { rows: [] };
      }
      if (sql.includes("FROM users u") && sql.includes("r.name = $2")) {
        return { rows: [{ departmentId }] };
      }
      if (sql === "SELECT id FROM departments WHERE id = $1") {
        return { rows: [{ id: params[0] }] };
      }
      if (sql.includes("SELECT id, name FROM roles")) {
        return {
          rows: roleNames.map((name, index) => ({ id: index + 1, name })),
        };
      }
      if (sql.includes("INSERT INTO users")) {
        return { rows: [{ id: 100 }] };
      }
      if (sql.includes("INSERT INTO user_roles")) {
        if (failRoleAssignment) {
          throw new Error("Role assignment failed");
        }
        return { rows: [] };
      }
      if (sql.includes("GROUP BY u.id")) {
        return {
          rows: [{ id: 100, roles: roleNames, permissions: [] }],
        };
      }

      throw new Error(`Unexpected SQL: ${sql}`);
    }),
    release: vi.fn(),
  };
  pool.connect.mockResolvedValue(client);

  const response = {
    status: vi.fn(function (statusCode) {
      this.statusCode = statusCode;
      return this;
    }),
    json: vi.fn(function (body) {
      this.body = body;
      return this;
    }),
  };

  return { client, queries, response };
};

describe("role-specific user creation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates a manager under the super admin with only the manager role", async () => {
    const { client, queries, response } = createHarness({
      roleNames: ["MANAGER"],
    });

    await createManager(
      {
        user: { userId: 7, roles: ["SUPER_ADMIN"] },
        body: {
          name: "Team Manager",
          email: "manager@example.com",
          departmentId: 20,
        },
      },
      response
    );

    const userInsert = queries.find(({ sql }) => sql.includes("INSERT INTO users"));
    const roleAssignments = queries.filter(({ sql }) => sql.includes("INSERT INTO user_roles"));
    expect(userInsert.params[4]).toBe(20);
    expect(userInsert.params[6]).toBe(7);
    expect(roleAssignments.map(({ params }) => params[1])).toEqual([1]);
    expect(queries.some(({ sql }) => sql === "COMMIT")).toBe(true);
    expect(response.status).toHaveBeenCalledWith(201);
    expect(response.body.user.roles).toEqual(["MANAGER"]);
    expect(client.release).toHaveBeenCalledOnce();
  });

  it("creates an IT admin with only the IT_ADMIN role", async () => {
    const { queries, response } = createHarness({
      roleNames: ["IT_ADMIN"],
    });

    await createITAdmin(
      {
        user: { userId: 7, roles: ["SUPER_ADMIN"] },
        body: {
          name: "IT Admin",
          email: "it@example.com",
          departmentId: 20,
        },
      },
      response
    );

    const roleAssignments = queries.filter(({ sql }) => sql.includes("INSERT INTO user_roles"));
    expect(roleAssignments.map(({ params }) => params[1])).toEqual([1]);
    expect(response.status).toHaveBeenCalledWith(201);
    expect(response.body.user.roles).toEqual(["IT_ADMIN"]);
  });

  it("assigns an employee to the creating manager and their department", async () => {
    const { queries, response } = createHarness({
      departmentId: 31,
      roleNames: ["EMPLOYEE"],
    });

    await createEmployee(
      {
        user: { userId: 12, roles: ["MANAGER"] },
        body: { name: "New Employee", email: "employee@example.com" },
      },
      response
    );

    const userInsert = queries.find(({ sql }) => sql.includes("INSERT INTO users"));
    expect(userInsert.params[4]).toBe(31);
    expect(userInsert.params[6]).toBe(12);
    expect(response.status).toHaveBeenCalledWith(201);
  });

  it("rejects a manager creator who is not a super admin", async () => {
    const { response } = createHarness({ roleNames: [] });

    await createManager(
      {
        user: { userId: 12, roles: ["MANAGER"] },
        body: { name: "Not Allowed", email: "no@example.com", departmentId: 20 },
      },
      response
    );

    expect(pool.connect).not.toHaveBeenCalled();
    expect(response.status).toHaveBeenCalledWith(403);
  });

  it("rolls back if assigning a role fails", async () => {
    const { queries, response } = createHarness({
      roleNames: ["MANAGER"],
      failRoleAssignment: true,
    });

    await createManager(
      {
        user: { userId: 7, roles: ["SUPER_ADMIN"] },
        body: {
          name: "Team Manager",
          email: "manager@example.com",
          departmentId: 20,
        },
      },
      response
    );

    expect(queries.some(({ sql }) => sql === "ROLLBACK")).toBe(true);
    expect(queries.some(({ sql }) => sql === "COMMIT")).toBe(false);
    expect(response.status).toHaveBeenCalledWith(500);
  });
});
