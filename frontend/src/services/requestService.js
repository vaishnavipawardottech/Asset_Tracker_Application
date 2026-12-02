import { apiRequest } from "./api";

export const getRequests = async () => {
    const data = await apiRequest("/requests");
    return Array.isArray(data.requests) ? data.requests : [];
};
