import { useMemo, useState } from 'react';
import { PhoneCall, ClipboardCheck, ShieldAlert, Plus, Pencil, Power, Search, Trash2 } from 'lucide-react';
import { Button, Card, CardHeader, EmptyState, Input, Select, TableWrap, Td, Th } from '../components/ui';
import { DeleteConfirmDialog } from '../components/DeleteConfirmDialog';
import { PageHeader } from '../components/Sidebar';
import { useApp } from '../store/AppContext';
import { useAuth } from '../auth/AuthContext';
import type { StaffMember, StaffRole, StaffStatus } from '../types';

const ROLES: StaffRole[] = ['Attendance Tracker', 'Call Centre Operator', 'Administrator'];

function RoleBadge({ role }: { role: StaffRole }) {
  const map = {
    'Attendance Tracker': { icon: ClipboardCheck, cls: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/20' },
    'Call Centre Operator': { icon: PhoneCall, cls: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20' },
    'Administrator': { icon: ShieldAlert, cls: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/20' },
  } as const;
  const { icon: Icon, cls } = map[role];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>
      <Icon className="h-3.5 w-3.5" /> {role}
    </span>
  );
}

function AccountStatusBadge({ status }: { status: StaffStatus }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${status === 'active' ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20' : 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/20'}`}>
      {status === 'active' ? 'Active' : 'Inactive'}
    </span>
  );
}

function StaffFormModal({ existing, onClose }: { existing?: StaffMember; onClose: (saved: boolean) => void }) {
  const { addStaff, updateStaff, staff } = useApp();
  const [form, setForm] = useState({
    name: existing?.name ?? '',
    role: (existing?.role ?? 'Attendance Tracker') as StaffRole,
    email: existing?.email ?? '',
    phone: existing?.phone ?? '',
  });
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Partial<Record<'name' | 'role' | 'email' | 'phone' | 'password', string>>>({});
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Mirrors the Worker's rule: at least 10 characters with letters and digits.
  const passwordOk = (v: string) => v.length >= 10 && /[a-zA-Z]/.test(v) && /\d/.test(v);

  const submit = async () => {
    setSaveError('');
    const e: typeof errors = {};
    if (!form.name.trim()) e.name = 'Name is required.';
    if (!form.email.trim()) e.email = 'Email is required (this is the login).';
    else if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Enter a valid email address.';
    else if (staff.some((s) => s.email.toLowerCase() === form.email.trim().toLowerCase() && s.id !== existing?.id))
      e.email = 'Another account already uses this email.';
    if (!form.phone.trim()) e.phone = 'Phone is required.';
    if (!existing) {
      if (!password) e.password = 'Set a starting password for this account.';
      else if (!passwordOk(password)) e.password = 'At least 10 characters, with letters and digits.';
    }
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    setBusy(true);
    try {
      if (existing) {
        await updateStaff(existing.id, { name: form.name.trim(), role: form.role, email: form.email.trim(), phone: form.phone.trim() });
      } else {
        await addStaff(
          { ...form, name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), status: 'active' },
          password
        );
      }
      onClose(true);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save the account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50" onClick={() => onClose(false)} />
      <div className="relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">{existing ? 'Edit Staff Account' : 'Add Staff Account'}</h2>
        </div>
        <div className="overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name <span className="text-red-500">*</span></label>
              <Input value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="e.g. Laura Bennett" />
              {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Role <span className="text-red-500">*</span></label>
              <Select
                value={form.role}
                onChange={(v) => setForm({ ...form, role: v as StaffRole })}
                options={ROLES.map((r) => ({ value: r, label: r }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Phone <span className="text-red-500">*</span></label>
              <Input value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} placeholder="+1 (555) 000-0000" />
              {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600">Login Email <span className="text-red-500">*</span></label>
              <Input value={form.email} onChange={(v) => setForm({ ...form, email: v })} placeholder="name@academyflow.io" />
              {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
            </div>
            {!existing && (
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-600">Set Password <span className="text-red-500">*</span></label>
                <Input
                  type="password"
                  value={password}
                  onChange={setPassword}
                  placeholder="At least 10 characters, letters and digits"
                />
                {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
                <p className="mt-1 text-xs text-slate-400">
                  This is the password the new staff member uses to sign in with the email above. It is stored only as a secure hash and is never shown again.
                </p>
              </div>
            )}
          </div>
          {saveError && <p className="mt-3 text-xs text-red-600">{saveError}</p>}
          <div className="mt-6 flex justify-end gap-3">
            <Button variant="secondary" onClick={() => onClose(false)}>Cancel</Button>
            <Button onClick={() => void submit()} disabled={busy}>{busy ? 'Saving…' : existing ? 'Save Changes' : 'Add Account'}</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function StaffPage() {
  const { staff, setStaffStatus, deleteStaffMember } = useApp();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<{ kind: 'add' } | { kind: 'edit'; member: StaffMember } | { kind: 'delete'; member: StaffMember } | null>(null);
  const [toast, setToast] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter((s) => !q || `${s.name} ${s.email} ${s.role}`.toLowerCase().includes(q));
  }, [staff, search]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Management"
        subtitle="Team members, roles and login accounts."
        action={
          <Button onClick={() => setModal({ kind: 'add' })}>
            <Plus className="h-4 w-4" /> Add Staff Account
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <ClipboardCheck className="h-5 w-5 text-blue-600" />
            <h3 className="text-sm font-semibold text-slate-900">Attendance Tracker</h3>
          </div>
          <p className="mt-2 text-sm text-slate-500">Marks students present or absent, then verifies absence candidates from the classroom.</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <PhoneCall className="h-5 w-5 text-amber-600" />
            <h3 className="text-sm font-semibold text-slate-900">Call Centre Operator</h3>
          </div>
          <p className="mt-2 text-sm text-slate-500">Contacts parents of students with verified absences.</p>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Team Directory"
          subtitle={`${staff.length} staff members`}
          action={
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, or role..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          }
        />
        {filtered.length === 0 ? (
          <EmptyState title="No staff found" description="Try a different search term." />
        ) : (
          <TableWrap>
            <thead className="bg-slate-50">
              <tr>
                <Th>Name</Th>
                <Th>Role</Th>
                <Th>Email (login)</Th>
                <Th>Phone</Th>
                <Th>Account</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <Td className="font-medium text-slate-900">
                    {s.name}
                    {user?.id === s.id && <span className="ml-2 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">You</span>}
                  </Td>
                  <Td><RoleBadge role={s.role} /></Td>
                  <Td className="text-slate-600">{s.email}</Td>
                  <Td className="font-mono text-xs">{s.phone}</Td>
                  <Td><AccountStatusBadge status={s.status} /></Td>
                  <Td>
                    <div className="flex justify-end gap-1.5">
                      <Button size="sm" variant="ghost" onClick={() => setModal({ kind: 'edit', member: s })} aria-label={`Edit ${s.name}`}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        disabled={user?.id === s.id}
                        onClick={() => setModal({ kind: 'delete', member: s })}
                        aria-label={`Delete ${s.name}`}
                      >
                        <Trash2 className="h-4 w-4" /> Delete
                      </Button>
                      <Button
                        size="sm"
                        variant={s.status === 'active' ? 'secondary' : 'success'}
                        onClick={() => {
                          setStaffStatus(s.id, s.status === 'active' ? 'on-leave' : 'active');
                          showToast(s.status === 'active' ? `${s.name}'s account deactivated — they can no longer sign in.` : `${s.name}'s account reactivated.`);
                        }}
                        aria-label={s.status === 'active' ? `Deactivate ${s.name}` : `Reactivate ${s.name}`}
                      >
                        <Power className="h-3.5 w-3.5" /> {s.status === 'active' ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Card>

      {modal?.kind === 'add' && (
        <StaffFormModal onClose={(saved) => { setModal(null); if (saved) showToast('Staff account created. Share the password you set so they can sign in.'); }} />
      )}
      {modal?.kind === 'edit' && (
        <StaffFormModal existing={modal.member} onClose={(saved) => { setModal(null); if (saved) showToast('Staff account updated.'); }} />
      )}
      {modal?.kind === 'delete' && (() => {
        const m = modal.member;
        const warnings = [
          'Attendance marks, submitted sessions, verifications and payment verifications recorded by this person are kept — their name is cleared from those entries.',
          'Their login access ends permanently and cannot be restored.',
        ];
        if (m.role === 'Administrator') {
          warnings.push('If this is the only Administrator account, deletion is blocked until another Administrator exists.');
        }
        return (
          <DeleteConfirmDialog
            recordName={`staff account "${m.name}" (${m.email})`}
            description="This permanently removes the account from the database. Historical records the person worked on are preserved."
            warnings={warnings}
            onConfirm={() => deleteStaffMember(m.id)}
            onClose={(deleted) => {
              setModal(null);
              if (deleted) showToast(`${m.name}'s account was permanently deleted.`);
            }}
          />
        );
      })()}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
