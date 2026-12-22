import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import CustomDropdown from "../components/CustomDropdown";
import RequiredMark from "../components/RequiredMark";
import {
    createAsset,
    getAssetById,
    updateAsset,
} from "../services/assetService";

const emptyForm = {
    name: "",
    type: "",
    serialNumber: "",
    purchaseDate: "",
};

const AddAsset = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const isEditing = Boolean(id);
    const [form, setForm] = useState(emptyForm);
    const [loadingAsset, setLoadingAsset] = useState(isEditing);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!id) {
            return;
        }

        const loadAsset = async () => {
            try {
                const response = await getAssetById(id);
                const asset = response.asset;
                setForm({
                    name: asset.name || "",
                    type: asset.type || "",
                    serialNumber: asset.serialNumber || asset.serial_number || "",
                    purchaseDate: (asset.purchaseDate || asset.purchase_date || "")
                        .toString()
                        .slice(0, 10),
                });
            } catch (requestError) {
                setError(requestError.message || "Failed to load asset");
            } finally {
                setLoadingAsset(false);
            }
        };

        loadAsset();
    }, [id]);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!form.type) {
            setError("Select an asset type.");
            return;
        }

        setSaving(true);
        setError("");

        try {
            const payload = {
                name: form.name.trim(),
                type: form.type.trim(),
                serialNumber: form.serialNumber.trim(),
                purchaseDate: form.purchaseDate || null,
            };
            if (isEditing) {
                await updateAsset(id, payload);
            } else {
                await createAsset(payload);
            }
            navigate("/assets");
        } catch (requestError) {
            setError(requestError.message || "Failed to save asset");
        } finally {
            setSaving(false);
        }
    };

    const inputClass =
        "w-full rounded-lg border border-slate-600 bg-slate-950 px-4 py-3 text-slate-100 placeholder:text-slate-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-900";

    if (loadingAsset) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center text-slate-400">
                Loading asset details...
            </div>
        );
    }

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
                <h1 className="text-3xl font-bold text-slate-100">
                    {isEditing ? "Edit Asset" : "Add Asset"}
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                    {isEditing
                        ? "Update the asset information below."
                        : "Enter the asset details. You can assign it after saving."}
                </p>
            </div>

            {error && (
                <div className="rounded-lg border border-red-800 bg-red-950 p-3 text-sm text-red-300">
                    {error}
                </div>
            )}

            <form
                onSubmit={handleSubmit}
                className="space-y-5 rounded-xl border border-slate-700 bg-slate-900 p-6"
            >
                <div>
                    <label htmlFor="asset-name" className="mb-2 block text-sm font-medium text-slate-300">
                        Asset Name <RequiredMark />
                    </label>
                    <input
                        id="asset-name"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        required
                        maxLength={100}
                        className={inputClass}
                        placeholder="Dell Latitude 5440"
                    />
                </div>

                <div>
                    <label className="mb-2 block text-sm font-medium text-slate-300">
                        Asset Type <RequiredMark />
                    </label>
                    <CustomDropdown
                        value={form.type}
                        onChange={(value) => handleChange({
                            target: { name: "type", value },
                        })}
                        placeholder="Select asset type"
                        options={[
                            { value: "Laptop", label: "Laptop" },
                            { value: "Monitor", label: "Monitor" },
                            { value: "Mouse", label: "Mouse" },
                            { value: "Keyboard", label: "Keyboard" },
                            { value: "Printer", label: "Printer" },
                            { value: "Other", label: "Other" },
                        ]}
                    />
                </div>

                <div>
                    <label htmlFor="asset-serial" className="mb-2 block text-sm font-medium text-slate-300">
                        Serial Number <RequiredMark />
                    </label>
                    <input
                        id="asset-serial"
                        name="serialNumber"
                        value={form.serialNumber}
                        onChange={handleChange}
                        required
                        maxLength={100}
                        className={inputClass}
                        placeholder="e.g. DL-001"
                    />
                </div>

                <div>
                    <label htmlFor="purchase-date" className="mb-2 block text-sm font-medium text-slate-300">
                        Purchase Date
                    </label>
                    <input
                        id="purchase-date"
                        type="date"
                        name="purchaseDate"
                        value={form.purchaseDate}
                        onChange={handleChange}
                        className={`${inputClass} [color-scheme:dark]`}
                    />
                </div>

                <div className="flex justify-start gap-3 pt-4">
                    <button
                        type="button"
                        onClick={() => navigate("/assets")}
                        className="rounded-lg border border-slate-600 px-5 py-3 text-slate-300 transition hover:bg-slate-800"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {saving ? "Saving..." : isEditing ? "Save Changes" : "Add Asset"}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default AddAsset;
