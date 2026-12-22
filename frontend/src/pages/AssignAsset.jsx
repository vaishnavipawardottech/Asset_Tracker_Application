import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, UserRoundPlus } from "lucide-react";

import CustomDropdown from "../components/CustomDropdown";
import RequiredMark from "../components/RequiredMark";
import StatusBadge from "../components/StatusBadge";
import { assignAsset, getAssetById } from "../services/assetService";
import { getEmployees } from "../services/employeeService";

const AssignAsset = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const [asset, setAsset] = useState(null);
    const [employees, setEmployees] = useState([]);
    const [employeeId, setEmployeeId] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadAssignmentOptions = async () => {
            try {
                const [assetResponse, employeesResponse] = await Promise.all([
                    getAssetById(id),
                    getEmployees(),
                ]);
                setAsset(assetResponse.asset);
                setEmployees(
                    (Array.isArray(employeesResponse) ? employeesResponse : [])
                        .filter((employee) => employee.isActive !== false)
                );
            } catch (requestError) {
                setError(requestError.message || "Failed to load assignment details");
            } finally {
                setLoading(false);
            }
        };

        loadAssignmentOptions();
    }, [id]);

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!employeeId) {
            setError("Select an employee to assign this asset.");
            return;
        }

        try {
            setSaving(true);
            setError("");
            await assignAsset(id, Number(employeeId));
            navigate("/assets");
        } catch (requestError) {
            setError(requestError.message || "Failed to assign asset");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center text-slate-400">
                Loading assignment details...
            </div>
        );
    }

    const canAssign = asset?.status === "AVAILABLE";

    return (
        <div className="max-w-3xl space-y-6">
            <button
                type="button"
                onClick={() => navigate("/assets")}
                className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
            >
                <ArrowLeft size={18} />
                Back to Assets
            </button>

            <div>
                <h1 className="text-3xl font-bold text-slate-100">Assign Asset</h1>
                <p className="mt-1 text-sm text-slate-400">
                    Choose the employee who will receive this asset.
                </p>
            </div>

            {error && (
                <div className="rounded-lg border border-red-800 bg-red-950 p-3 text-sm text-red-300">
                    {error}
                </div>
            )}

            {asset && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-700 bg-slate-900 p-5">
                    <div>
                        <p className="font-semibold text-slate-100">{asset.name}</p>
                        <p className="mt-1 text-sm text-slate-400">
                            {asset.type} · {asset.serialNumber || asset.serial_number}
                        </p>
                    </div>
                    <StatusBadge status={asset.status} />
                </div>
            )}

            {!canAssign ? (
                <div className="rounded-xl border border-amber-800 bg-amber-950/50 p-5 text-sm text-amber-200">
                    Only an available asset can be assigned. Its current status is{" "}
                    <strong>{asset?.status?.replaceAll("_", " ") || "unknown"}</strong>.
                </div>
            ) : (
                <form
                    onSubmit={handleSubmit}
                    className="space-y-5 rounded-xl border border-slate-700 bg-slate-900 p-6"
                >
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-300">
                            Employee <RequiredMark />
                        </label>
                        <CustomDropdown
                            value={employeeId}
                            onChange={setEmployeeId}
                            placeholder="Select an employee"
                            options={employees.map((employee) => ({
                                value: String(employee.id),
                                label: `${employee.name} (${employee.email})`,
                            }))}
                        />
                        {employees.length === 0 && (
                            <p className="mt-2 text-sm text-slate-400">
                                There are no active employees available to assign.
                            </p>
                        )}
                    </div>
                    <div className="flex justify-start gap-3 border-t border-slate-700 pt-5">
                        <button
                            type="button"
                            onClick={() => navigate("/assets")}
                            className="rounded-lg border border-slate-600 px-5 py-3 text-slate-300 transition hover:bg-slate-800"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={saving || !employeeId || employees.length === 0}
                            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <UserRoundPlus size={18} />
                            {saving ? "Assigning..." : "Assign Asset"}
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
};

export default AssignAsset;
