import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

const DepartmentMembersPage = ({ memberType, fetchMembers }) => {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const [department, setDepartment] = useState(location.state?.department || null);
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let isCurrentRequest = true;

        fetchMembers(id)
            .then((result) => {
                if (isCurrentRequest) {
                    setDepartment(result.department || location.state?.department);
                    setMembers(result[memberType]);
                }
            })
            .catch((err) => {
                if (isCurrentRequest) {
                    setError(err.message);
                }
            })
            .finally(() => {
                if (isCurrentRequest) {
                    setLoading(false);
                }
            });

        return () => {
            isCurrentRequest = false;
        };
    }, [fetchMembers, id, location.state, memberType]);

    const title = memberType === "employees" ? "Employees" : "Managers";

    return (
        <div className="space-y-6">
            <button
                type="button"
                onClick={() => navigate("/departments")}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-600 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
            >
                <ArrowLeft size={17} />
                Back to Departments
            </button>

            <h1 className="text-3xl font-bold text-slate-100">
                {title} in {department?.name || "Department"}
            </h1>

            {error && (
                <div className="rounded-lg bg-red-950 p-4 text-red-300">
                    {error}
                </div>
            )}

            {loading ? (
                <p className="py-16 text-center text-slate-400">
                    Loading {memberType}...
                </p>
            ) : !error ? (
                <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-800 text-xs uppercase text-slate-400">
                                <tr>
                                    <th className="px-6 py-4">Name</th>
                                    <th className="px-6 py-4">Email</th>
                                    <th className="px-6 py-4">Phone</th>
                                    <th className="px-6 py-4">Designation</th>
                                    <th className="px-6 py-4">Manager</th>
                                    <th className="px-6 py-4">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-700">
                                {members.map((member) => (
                                    <tr key={member.id} className="hover:bg-slate-800">
                                        <td className="px-6 py-4 font-medium text-slate-100">
                                            {member.name}
                                        </td>
                                        <td className="px-6 py-4 text-slate-400">
                                            {member.email}
                                        </td>
                                        <td className="px-6 py-4 text-slate-400">
                                            {member.phone || "—"}
                                        </td>
                                        <td className="px-6 py-4 text-slate-400">
                                            {member.designation || "—"}
                                        </td>
                                        <td className="px-6 py-4 text-slate-400">
                                            {member.managerName || "—"}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span
                                                className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                                                    member.isActive
                                                        ? "bg-emerald-900/70 text-emerald-300"
                                                        : "bg-red-900/70 text-red-300"
                                                }`}
                                            >
                                                {member.isActive ? "Active" : "Inactive"}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                                {members.length === 0 && (
                                    <tr>
                                        <td colSpan="6" className="px-6 py-12 text-center text-slate-400">
                                            No {memberType} found in this department.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : null}
        </div>
    );
};

export default DepartmentMembersPage;
