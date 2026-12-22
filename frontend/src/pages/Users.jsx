import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";

import { getEmployees } from "../services/employeeService";
import { getUsers } from "../services/userService";
import { getCurrentUser } from "../services/authService";

const getManagerDisplayName = (employee) => {
    if (!Array.isArray(employee.roles)) {
        return employee.managerName || "—";
    }

    const isEmployee = employee.roles.includes("EMPLOYEE") &&
        !employee.roles.some((role) => role !== "EMPLOYEE");
    return isEmployee ? employee.managerName || "—" : "—";
};

const Users = () => {
    const navigate = useNavigate();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const user = getCurrentUser() || {};
    const isSuperAdmin = user.roles?.includes("SUPER_ADMIN");
    const canAddEmployee = user.roles?.includes("MANAGER") &&
        user.permissions?.includes("employee.create_department");

    useEffect(() => {
        (isSuperAdmin ? getUsers() : getEmployees())
            .then(setUsers)
            .catch(err => setError(err.message))
            .finally(() => setLoading(false));
    }, [isSuperAdmin]);

    const filteredUsers = users.filter((employee) => {
        const query = search.trim().toLowerCase();
        if (!query) return true;

        return [employee.name, employee.email, employee.designation]
            .some((value) => value?.toLowerCase().includes(query));
    });

    if (loading) {
        return <p className="py-20 text-center">Loading {isSuperAdmin ? "users" : "employees"}...</p>;
    }

    return (
        <div className="space-y-6">

            <div>
                <h1 className="text-3xl font-bold text-slate-100">
                    {isSuperAdmin ? "All Users" : "Employees"}
                </h1>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search by name, email, or designation"
                    aria-label="Search employees by name, email, or designation"
                    className="w-full max-w-sm rounded-lg border border-slate-600 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-900"
                />
                {canAddEmployee && (
                    <button
                        type="button"
                        onClick={() => navigate("/employees/add")}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                    >
                        <Plus size={18} />
                        Add Employee
                    </button>
                )}
            </div>

            {error && (
                <div className="rounded-lg bg-red-950 p-4 text-red-300">
                    {error}
                </div>
            )}

            <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-sm">

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">

                        <thead className="bg-slate-800 text-sm tracking-wide text-slate-400">
                            <tr>
                                <th className="px-6 py-4">Name</th>
                                <th className="px-6 py-4">Email</th>
                                <th className="px-6 py-4">Department</th>
                                <th className="px-6 py-4">Designation</th>
                                <th className="px-6 py-4">Manager</th>
                                <th className="px-6 py-4">Active</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-700">

                            {filteredUsers.map(user => (
                                <tr key={user.id} className="transition-colors hover:bg-slate-800/40">

                                    <td className="px-6 py-4 font-medium text-slate-100">
                                        <Link
                                            to={`/employees/${user.id}`}
                                            className="transition hover:text-blue-300 hover:underline"
                                        >
                                            {user.name}
                                        </Link>
                                    </td>

                                    <td className="px-6 py-4 text-slate-400">
                                        {user.email}
                                    </td>

                                    <td className="px-6 py-4 text-slate-400">
                                        {user.department || "—"}
                                    </td>

                                    <td className="px-6 py-4 text-slate-400">
                                        {user.designation || "—"}
                                    </td>

                                    <td className="px-6 py-4 text-slate-400">
                                        {getManagerDisplayName(user)}
                                    </td>

                                    <td className="px-6 py-4">
                                        <span
                                            className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                                                user.isActive
                                                    ? "bg-emerald-900/70 text-emerald-300"
                                                    : "bg-red-900/70 text-red-300"
                                            }`}
                                        >
                                            {user.isActive ? "Active" : "Inactive"}
                                        </span>
                                    </td>

                                </tr>
                            ))}

                            {filteredUsers.length === 0 && (
                                <tr>
                                    <td
                                        colSpan="6"
                                    className="px-6 py-12 text-center text-slate-400"
                                    >
                                        {search.trim()
                                            ? `No matching ${isSuperAdmin ? "users" : "employees"} found.`
                                            : isSuperAdmin
                                                ? "No users found."
                                                : "No employees added yet."}
                                    </td>
                                </tr>
                            )}

                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Users;