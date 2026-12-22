import { apiRequest } from "./api";

// Register user
export const registerUser = async (emailOrData, password) => {
  const credentials =
    typeof emailOrData === "object"
      ? emailOrData
      : { email: emailOrData, password };

  const data = await apiRequest("/admin/register", {
    method: "POST",
    body: JSON.stringify({
      email: credentials.email,
      password: credentials.password,
    }),
  });

  return data;
};

const storeLoginSession = (data, user) => {
  if (!data.accessToken) {
    throw new Error("Login response does not contain an access token");
  }

  localStorage.setItem("accessToken", data.accessToken);
  localStorage.removeItem("accountType");

  if (data.refreshToken) {
    localStorage.setItem("refreshToken", data.refreshToken);
  }

  if (user) {
    localStorage.setItem("user", JSON.stringify(user));
  }

  return data;
};

const getCredentials = (emailOrData, password) => {
  const credentials =
    typeof emailOrData === "object"
      ? emailOrData
      : { email: emailOrData, password };

  return {
    email: credentials.email,
    password: credentials.password,
  };
};

// export const loginAdmin = async (emailOrData, password) => {
//   return loginUser(emailOrData, password);
// };

// export const loginEmployee = async (emailOrData, password) => {
//   return loginUser(emailOrData, password);
// };

// Unified login for all users.
export const loginUser = async (emailOrData, password) => {
  const credentials = getCredentials(emailOrData, password);
  const data = await apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });

  storeLoginSession(data);

  const meResponse = await apiRequest("/auth/me", {
    method: "GET",
  });

  if (!meResponse.user) {
    throw new Error("Unable to retrieve the logged-in user details");
  }

  localStorage.setItem("user", JSON.stringify(meResponse.user));
  return meResponse.user;
};

// Logout user
export const clearAuthSession = () => {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");
  localStorage.removeItem("accountType");
};

export const logoutUser = async () => {
  try {
    if (getAccessToken()) {
      await apiRequest("/auth/logout", {
        method: "POST",
      });
    }
  } finally {
    clearAuthSession();
  }
};

// Get access token
export const getAccessToken = () => {
  return localStorage.getItem("accessToken");
};

// Get logged-in user
export const getCurrentUser = () => {
  const user = localStorage.getItem("user");

  if (!user) {
    return null;
  }

  try {
    return JSON.parse(user);
  } catch {
    localStorage.removeItem("user");
    return null;
  }
};

// Check authentication
export const isAuthenticated = () => {
  return !!getAccessToken();
};

export const getMyProfile = async () => {
  const data = await apiRequest("/auth/me");
  if (!data.user) {
    throw new Error("Unable to retrieve the logged-in user details");
  }

  localStorage.setItem("user", JSON.stringify(data.user));
  return data.user;
};

export const updateMyProfile = async (profile) => {
  const data = await apiRequest("/auth/profile", {
    method: "PATCH",
    body: JSON.stringify(profile),
  });
  if (!data.user) {
    throw new Error("Unable to retrieve the updated profile");
  }

  localStorage.setItem("user", JSON.stringify(data.user));
  return data.user;
};

export const changeMyPassword = async (passwords) => {
  return apiRequest("/auth/change-password", {
    method: "PATCH",
    body: JSON.stringify(passwords),
  });
};