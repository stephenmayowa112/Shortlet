"use client";

import React, { useState, useEffect } from "react";
import { UserCog, RefreshCw, Shield, Mail } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";

interface User {
  uid: string;
  email: string;
  displayName: string;
  role: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface UserRoleManagementProps {
  sessionToken?: string;
}

export function UserRoleManagement({ sessionToken }: UserRoleManagementProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [searchEmail, setSearchEmail] = useState("");
  const [selectedRole, setSelectedRole] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const availableRoles = [
    { value: "guest", label: "Guest" },
    { value: "customer", label: "Customer" },
    { value: "partner", label: "Partner" },
    { value: "agent", label: "Agent" },
    { value: "property_owner", label: "Property Owner" },
    { value: "property_manager", label: "Property Manager" },
    { value: "operational_admin", label: "Operational Admin" },
    { value: "admin", label: "Admin" },
    { value: "super_admin", label: "Super Admin" },
  ];

  const loadUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      // In a real app, you'd fetch from an API endpoint
      // For now, we'll use localStorage or show a message
      setUsers([]);
      setLoading(false);
    } catch (err) {
      setError("Failed to load users");
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleUpdateRole = async (userEmail: string, newRole: string) => {
    setUpdating(userEmail);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/admin/users/update-role", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userEmail,
          newRole,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to update user role");
      }

      setSuccess(`Successfully updated ${userEmail} to ${newRole}`);
      
      // Update local state
      setUsers((prev) =>
        prev.map((u) =>
          u.email === userEmail
            ? { ...u, role: newRole, updatedAt: data.user.updatedAt }
            : u
        )
      );

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update role");
    } finally {
      setUpdating(null);
    }
  };

  const filteredUsers = users.filter((user) =>
    user.email.toLowerCase().includes(searchEmail.toLowerCase()) ||
    user.displayName.toLowerCase().includes(searchEmail.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <GlassCard variant="3d" className="p-6 space-y-4 glass-glow">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-bold text-[#111318] flex items-center gap-2">
              <UserCog className="w-5 h-5 text-[#9A6B32]" />
              User Role Management
            </h3>
            <p className="text-xs text-stone-600 mt-1">
              Update user roles to grant access to partner and admin portals
            </p>
          </div>
          <button
            type="button"
            onClick={loadUsers}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-white border border-stone-300 text-[#111318] hover:bg-stone-50 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {/* Quick Action: Update Role by Email */}
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
            <Shield className="w-4 h-4" />
            Quick Role Update
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label htmlFor="user-email" className="block text-xs font-medium text-stone-700 mb-1">
                User Email
              </label>
              <input
                id="user-email"
                type="email"
                value={searchEmail}
                onChange={(e) => setSearchEmail(e.target.value)}
                placeholder="user@example.com"
                className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg focus:ring-2 focus:ring-[#9A6B32] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="new-role" className="block text-xs font-medium text-stone-700 mb-1">
                New Role
              </label>
              <select
                id="new-role"
                value={selectedRole[searchEmail] || ""}
                onChange={(e) =>
                  setSelectedRole((prev) => ({ ...prev, [searchEmail]: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-lg focus:ring-2 focus:ring-[#9A6B32] focus:outline-none"
              >
                <option value="">Select role...</option>
                {availableRoles.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (searchEmail && selectedRole[searchEmail]) {
                handleUpdateRole(searchEmail, selectedRole[searchEmail]);
              }
            }}
            disabled={!searchEmail || !selectedRole[searchEmail] || updating === searchEmail}
            className="w-full px-4 py-2 text-sm font-semibold rounded-lg bg-[#111318] text-white hover:bg-stone-800 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {updating === searchEmail ? "Updating..." : "Update Role"}
          </button>
        </div>

        {/* Success/Error Messages */}
        {success && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-800">
            {success}
          </div>
        )}
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Instructions */}
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-2">
          <h4 className="text-sm font-semibold text-blue-900">How to Use:</h4>
          <ol className="text-xs text-blue-800 space-y-1 list-decimal list-inside">
            <li>Enter the email address of the user you want to update (e.g., roshementorshp@gmail.com)</li>
            <li>Select the role you want to assign:
              <ul className="ml-6 mt-1 space-y-0.5 list-disc list-inside">
                <li><strong>Partner</strong> - Access to Partner Portal for listing management</li>
                <li><strong>Admin</strong> - Access to Admin Portal for operations</li>
                <li><strong>Super Admin</strong> - Full system access</li>
                <li><strong>Customer</strong> - Standard user account (default)</li>
              </ul>
            </li>
            <li>Click "Update Role" to apply the change</li>
            <li>The user can now access their assigned portal after signing in again</li>
          </ol>
        </div>
      </GlassCard>

      {/* User List (if implemented) */}
      {filteredUsers.length > 0 && (
        <GlassCard variant="widget" className="p-5 space-y-3">
          <h4 className="font-display text-base font-bold text-[#111318]">
            All Users ({filteredUsers.length})
          </h4>
          <div className="divide-y divide-stone-100 border border-stone-200 rounded-lg">
            {filteredUsers.map((user) => (
              <div
                key={user.uid}
                className="p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex-1 min-w-[200px]">
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-stone-400" />
                    <p className="text-sm font-semibold text-[#111318]">
                      {user.displayName}
                    </p>
                  </div>
                  <p className="text-xs text-stone-600 mt-0.5">{user.email}</p>
                  <p className="text-xs text-stone-500 mt-1">
                    Current Role:{" "}
                    <span className="font-semibold text-[#9A6B32] capitalize">
                      {user.role.replace(/_/g, " ")}
                    </span>
                    {" · "}
                    Status:{" "}
                    <span
                      className={`font-semibold ${
                        user.status === "active" ? "text-emerald-700" : "text-rose-700"
                      }`}
                    >
                      {user.status}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={selectedRole[user.email] || user.role}
                    onChange={(e) =>
                      setSelectedRole((prev) => ({ ...prev, [user.email]: e.target.value }))
                    }
                    disabled={updating === user.email}
                    className="px-2 py-1.5 text-xs bg-white border border-stone-300 rounded-lg disabled:opacity-50"
                  >
                    {availableRoles.map((role) => (
                      <option key={role.value} value={role.value}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateRole(
                        user.email,
                        selectedRole[user.email] || user.role
                      )
                    }
                    disabled={
                      updating === user.email ||
                      !selectedRole[user.email] ||
                      selectedRole[user.email] === user.role
                    }
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#111318] text-white hover:bg-stone-800 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {updating === user.email ? "Updating..." : "Update"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  );
}

export default UserRoleManagement;
