import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getDepartments } from "../services/departmentService";

const Departments = () => {
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    useEffect(() => {
        getDepartments()
            .then(setDepartments)
            .catch((err) => setLoadError(err.message))
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return <p className="py-20 text-center">Loading departments...</p>;
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-3xl font-bold text-slate-100">Departments</h1>
                <Link
                    to="/departments/add"
                    className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700"
                >
                    Add Department
                </Link>
            </div>

            {loadError && (
                <div className="rounded-lg bg-red-950 p-4 text-red-300">
                    {loadError}
                </div>
            )}

            <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-800 text-sm tracking-wide text-slate-400">
                            <tr>
                                <th className="px-6 py-4">Department</th>
                                <th className="px-6 py-4">Description</th>
                                <th className="px-6 py-4">Employees</th>
                                <th className="px-6 py-4">Managers</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700">
                            {departments.map((department) => (
                                <tr key={department.id} className="transition-colors hover:bg-slate-800/40">
                                    <td className="px-6 py-4 font-medium text-slate-100">
                                        {department.name}
                                    </td>
                                    <td className="px-6 py-4 text-slate-400">
                                        {department.description || "—"}
                                    </td>
                                    <td className="px-6 py-4">
                                        <Link
                                            to={`/departments/${department.id}/employees`}
                                            state={{ department }}
                                            className="text-blue-400 hover:text-blue-300"
                                        >
                                            View employees
                                        </Link>
                                    </td>
                                    <td className="px-6 py-4">
                                        <Link
                                            to={`/departments/${department.id}/managers`}
                                            state={{ department }}
                                            className="text-blue-400 hover:text-blue-300"
                                        >
                                            View managers
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                            {departments.length === 0 && (
                                <tr>
                                    <td colSpan="4" className="px-6 py-12 text-center text-slate-400">
                                        No departments found.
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

export default Departments;
