import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

import CustomDropdown from "../components/CustomDropdown";
import RequiredMark from "../components/RequiredMark";
import { getAssets } from "../services/assetService";
import { getCurrentUser } from "../services/authService";
import { createRequest, getRequestees } from "../services/requestService";

const EMPTY_FORM = {
    subject: "",
    description: "",
    requestType: "ASSET_REQUEST",
    priority: "MEDIUM",
    requestedFor: "",
    requestedAssetType: "",
    assetId: "",
};

const INPUT_CLASS =
    "w-full rounded-lg border border-slate-600 bg-slate-950 px-4 py-3 text-slate-100 placeholder-slate-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-900";

const AddRequest = () => {
    const navigate = useNavigate();
    const user = getCurrentUser() || {};
    const roles = Array.isArray(user.roles) ? user.roles : [];
    const isSuperAdmin = roles.includes("SUPER_ADMIN");
    const isManager = !isSuperAdmin && roles.includes("MANAGER");
    const canSelectRequestedFor = isSuperAdmin || isManager;
    const canCreate = ["EMPLOYEE", "MANAGER", "IT_ADMIN", "SUPER_ADMIN"]
        .some((role) => roles.includes(role));
    const [form, setForm] = useState({
        ...EMPTY_FORM,
        requestedFor: String(user.id || ""),
    });
    const [assets, setAssets] = useState([]);
    const [assetsLoading, setAssetsLoading] = useState(true);
    const [assetError, setAssetError] = useState("");
    const [requestees, setRequestees] = useState([]);
    const [requesteesLoading, setRequesteesLoading] = useState(canSelectRequestedFor);
    const [requesteesError, setRequesteesError] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const maintenanceTargetId = Number(
        canSelectRequestedFor ? form.requestedFor : user.id
    );
    const maintenanceAssets = maintenanceTargetId
        ? assets.filter((asset) =>
            Number(asset.employeeId ?? asset.employee_id) === maintenanceTargetId
        )
        : [];

    useEffect(() => {
        let isCurrent = true;

        getAssets()
            .then((assetList) => {
                if (isCurrent) {
                    setAssets(Array.isArray(assetList) ? assetList : []);
                }
            })
            .catch((requestError) => {
                if (isCurrent) {
                    setAssetError(requestError.message || "Failed to load assets");
                }
            })
            .finally(() => {
                if (isCurrent) setAssetsLoading(false);
            });

        return () => {
            isCurrent = false;
        };
    }, []);

    useEffect(() => {
        if (!canSelectRequestedFor) return undefined;
        let isCurrent = true;

        getRequestees()
            .then((users) => {
                if (isCurrent) setRequestees(users);
            })
            .catch((requestError) => {
                if (isCurrent) {
                    setRequesteesError(requestError.message || "Failed to load users");
                }
            })
            .finally(() => {
                if (isCurrent) setRequesteesLoading(false);
            });

        return () => {
            isCurrent = false;
        };
    }, [canSelectRequestedFor]);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");

        const payload = {
            subject: form.subject.trim(),
            description: form.description.trim(),
            requestType: form.requestType,
            priority: form.priority,
        };
        if (canSelectRequestedFor) {
            payload.requestedFor = Number(form.requestedFor);
        }
        if (form.requestType === "ASSET_REQUEST") {
            payload.requestedAssetType = form.requestedAssetType.trim();
        } else {
            payload.assetId = Number(form.assetId);
        }

        try {
            await createRequest(payload);
            navigate("/requests");
        } catch (requestError) {
            setError(requestError.message || "Failed to create request");
        } finally {
            setSaving(false);
        }
    };

    if (!canCreate) {
        return (
            <div className="space-y-5">
                <h1 className="text-3xl font-bold text-slate-100">Create Request</h1>
                <p className="text-sm text-slate-400">
                    You do not have permission to create requests.
                </p>
                <button
                    type="button"
                    onClick={() => navigate("/requests")}
                    className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
                >
                    <ArrowLeft size={18} />
                    Back to Requests
                </button>
            </div>
        );
    }

    return (
        <div className="w-full space-y-6">
            <button
                type="button"
                onClick={() => navigate("/requests")}
                className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
            >
                <ArrowLeft size={18} />
                Back to Requests
            </button>

            <div>
                <h1 className="text-3xl font-bold text-slate-100">Create Request</h1>
                <p className="mt-1 text-sm text-slate-400">
                    Submit an asset or maintenance request for approval.
                </p>
            </div>

            <form onSubmit={handleSubmit} className="max-w-3xl space-y-5 rounded-xl border border-slate-700 bg-slate-900 p-6">
                {error && (
                    <div className="rounded-lg bg-red-950 p-3 text-sm text-red-300">
                        {error}
                    </div>
                )}

                {canSelectRequestedFor && (
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-300">
                            Requested for <RequiredMark />
                        </label>
                        <CustomDropdown
                            value={form.requestedFor}
                            onChange={(requestedFor) => setForm((current) => ({
                                ...current,
                                requestedFor,
                                assetId: "",
                            }))}
                            disabled={requesteesLoading || requestees.length === 0 || Boolean(requesteesError)}
                            placeholder={requesteesLoading ? "Loading users..." : "Select a user"}
                            options={requestees.map((requestedUser) => ({
                                value: String(requestedUser.id),
                                label: `${requestedUser.name}${Number(requestedUser.id) === Number(user.id) ? " (You)" : ""}${requestedUser.department ? ` · ${requestedUser.department}` : ""}`,
                            }))}
                        />
                        {requesteesError && (
                            <p className="mt-2 text-sm text-red-300">{requesteesError}</p>
                        )}
                        {!requesteesLoading && !requesteesError && requestees.length === 0 && (
                            <p className="mt-2 text-sm text-slate-400">
                                No active users are available.
                            </p>
                        )}
                    </div>
                )}

                <div>
                    <label htmlFor="request-subject" className="mb-2 block text-sm font-medium text-slate-300">
                        Subject <RequiredMark />
                    </label>
                    <input
                        id="request-subject"
                        name="subject"
                        value={form.subject}
                        onChange={handleChange}
                        required
                        className={INPUT_CLASS}
                        placeholder="Briefly describe your request"
                    />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-300">
                            Request type <RequiredMark />
                        </label>
                        <CustomDropdown
                            value={form.requestType}
                            onChange={(requestType) => setForm((current) => ({
                                ...current,
                                requestType,
                                requestedAssetType: "",
                                assetId: "",
                            }))}
                            options={[
                                { value: "ASSET_REQUEST", label: "Asset request" },
                                { value: "MAINTENANCE", label: "Maintenance" },
                            ]}
                        />
                    </div>
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-300">
                            Priority <RequiredMark />
                        </label>
                        <CustomDropdown
                            value={form.priority}
                            onChange={(priority) => setForm((current) => ({
                                ...current,
                                priority,
                            }))}
                            options={[
                                { value: "LOW", label: "Low" },
                                { value: "MEDIUM", label: "Medium" },
                                { value: "HIGH", label: "High" },
                                { value: "URGENT", label: "Urgent" },
                            ]}
                        />
                    </div>
                </div>

                {form.requestType === "ASSET_REQUEST" ? (
                    <div>
                        <label htmlFor="requested-asset-type" className="mb-2 block text-sm font-medium text-slate-300">
                            Requested asset <RequiredMark />
                        </label>
                        <input
                            id="requested-asset-type"
                            name="requestedAssetType"
                            value={form.requestedAssetType}
                            onChange={handleChange}
                            required
                            className={INPUT_CLASS}
                            placeholder="e.g. Laptop, Monitor"
                        />
                    </div>
                ) : (
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-300">
                            Asset to maintain <RequiredMark />
                        </label>
                        <CustomDropdown
                            value={form.assetId}
                            onChange={(assetId) => setForm((current) => ({
                                ...current,
                                assetId,
                            }))}
                            disabled={assetsLoading || Boolean(assetError) || maintenanceAssets.length === 0}
                            placeholder={assetsLoading ? "Loading assigned assets..." : "Select an asset"}
                            options={maintenanceAssets.map((asset) => ({
                                value: String(asset.id),
                                label: `${asset.name} (${asset.serialNumber || asset.serial_number || "No serial number"})`,
                            }))}
                        />
                        {assetError && (
                            <p className="mt-2 text-sm text-red-300">{assetError}</p>
                        )}
                        {!assetsLoading && !assetError && maintenanceAssets.length === 0 && (
                            <p className="mt-2 text-sm text-slate-400">
                                {canSelectRequestedFor
                                    ? "No assets are assigned to the selected user."
                                    : "No assets are assigned to you."}
                            </p>
                        )}
                    </div>
                )}

                <div>
                    <label htmlFor="request-description" className="mb-2 block text-sm font-medium text-slate-300">
                        Description
                    </label>
                    <textarea
                        id="request-description"
                        name="description"
                        value={form.description}
                        onChange={handleChange}
                        rows={4}
                        className={INPUT_CLASS}
                        placeholder="Add details to help process your request"
                    />
                </div>

                <div className="flex justify-start gap-3 pt-4">
                    <button
                        type="button"
                        onClick={() => navigate("/requests")}
                        className="rounded-lg border border-slate-600 px-5 py-3 text-sm font-medium text-slate-300 hover:bg-slate-800"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={saving || (form.requestType === "MAINTENANCE" &&
                            (assetsLoading || Boolean(assetError) ||
                                !maintenanceAssets.some((asset) => Number(asset.id) === Number(form.assetId)))) ||
                            (canSelectRequestedFor &&
                                (requesteesLoading || !form.requestedFor || Boolean(requesteesError)))}
                        className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                        {saving ? "Submitting..." : "Submit Request"}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default AddRequest;
