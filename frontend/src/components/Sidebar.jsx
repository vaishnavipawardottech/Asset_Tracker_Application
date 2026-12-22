import { NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";

import {
    LayoutDashboard,
    Users,
    Laptop,
    ChevronDown,
    ChevronRight,
    LogOut,
    Package,
    Building2,
    KeyRound,
    Inbox,
} from "lucide-react";
import { getCurrentUser } from "../services/authService";

const Sidebar = () => {
    const navigate = useNavigate();
    const [expandedMenus, setExpandedMenus] = useState({
        "User Management": true
    });

    const user = getCurrentUser() || {};
    const roles = Array.isArray(user.roles) ? user.roles : [];

    let roleTitle = "Employee";
    let menuItems = [];

    if (roles.includes("SUPER_ADMIN")) {
        roleTitle = "Super Admin";
        menuItems = [
            { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
            {
                label: "User Management",
                icon: Users,
                expandable: true,
                subItems: [
                    { label: "All Users", to: "/employees" },
                    { label: "Add Manager", to: "/users/add-manager" },
                    { label: "Add IT Admin", to: "/users/add-it-admin" },
                ],
            },
            { label: "Departments", to: "/departments", icon: Building2 },
            // { label: "Roles & Permissions", icon: KeyRound },
            { label: "Asset Management", to: "/assets", icon: Laptop },
            { label: "Requests", to: "/requests", icon: Inbox },
        ];
    } else if (roles.includes("MANAGER")) {
        roleTitle = "Manager";
        menuItems = [
            { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
            { label: "Employees", to: "/employees", icon: Users },
            { label: "Requests", to: "/requests", icon: Inbox },
            { label: "Assets", to: "/assets", icon: Laptop },
        ];
    } else if (roles.includes("IT_ADMIN")) {
        roleTitle = "IT Admin";
        menuItems = [
            { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
            { label: "Asset Management", to: "/assets", icon: Laptop },
            { label: "Requests", to: "/requests", icon: Inbox },
        ];
    } else if (roles.includes("EMPLOYEE")) {
        roleTitle = "Employee";
        menuItems = [
            { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
            { label: "My Assets", to: "/assets", icon: Laptop },
            { label: "Requests", to: "/requests", icon: Inbox },
        ];
    }

    const linkClass = ({ isActive }) =>
        `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
            isActive
                ? "bg-blue-600 text-white"
                : "text-slate-300 hover:bg-slate-800 hover:text-white"
        }`;

    const logout = () => {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("user");
        localStorage.removeItem("accountType");

        navigate("/login", { replace: true });
    };

    return (
        <aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r border-slate-700 bg-slate-900 text-white">

            <div className="flex h-16 items-center gap-3 border-b border-slate-800 px-6">
                <Package className="text-blue-400" size={26} />

                <h1 className="text-lg font-bold">
                    Asset Tracker
                </h1>
            </div>

            <nav className="flex-1 space-y-2 overflow-y-auto p-4">
                {menuItems.map((item) => {
                    const Icon = item.icon;

                    if (item.expandable) {
                        const isExpanded = Boolean(expandedMenus[item.label]);
                        return (
                            <div key={item.label}>
                                <button
                                    type="button"
                                    onClick={() => setExpandedMenus((menus) => ({
                                        ...menus,
                                        [item.label]: !menus[item.label]
                                    }))}
                                    className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm text-slate-300 transition hover:bg-slate-800 hover:text-white"
                                >
                                    <span className="flex items-center gap-3">
                                        <Icon size={19} />
                                        {item.label}
                                    </span>
                                    {isExpanded
                                        ? <ChevronDown size={17} />
                                        : <ChevronRight size={17} />}
                                </button>

                                {isExpanded && (
                                    <div className="ml-5 mt-1 space-y-1 border-l border-slate-700 pl-3">
                                        {item.subItems.map((subItem) => (
                                            <NavLink
                                                key={subItem.label}
                                                to={subItem.to}
                                                className={({ isActive }) =>
                                                    `block rounded-lg px-3 py-2 text-sm transition ${
                                                        isActive
                                                            ? "bg-slate-700 text-white"
                                                            : "text-slate-400 hover:bg-slate-800 hover:text-white"
                                                    }`
                                                }
                                            >
                                                {subItem.label}
                                            </NavLink>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    }

                    if (!item.to) {
                        return (
                            <div
                                key={item.label}
                                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-300"
                            >
                                <Icon size={19} />
                                {item.label}
                            </div>
                        );
                    }

                    return (
                        <NavLink
                            key={item.label}
                            to={item.to}
                            end={item.to === "/dashboard"}
                            className={linkClass}
                        >
                            <Icon size={19} />
                            {item.label}
                        </NavLink>
                    );
                })}
            </nav>

            <div className="border-t border-slate-800 p-4">

                <button
                    type="button"
                    onClick={() => navigate("/profile")}
                    aria-label="View profile"
                    className="mb-4 -mx-2 flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 font-semibold">
                        {(user.email || "U")[0].toUpperCase()}
                    </div>

                    <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                            {user.email || "User"}
                        </p>

                        <p className="text-xs text-slate-400">
                            {roleTitle}
                        </p>
                    </div>
                </button>

                <button
                    onClick={logout}
                    className="flex w-full items-center gap-3 rounded-lg bg-red-500/10 px-3 py-2.5 text-sm text-red-400 transition-colors hover:bg-red-500/20"
                >
                    <LogOut size={18} />
                    Logout
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;