import React, { useCallback, useEffect, useState } from 'react';
import { UserRole } from '@pos/shared-types';
import { api } from '../api/axios';

interface StaffMember {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  provider?: string;
  isActive: boolean;
  createdAt: string;
}

interface StaffFormState {
  username: string;
  email: string;
  password: string;
  role: UserRole;
}

const INITIAL_FORM: StaffFormState = {
  username: '',
  email: '',
  password: '',
  role: UserRole.CASHIER,
};

const ROLE_OPTIONS: UserRole[] = [
  UserRole.CASHIER,
  UserRole.STOCK_KEEPER,
  UserRole.MANAGER,
  UserRole.ADMIN,
  UserRole.SUPER_ADMIN,
];

function getErrorMessage(err: unknown, fallback: string): string {
  if (typeof err === 'object' && err !== null) {
    const maybeAxios = err as {
      response?: { data?: { message?: string | string[] } };
      message?: string;
    };
    const msg = maybeAxios.response?.data?.message;
    if (Array.isArray(msg)) return msg.join(', ');
    if (typeof msg === 'string' && msg.trim()) return msg;
    if (typeof maybeAxios.message === 'string' && maybeAxios.message.trim()) {
      return maybeAxios.message;
    }
  }
  return fallback;
}

export const StaffManagementView: React.FC = () => {
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [form, setForm] = useState<StaffFormState>(INITIAL_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchStaff = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const { data } = await api.get<StaffMember[]>('/users');
      setStaffList(Array.isArray(data) ? data : []);
    } catch (err) {
      setErrorMsg(getErrorMessage(err, 'ဝန်ထမ်းစာရင်း ခေါ်ယူ၍ မရပါ။'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStaff();
  }, [fetchStaff]);

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditingId(null);
  };

  const handleEditClick = (member: StaffMember) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setEditingId(member.id);
    setForm({
      username: member.username,
      email: member.email,
      password: '',
      role: member.role,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedUsername = form.username.trim();
    const trimmedEmail = form.email.trim();

    if (!trimmedUsername) {
      setErrorMsg('Username ထည့်သွင်းပါ။');
      return;
    }

    if (!editingId && !trimmedEmail) {
      setErrorMsg('Email ထည့်သွင်းပါ။');
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        const payload: {
          username: string;
          email: string;
          role: UserRole;
          password?: string;
        } = {
          username: trimmedUsername,
          email: trimmedEmail,
          role: form.role,
        };
        if (form.password.trim()) {
          payload.password = form.password.trim();
        }
        await api.put(`/users/${editingId}`, payload);
        setSuccessMsg('ဝန်ထမ်းအချက်အလက် ပြင်ဆင်ပြီးပါပြီ။');
      } else {
        const payload: {
          username: string;
          email: string;
          role: UserRole;
          password?: string;
        } = {
          username: trimmedUsername,
          email: trimmedEmail,
          role: form.role,
        };
        if (form.password.trim()) {
          payload.password = form.password.trim();
        }
        await api.post('/users', payload);
        setSuccessMsg('ဝန်ထမ်းအသစ် ထည့်သွင်းပြီးပါပြီ။');
      }

      resetForm();
      await fetchStaff();
    } catch (err) {
      setErrorMsg(getErrorMessage(err, 'သိမ်းဆည်းရာတွင် အမှားရှိနေပါသည်။'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (member: StaffMember) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.put(`/users/${member.id}`, { isActive: !member.isActive });
      setSuccessMsg(
        !member.isActive ? 'အကောင့် ပြန်ဖွင့်ပြီးပါပြီ။' : 'အကောင့် ပိတ်ပြီးပါပြီ။',
      );
      await fetchStaff();
    } catch (err) {
      setErrorMsg(getErrorMessage(err, 'Status ပြောင်းရာတွင် အမှားရှိနေပါသည်။'));
    }
  };

  const handleDelete = async (member: StaffMember) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.delete(`/users/${member.id}`);
      if (editingId === member.id) {
        resetForm();
      }
      setSuccessMsg('ဝန်ထမ်းအကောင့် ဖျက်ပြီးပါပြီ။');
      await fetchStaff();
    } catch (err) {
      setErrorMsg(getErrorMessage(err, 'ဖျက်ရာတွင် အမှားရှိနေပါသည်။'));
    }
  };

  return (
    <div className="space-y-6 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">ဝန်ထမ်းစီမံခန့်ခွဲမှု (Staff Management)</h2>
        <button
          type="button"
          onClick={() => void fetchStaff()}
          disabled={loading}
          className="rounded border px-3 py-1.5 text-sm"
        >
          {loading ? 'ခေါ်ယူနေသည်...' : 'ပြန်လည်စစ်ဆေးရန်'}
        </button>
      </div>

      {errorMsg && (
        <div className="rounded border border-red-400 bg-red-50 px-4 py-2 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="rounded border border-green-400 bg-green-50 px-4 py-2 text-sm text-green-700">
          {successMsg}
        </div>
      )}

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="grid grid-cols-1 gap-4 rounded border p-4 md:grid-cols-5"
      >
        <div>
          <label className="mb-1 block text-sm font-medium">Username</label>
          <input
            type="text"
            required
            value={form.username}
            onChange={(e) => setForm((prev) => ({ ...prev, username: e.target.value }))}
            placeholder="ဥပမာ - mgmg"
            className="w-full rounded border px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Email</label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            placeholder="staff@example.com"
            className="w-full rounded border px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Password {editingId ? '(ပြောင်းမှသာ ထည့်ပါ)' : ''}
          </label>
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
            placeholder="အနည်းဆုံး ၆ လုံး"
            className="w-full rounded border px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Role</label>
          <select
            value={form.role}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, role: e.target.value as UserRole }))
            }
            className="w-full rounded border px-3 py-2 text-sm"
          >
            {ROLE_OPTIONS.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end gap-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {submitting ? 'သိမ်းနေသည်...' : editingId ? 'ပြင်ဆင်မည်' : 'ထည့်သွင်းမည်'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded border px-3 py-2 text-sm"
            >
              မလုပ်တော့ပါ
            </button>
          )}
        </div>
      </form>

      <div style={{ maxHeight: 'calc(100vh - 300px)' }}
        className=" overflow-auto rounded border">
        <table className="min-w-full text-left text-sm">
          <thead className="sticky top-0 z-10 border-b bg-gray-50">
            <tr>
              <th className="px-4 py-2">Username</th>
              <th className="px-4 py-2">Email</th>
              <th className="px-4 py-2">Role</th>
              <th className="px-4 py-2">အခြေအနေ</th>
              <th className="px-4 py-2">လုပ်ဆောင်ချက်</th>
            </tr>
          </thead>
          <tbody>
            {staffList.map((member) => (
              <tr key={member.id} className="border-b last:border-b-0">
                <td className="px-4 py-2 font-medium">{member.username}</td>
                <td className="px-4 py-2">{member.email}</td>
                <td className="px-4 py-2">{member.role}</td>
                <td className="px-4 py-2">
                  {member.isActive ? 'Active' : 'Inactive'}
                </td>
                <td className="flex gap-2 px-4 py-2">
                  <button
                    type="button"
                    onClick={() => handleEditClick(member)}
                    className="rounded border px-2.5 py-1 text-xs"
                  >
                    ပြင်ရန်
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleActive(member)}
                    className="rounded border px-2.5 py-1 text-xs"
                  >
                    {member.isActive ? 'ပိတ်ရန်' : 'ဖွင့်ရန်'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(member)}
                    className="rounded border border-red-300 px-2.5 py-1 text-xs text-red-600"
                  >
                    ဖျက်ရန်
                  </button>
                </td>
              </tr>
            ))}
            {!loading && staffList.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-gray-500">
                  ဝန်ထမ်းစာရင်း မရှိသေးပါ။
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};