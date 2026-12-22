import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getDepartments } from "../services/departmentService";
import RequiredMark from "./RequiredMark";

const RoleUserForm = ({ title, role, createUser }) => {
    const navigate = useNavigate();
    const needsDepartment = role !== "employee";
    const [form, setForm] = useState({
        name: "",
        email: "",
        phone: "",
        departmentId: "",
        designation: ""
    });
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        if (!needsDepartment) {
            return;
        }

        getDepartments()
            .then(setDepartments)
            .catch((err) => setError(err.message));
    }, [needsDepartment]);

    const handleChange = (event) => {
        setForm((current) => ({
            ...current,
            [event.target.name]: event.target.value
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setLoading(true);
        setError("");
        setSuccess("");

        try {
            const payload = {
                name: form.name,
                email: form.email,
                phone: form.phone,
                designation: form.designation,
                ...(needsDepartment && { departmentId: Number(form.departmentId) })
            };
            await createUser(payload);
            setSuccess(`${title} created successfully!`);
            setTimeout(() => navigate("/employees"), 800);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const inputClass =
        "w-full rounded-lg border border-slate-600 bg-slate-950 px-4 py-3 text-slate-100 placeholder-slate-500 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-900";

    return (
        <div className="w-full space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-slate-100">
                    Add {title}
                </h1>
            </div>

            <form onSubmit={handleSubmit} className="max-w-3xl space-y-5 rounded-xl border border-slate-700 bg-slate-900 p-6">
                {error && (
                    <div className="rounded-lg bg-red-950 p-3 text-sm text-red-300">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="rounded-lg bg-emerald-950 p-3 text-sm text-emerald-300">
                        {success}
                    </div>
                )}

                <div>
                    <label htmlFor="name" className="mb-2 block text-sm font-medium">
                        Name <RequiredMark />
                    </label>
                    <input
                        id="name"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        required
                        className={inputClass}
                        placeholder="Enter full name"
                    />
                </div>

                <div>
                    <label htmlFor="email" className="mb-2 block text-sm font-medium">
                        Email <RequiredMark />
                    </label>
                    <input
                        id="email"
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        required
                        className={inputClass}
                        placeholder="user@example.com"
                    />
                </div>

                <div>
                    <label htmlFor="phone" className="mb-2 block text-sm font-medium">
                        Phone
                    </label>
                    <input
                        id="phone"
                        type="text"
                        name="phone"
                        value={form.phone}
                        onChange={handleChange}
                        className={inputClass}
                        placeholder="Phone number"
                    />
                </div>

                {needsDepartment && (
                    <div>
                        <label htmlFor="departmentId" className="mb-2 block text-sm font-medium">
                            Department <RequiredMark />
                        </label>
                        <select
                            id="departmentId"
                            name="departmentId"
                            value={form.departmentId}
                            onChange={handleChange}
                            required
                            disabled={departments.length === 0}
                            className={inputClass}
                        >
                            <option value="">Select a department</option>
                            {departments.map((department) => (
                                <option key={department.id} value={department.id}>
                                    {department.name}
                                </option>
                            ))}
                        </select>
                    </div>
                )}

                <div>
                    <label htmlFor="designation" className="mb-2 block text-sm font-medium">
                        Designation
                    </label>
                    <input
                        id="designation"
                        type="text"
                        name="designation"
                        value={form.designation}
                        onChange={handleChange}
                        className={inputClass}
                        placeholder="Enter designation"
                    />
                </div>

                <div className="flex justify-start gap-3 pt-4">
                    <button
                        type="button"
                        onClick={() => navigate("/employees")}
                        className="rounded-lg border border-slate-600 px-5 py-3 text-sm font-medium text-slate-300 hover:bg-slate-800"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={loading || (needsDepartment && departments.length === 0)}
                        className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                        {loading ? "Saving..." : `Create ${title}`}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default RoleUserForm;
