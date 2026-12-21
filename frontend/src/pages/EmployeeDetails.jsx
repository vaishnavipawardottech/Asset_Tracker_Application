import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { getEmployeeWithAssets } from "../services/employeeService";
import { getRequests } from "../services/requestService";
import StatusBadge from "../components/StatusBadge";

const REQUEST_STATUS_STYLES = {
    PENDING_APPROVAL: "bg-amber-900/70 text-amber-300",
    APPROVED: "bg-blue-900/70 text-blue-300",
    REJECTED: "bg-red-900/70 text-red-300",
    IN_PROGRESS: "bg-violet-900/70 text-violet-300",
    COMPLETED: "bg-emerald-900/70 text-emerald-300",
    CANCELLED: "bg-slate-800 text-slate-300",
};

const formatDate = (date) => date
    ? new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    })
    : "—";

const EmployeeDetails = () => {
    const { id } = useParams();

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let isCurrent = true;

        const loadEmployeeDetails = async () => {
            try {
                const employeeData = await getEmployeeWithAssets(id);
                let employeeRequests = employeeData.requests;

                if (!Array.isArray(employeeRequests)) {
                    const requests = await getRequests();
                    employeeRequests = requests.filter(
                        (request) => Number(request.requestedBy) === Number(id)
                    );
                }

                if (isCurrent) {
                    setData({
                        ...employeeData,
                        assets: Array.isArray(employeeData.assets) ? employeeData.assets : [],
                        requests: employeeRequests,
                    });
                    setError("");
                }
            } catch (requestError) {
                if (isCurrent) {
                    setError(requestError.message || "Failed to load employee details");
                }
            } finally {
                if (isCurrent) setLoading(false);
            }
        };

        loadEmployeeDetails();
        return () => {
            isCurrent = false;
        };
    }, [id]);

    if (loading) {
        return <p className="py-20 text-center">Loading employee...</p>;
    }

    if (error) {
        return (
            <div className="rounded-lg border border-red-800 bg-red-950 p-4 text-sm text-red-300">
                {error}
            </div>
        );
    }

    return (
        <div className="space-y-6">

            <Link
                to="/employees"
                className="mb-4 inline-flex items-center gap-3 text-lg font-medium text-blue-500 hover:text-blue-400"
            >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-600 text-slate-300 transition hover:bg-slate-800">
                    <ArrowLeft size={18} />
                </span>
                Employees
            </Link>

            <div className="rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-sm">

                <h1 className="text-2xl font-bold text-slate-100">
                    {data.employee.name}
                </h1>

                <p className="mt-2 text-slate-400">
                    {data.employee.email}
                </p>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                        <p className="text-xs text-slate-400">Phone</p>
                        <p className="mt-1 font-medium">
                            {data.employee.phone || "—"}
                        </p>
                    </div>

                    <div>
                        <p className="text-xs text-slate-400">Department</p>
                        <p className="mt-1 font-medium">
                            {data.employee.department || "—"}
                        </p>
                    </div>

                    <div>
                        <p className="text-xs text-slate-400">Designation</p>
                        <p className="mt-1 font-medium">
                            {data.employee.designation || "—"}
                        </p>
                    </div>
                </div>
            </div>

            <div className="rounded-xl border border-slate-700 bg-slate-900 shadow-sm">

                <div className="border-b border-slate-700 p-5">
                    <h2 className="text-lg font-semibold">
                        Assigned Assets ({data.assetCount})
                    </h2>
                </div>

                {data.assets.length === 0 ? (
                    <p className="px-6 py-10 text-center text-slate-400">
                        No assets assigned to this employee.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">

                            <thead className="bg-slate-800 text-sm text-slate-400">
                                <tr>
                                    <th className="px-6 py-4">Asset</th>
                                    <th className="px-6 py-4">Type</th>
                                    <th className="px-6 py-4">Serial Number</th>
                                    <th className="px-6 py-4">Status</th>
                                    <th className="px-6 py-4">Purchase Date</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-700">
                                {data.assets.map(asset => (
                                    <tr key={asset.id}>
                                        <td className="px-6 py-4 font-medium">
                                            {asset.name || asset.asset_name || "—"}
                                        </td>

                                        <td className="px-6 py-4">
                                            {asset.type || asset.asset_type || "—"}
                                        </td>

                                        <td className="px-6 py-4">
                                            {asset.serial_number || "—"}
                                        </td>

                                        <td className="px-6 py-4">
                                            <StatusBadge status={asset.status} />
                                        </td>

                                        <td className="px-6 py-4">
                                            {asset.purchase_date
                                                ? formatDate(asset.purchase_date)
                                                : "—"}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-sm">
                <div className="border-b border-slate-700 p-5">
                    <h2 className="text-lg font-semibold text-slate-100">
                        Requests created ({data.requests.length})
                    </h2>
                </div>

                {data.requests.length === 0 ? (
                    <p className="px-6 py-10 text-center text-slate-400">
                        This employee has not created any requests.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-max text-left text-sm">
                            <thead className="bg-slate-800 text-sm text-slate-400">
                                <tr>
                                    <th className="px-6 py-4">Request</th>
                                    <th className="px-6 py-4">Subject</th>
                                    <th className="px-6 py-4">Type</th>
                                    <th className="px-6 py-4">Asset</th>
                                    <th className="px-6 py-4">Status</th>
                                    <th className="px-6 py-4">Priority</th>
                                    <th className="px-6 py-4">Created</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-700">
                                {data.requests.map((request) => {
                                    const status = request.status?.toUpperCase()
                                        .replaceAll(" ", "_");

                                    return (
                                        <tr key={request.id} className="hover:bg-slate-800/70">
                                            <td className="whitespace-nowrap px-6 py-4 font-medium">
                                                <Link
                                                    to={`/requests/${request.id}`}
                                                    className="text-blue-300 transition hover:text-blue-200 hover:underline"
                                                >
                                                    {request.requestNumber || "—"}
                                                </Link>
                                            </td>
                                            <td className="max-w-xs px-6 py-4 text-slate-100">
                                                {request.subject || "—"}
                                            </td>
                                            <td className="whitespace-nowrap px-6 py-4 text-slate-400">
                                                {request.requestType?.replaceAll("_", " ") || "—"}
                                            </td>
                                            <td className="whitespace-nowrap px-6 py-4 text-slate-400">
                                                {request.assetName || request.requestedAssetType || "—"}
                                            </td>
                                            <td className="whitespace-nowrap px-6 py-4">
                                                <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                                                    REQUEST_STATUS_STYLES[status] ||
                                                    "bg-slate-800 text-slate-300"
                                                }`}>
                                                    {status?.replaceAll("_", " ") || "Unknown"}
                                                </span>
                                            </td>
                                            <td className="whitespace-nowrap px-6 py-4 text-slate-400">
                                                {request.priority || "—"}
                                            </td>
                                            <td className="whitespace-nowrap px-6 py-4 text-slate-400">
                                                {formatDate(request.createdAt)}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default EmployeeDetails;