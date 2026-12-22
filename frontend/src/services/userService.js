import { apiRequest } from "./api";

export const getUsers = async () => {
    const data = await apiRequest("/users");
    return data.users;
};

export const createManager = async (manager) => {
    return await apiRequest("/users/managers", {
        method: "POST",
        body: JSON.stringify(manager)
    });
};

export const createITAdmin = async (admin) => {
    return await apiRequest("/users/it-admins", {
        method: "POST",
        body: JSON.stringify(admin)
    });
};
