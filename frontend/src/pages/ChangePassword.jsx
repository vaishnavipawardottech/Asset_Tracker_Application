import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound } from "lucide-react";

import {
    changeMyPassword,
    clearAuthSession,
} from "../services/authService";
import RequiredMark from "../components/RequiredMark";

const inputClass = "mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-4 py-3 text-base text-slate-100 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-900";

const ChangePassword = () => {
    const navigate = useNavigate();
    const [passwords, setPasswords] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
    });
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const updatePassword = async (event) => {
        event.preventDefault();
        setError("");

        if (passwords.newPassword !== passwords.confirmPassword) {
            setError("New password and confirmation do not match.");
            return;
        }

        setSaving(true);
        try {
            await changeMyPassword({
                currentPassword: passwords.currentPassword,
                newPassword: passwords.newPassword,
            });
            clearAuthSession();
            navigate("/login", { replace: true });
        } catch (requestError) {
            setError(requestError.message || "Failed to change password");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="max-w-3xl space-y-6">
            <header>
                <h1 className="text-3xl font-bold text-slate-100">Change Password</h1>
            </header>

            {error && (
                <div role="alert" className="rounded-lg border border-red-800 bg-red-950 p-4 text-sm text-red-300">
                    {error}
                </div>
            )}

            <form onSubmit={updatePassword} className="overflow-hidden rounded-xl border border-slate-700 bg-slate-900">
                <div className="flex items-center gap-3 border-b border-slate-700 p-6">
                    <KeyRound className="text-blue-400" size={20} />
                    <div>
                        <h2 className="text-lg font-semibold text-slate-100">Change password</h2>
                        <p className="mt-1 text-sm text-slate-400">
                            Use at least 8 characters for your new password.
                        </p>
                    </div>
                </div>
                <div className="space-y-4 p-6">
                    <PasswordInput
                        label="Current password"
                        value={passwords.currentPassword}
                        onChange={(value) => setPasswords((current) => ({ ...current, currentPassword: value }))}
                        autoComplete="current-password"
                    />
                    <PasswordInput
                        label="New password"
                        value={passwords.newPassword}
                        onChange={(value) => setPasswords((current) => ({ ...current, newPassword: value }))}
                        autoComplete="new-password"
                        minLength={8}
                    />
                    <PasswordInput
                        label="Confirm new password"
                        value={passwords.confirmPassword}
                        onChange={(value) => setPasswords((current) => ({ ...current, confirmPassword: value }))}
                        autoComplete="new-password"
                        minLength={8}
                    />
                    <div className="flex flex-wrap gap-3 pt-2">
                        <button
                            type="button"
                            onClick={() => navigate("/profile")}
                            className="rounded-lg border border-slate-600 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-800"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {saving ? "Updating..." : "Update Password"}
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
};

const PasswordInput = ({ label, value, onChange, autoComplete, minLength }) => (
    <label className="block w-full text-sm font-medium text-slate-300">
        {label} <RequiredMark />
        <input
            type="password"
            className={inputClass}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            autoComplete={autoComplete}
            minLength={minLength}
            required
            aria-required="true"
        />
    </label>
);

export default ChangePassword;
