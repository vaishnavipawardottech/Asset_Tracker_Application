import { apiRequest } from "./api";

export const getDepartments = async () => {
    const data = await apiRequest("/departments");
    return data.departments;
};

export const createDepartment = async (department) => {
    return await apiRequest("/departments", {
        method: "POST",
        body: JSON.stringify(department)
    });
};

export const getDepartmentEmployees = async (departmentId) => {
    const data = await apiRequest(`/departments/${encodeURIComponent(departmentId)}/employees`);
    return data;
};

export const getDepartmentManagers = async (departmentId) => {
    const data = await apiRequest(`/departments/${encodeURIComponent(departmentId)}/managers`);
    return data;
};
