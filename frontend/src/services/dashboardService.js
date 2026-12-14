import { apiRequest } from "./api";

const DASHBOARD_ENDPOINTS = {
    MANAGER: "/dashboard/manager",
    IT_ADMIN: "/dashboard/it-admin",
    EMPLOYEE: "/dashboard/employee",
};

export const getRoleDashboard = async (role) => {
    const endpoint = DASHBOARD_ENDPOINTS[role];
    if (!endpoint) {
        throw new Error("No dashboard is available for this account role");
    }

    return await apiRequest(endpoint);
};
