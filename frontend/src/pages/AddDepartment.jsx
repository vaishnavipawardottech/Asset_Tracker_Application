import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createDepartment } from "../services/departmentService";
import RequiredMark from "../components/RequiredMark";

const AddDepartment = () => {
    const navigate = useNavigate();
    const [form, setForm] = useState({ name: "", description: "" });
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (event) => {
        setForm((current) => ({
            ...current,
            [event.target.name]: event.target.value
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");

        try {
            await createDepartment(form);
            navigate("/departments", { replace: true });
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const inputClass =
        "w-full rounded-lg border border-slate-600 bg-slate-950 px-4 py-3 text-slate-100 placeholder-slate-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-900";

    return (
        <div className="w-full space-y-6">
            <button
                type="button"
                onClick={() => navigate("/departments")}
                className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
            >
                <ArrowLeft size={18} />
                Back to Departments
            </button>

            <div>
                <h1 className="text-3xl font-bold text-slate-100">Add Department</h1>
            </div>

            <form
                onSubmit={handleSubmit}
                className="max-w-3xl space-y-5 rounded-xl border border-slate-700 bg-slate-900 p-6"
            >
                {error && (
                    <div className="rounded-lg bg-red-950 p-3 text-sm text-red-300">
                        {error}
                    </div>
                )}

                <div>
                    <label htmlFor="departmentName" className="mb-2 block text-sm font-medium">
                        Department Name <RequiredMark />
                    </label>
                    <input
                        id="departmentName"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        required
                        className={inputClass}
                        placeholder="Enter department name"
                    />
                </div>

                <div>
                    <label htmlFor="departmentDescription" className="mb-2 block text-sm font-medium">
                        Description
                    </label>
                    <textarea
                        id="departmentDescription"
                        name="description"
                        value={form.description}
                        onChange={handleChange}
                        rows="4"
                        className={inputClass}
                        placeholder="Enter a brief description"
                    />
                </div>

                <div className="flex justify-start gap-3 pt-4">
                    <button
                        type="button"
                        onClick={() => navigate("/departments")}
                        className="rounded-lg border border-slate-600 px-5 py-3 text-sm font-medium text-slate-300 hover:bg-slate-800"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                        {saving ? "Saving..." : "Create Department"}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default AddDepartment;
