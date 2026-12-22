import {
    BrowserRouter,
    Routes,
    Route,
    Navigate
} from "react-router-dom";

import Layout from "./components/Layout";

import Dashboard from "./pages/Dashboard";
import AdminDashboard from "./pages/AdminDashboard";
import Users from "./pages/Users";
import AddEmployee from "./pages/AddEmployee";
import AddManager from "./pages/AddManager";
import AddITAdmin from "./pages/AddITAdmin";
import EmployeeDetails from "./pages/EmployeeDetails";
import Departments from "./pages/Departments";
import AddDepartment from "./pages/AddDepartment";
import DepartmentEmployees from "./pages/DepartmentEmployees";
import DepartmentManagers from "./pages/DepartmentManagers";

import Assets from "./pages/Assets";
import AssetDetails from "./pages/AssetDetails";
import AddAsset from "./pages/AddAsset";
import AssignAsset from "./pages/AssignAsset";
import AssetAssignment from "./pages/AssetAssignment";
import Requests from "./pages/Requests";
import AddRequest from "./pages/AddRequest";
import RequestDetails from "./pages/RequestDetails";
import Profile from "./pages/Profile";
import ProfileEdit from "./pages/ProfileEdit";
import ChangePassword from "./pages/ChangePassword";

import Login from "./pages/Login";
import Register from "./pages/Register";
import ProtectedRoute from "./components/ProtectedRoute";
import { getCurrentUser } from "./services/authService";

const RoleDashboard = () => {
    const user = getCurrentUser();
    return user?.roles?.includes("SUPER_ADMIN")
        ? <AdminDashboard />
        : <Dashboard />;
};

function App() {
    return (
        <BrowserRouter>
            <Routes>

                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                <Route
                    element={
                        <ProtectedRoute>
                            <Layout />
                        </ProtectedRoute>
                    }
                >
                    <Route
                        path="/profile"
                        element={<Profile />}
                    />
                    <Route
                        path="/profile/edit"
                        element={<ProfileEdit />}
                    />
                    <Route
                        path="/profile/change-password"
                        element={<ChangePassword />}
                    />

                    <Route
                        path="/dashboard"
                        element={<RoleDashboard />}
                    />

                    <Route
                        path="/employees"
                        element={<Users />}
                    />

                    <Route
                        path="/employees/add"
                        element={<AddEmployee />}
                    />

                    <Route
                        path="/users/add-manager"
                        element={<AddManager />}
                    />

                    <Route
                        path="/users/add-it-admin"
                        element={<AddITAdmin />}
                    />

                    <Route
                        path="/departments"
                        element={<Departments />}
                    />

                    <Route
                        path="/departments/add"
                        element={<AddDepartment />}
                    />

                    <Route
                        path="/departments/:id/employees"
                        element={<DepartmentEmployees />}
                    />

                    <Route
                        path="/departments/:id/managers"
                        element={<DepartmentManagers />}
                    />

                    <Route
                        path="/employees/:id"
                        element={<EmployeeDetails />}
                    />

                    <Route
                        path="/assets"
                        element={<Assets />}
                    />

                    <Route
                        path="/assets/add"
                        element={<AddAsset />}
                    />

                    <Route
                        path="/assets/:id"
                        element={<AssetDetails />}
                    />

                    <Route
                        path="/assets/:id/edit"
                        element={<AddAsset />}
                    />

                    <Route
                        path="/assets/:id/assign"
                        element={<AssignAsset />}
                    />

                    <Route
                        path="/assets/:id/assignment"
                        element={<AssetAssignment />}
                    />

                    <Route
                        path="/requests"
                        element={<Requests />}
                    />

                    <Route
                        path="/requests/add"
                        element={<AddRequest />}
                    />

                    <Route
                        path="/requests/:id"
                        element={<RequestDetails />}
                    />
                </Route>

                <Route
                    path="/"
                    element={<Navigate to="/dashboard" replace />}
                />

                <Route
                    path="*"
                    element={<Navigate to="/dashboard" replace />}
                />

            </Routes>
        </BrowserRouter>
    );
}

export default App;