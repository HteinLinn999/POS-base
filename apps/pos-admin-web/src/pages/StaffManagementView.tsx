// apps/pos-admin-web/src/pages/StaffManagementView.tsx
import React, { useEffect, useState } from 'react';
import type { StaffUser } from '@pos/shared-types';
import { UserRole } from '@pos/shared-types';
import { api } from '../api/axios';

const ROLES: UserRole[] = [
    UserRole.ADMIN,
    UserRole.MANAGER,
    UserRole.STOCK_KEEPER,
    UserRole.CASHIER,
];

export const StaffManagementView: React.FC = () => {
    const [staffList, setStaffList] = useState<StaffUser[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [email, setEmail] = useState('');
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState<UserRole>(UserRole.CASHIER);
    const [editingId, setEditingId] = useState<string | null>(null);

    const fetchStaff = async () => {
        setLoading(true);
        setError(null);
        try {
            const { data } = await api.get<StaffUser[]>('/users');
            setStaffList(data);
        } catch (err: any) {
            setError(
                err.response?.data?.message || 'ဝန်ထမ်းစာရင်း ခေါ်ယူရာတွင် အမှားဖြစ်သွားပါသည်။',
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStaff();
    }, []);

    const resetForm = () => {
        setEditingId(null);
        setEmail('');
        setName('');
        setPassword('');
        setRole(UserRole.CASHIER);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        try {
            if (editingId) {
                const payload: Record<string, unknown> = { name, role };
                if (password.trim()) payload.password = password.trim();
                await api.put(`/users/${editingId}`, payload);
            } else {
                await api.post('/users', {
                    email: email.trim(),
                    name: name.trim() || undefined,
                    password: password.trim() || undefined,
                    role,
                });
            }
            resetForm();
            await fetchStaff();
        } catch (err: any) {
            setError(
                err.response?.data?.message || 'ဝန်ထမ်း အချက်အလက် သိမ်းဆည်းရာတွင် အမှားဖြစ်သွားပါသည်။',
            );
        }
    };

    const handleEdit = (user: StaffUser) => {
        setEditingId(user.id);
        setEmail(user.email);
        setName(user.name || '');
        setPassword('');
        setRole(user.role);
    };

    const handleDelete = async (id: string) => {
        setError(null);
        try {
            await api.delete(`/users/${id}`);
            await fetchStaff();
        } catch (err: any) {
            setError(
                err.response?.data?.message || 'ဝန်ထမ်း ဖျက်ရာတွင် အမှားဖြစ်သွားပါသည်။',
            );
        }
    };

    return (
        <div className="space-y-6 text-white">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold">Staff Management (ဝန်ထမ်းစီမံခန့်ခွဲမှု)</h2>
                    <p className="text-sm text-slate-400">
                        ဝန်ထမ်းအကောင့် ဖန်တီးခြင်း၊ Role ပြောင်းခြင်းနှင့် စီမံခန့်ခွဲခြင်း
                    </p>
                </div>
                <button
                    type="button"
                    onClick={fetchStaff}
                    className="px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm"
                >
                    Refresh
                </button>
            </div>

            {error && (
                <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 text-sm">
                    {error}
                </div>
            )}

            <form
                onSubmit={handleSubmit}
                className="grid grid-cols-1 md:grid-cols-5 gap-3 bg-slate-800 p-4 rounded-xl border border-slate-700"
            >
                <input
                    type="email"
                    required
                    disabled={Boolean(editingId)}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email *"
                    className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 disabled:opacity-60"
                />
                <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="အမည် (Name)"
                    className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700"
                />
                <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={editingId ? 'Password အသစ် (optional)' : 'Password *'}
                    required={!editingId}
                    className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700"
                />
                <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700"
                >
                    {ROLES.map((r) => (
                        <option key={r} value={r}>
                            {r}
                        </option>
                    ))}
                </select>
                <div className="flex gap-2">
                    <button
                        type="submit"
                        className="flex-1 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-medium"
                    >
                        {editingId ? 'Update' : 'Add Staff'}
                    </button>
                    {editingId && (
                        <button
                            type="button"
                            onClick={resetForm}
                            className="px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-600"
                        >
                            Cancel
                        </button>
                    )}
                </div>
            </form>

            <div className="overflow-x-auto bg-slate-800 rounded-xl border border-slate-700">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="border-b border-slate-700 text-slate-400 text-sm">
                            <th className="p-3">Email</th>
                            <th className="p-3">Name</th>
                            <th className="p-3">Role</th>
                            <th className="p-3">Provider</th>
                            <th className="p-3 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700/70 text-sm">
                        {loading ? (
                            <tr>
                                <td colSpan={5} className="p-4 text-center text-slate-400">
                                    Loading...
                                </td>
                            </tr>
                        ) : staffList.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="p-4 text-center text-slate-400">
                                    ဝန်ထမ်းစာရင်း မရှိသေးပါ။
                                </td>
                            </tr>
                        ) : (
                            staffList.map((user) => (
                                <tr key={user.id}>
                                    <td className="p-3">{user.email}</td>
                                    <td className="p-3">{user.name || '-'}</td>
                                    <td className="p-3 font-medium text-sky-400">{user.role}</td>
                                    <td className="p-3 text-slate-400">{user.provider}</td>
                                    <td className="p-3 text-right space-x-2">
                                        <button
                                            type="button"
                                            onClick={() => handleEdit(user)}
                                            className="px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-500"
                                        >
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(user.id)}
                                            className="px-3 py-1.5 rounded bg-rose-600 hover:bg-rose-500"
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};