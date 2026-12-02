import { beforeEach, describe, expect, it, vi } from "vitest";

const pool = vi.hoisted(() => ({
  query: vi.fn(),
}));

vi.mock("../src/config/db.js", () => ({ default: pool }));

import {
  getDepartmentEmployees,
  getDepartmentManagers,
} from "../src/controllers/departmentController.js";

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

describe("department members", () => {
  beforeEach(() => {
    pool.query.mockReset();
  });

  it("lists only regular employees from the requested department", async () => {
    const employees = [{
      id: 8,
      name: "Department Employee",
      email: "employee@example.com",
      phone: "555-0100",
      designation: "Engineer",
      isActive: true,
      managerName: "Department Manager",
      createdAt: "2026-01-01",
    }];
    pool.query
      .mockResolvedValueOnce({
        rows: [{
          departmentId: 4,
          departmentName: "Engineering",
          ...employees[0],
        }],
      });
    const response = createResponse();

    await getDepartmentEmployees({ params: { id: "4" } }, response);

    const employeeQuery = pool.query.mock.calls[0][0];
    expect(employeeQuery).toContain("excluded_role.name IN ('MANAGER', 'IT_ADMIN', 'SUPER_ADMIN')");
    expect(pool.query).toHaveBeenCalledOnce();
    expect(pool.query.mock.calls[0][1]).toEqual([4]);
    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.json).toHaveBeenCalledWith({
      department: { id: 4, name: "Engineering" },
      employees,
    });
  });

  it("lists managers from the requested department", async () => {
    const managers = [{
      id: 9,
      name: "Department Manager",
      email: "manager@example.com",
      phone: "555-0101",
      designation: "Manager",
      isActive: true,
      managerName: "Super Admin",
      createdAt: "2026-01-01",
    }];
    pool.query
      .mockResolvedValueOnce({
        rows: [{
          departmentId: 4,
          departmentName: "Engineering",
          ...managers[0],
        }],
      });
    const response = createResponse();

    await getDepartmentManagers({ params: { id: "4" } }, response);

    expect(pool.query).toHaveBeenCalledOnce();
    expect(pool.query.mock.calls[0][1]).toEqual([4]);
    expect(response.status).toHaveBeenCalledWith(200);
    expect(response.json).toHaveBeenCalledWith({
      department: { id: 4, name: "Engineering" },
      managers,
    });
  });
});
