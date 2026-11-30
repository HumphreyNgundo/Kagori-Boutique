"use client";

import { Fragment, useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, Check, KeyRound, Loader2, Pencil, Save, UserPlus, X } from "lucide-react";
import {
  changeOwnPasswordAction,
  createStaffAction,
  setStaffPasswordAction,
  updateOwnProfileAction,
  updateStaffAction,
} from "@/lib/actions/admin";
import { IDLE, type ActionState } from "@/lib/actions/state";

export interface RoleOption {
  value: string;
  label: string;
  description: string;
}

export interface StaffRow {
  id: string;
  name: string;
  email: string;
  role: string;
}

function Feedback({ state }: { state: ActionState }) {
  if (!state.error && !state.ok) return null;
  return (
    <p
      role="status"
      className="flex items-center gap-2 rounded-xl p-2.5 text-xs font-medium"
      style={{
        background: state.error ? "var(--danger-soft)" : "var(--positive-soft)",
        color: state.error ? "var(--danger)" : "var(--positive)",
      }}
    >
      {state.error ? <AlertCircle size={13} /> : <Check size={13} />}
      {state.error ?? state.ok}
    </p>
  );
}

function Submit({ label, busy, icon }: { label: string; busy: string; icon?: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
      {pending ? <Loader2 size={14} className="animate-spin" /> : icon}
      {pending ? busy : label}
    </button>
  );
}

function RoleSelect({ roles, value, id }: { roles: RoleOption[]; value?: string; id: string }) {
  const [role, setRole] = useState(value ?? roles[0]?.value);
  const chosen = roles.find((r) => r.value === role);
  return (
    <div>
      <label className="label" htmlFor={id}>Role</label>
      <select id={id} name="role" value={role} onChange={(e) => setRole(e.target.value)} className="input">
        {roles.map((r) => (
          <option key={r.value} value={r.value}>{r.label}</option>
        ))}
      </select>
      {chosen && <p className="mt-1.5 text-xs text-subtle">{chosen.description}</p>}
    </div>
  );
}

export function AddStaffForm({ roles }: { roles: RoleOption[] }) {
  const [state, action] = useActionState<ActionState, FormData>(createStaffAction, IDLE);
  return (
    <form action={action} className="space-y-4">
      <Feedback state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="new-name">Name</label>
          <input id="new-name" name="name" required placeholder="Mercy Wanjiru" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="new-email">Email they sign in with</label>
          <input id="new-email" name="email" type="email" required placeholder="mercy@bellobeauty.co.ke" className="input" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Least privilege by default — an owner is a deliberate choice. */}
        <RoleSelect roles={roles} value="SALES" id="new-role" />
        <div>
          <label className="label" htmlFor="new-password">Starting password</label>
          <input
            id="new-password"
            name="password"
            type="text"
            required
            minLength={8}
            placeholder="At least 8 characters"
            className="input"
          />
          <p className="mt-1.5 text-xs text-subtle">Tell it to them — they can change it from Your account.</p>
        </div>
      </div>
      <Submit label="Add staff member" busy="Adding…" icon={<UserPlus size={14} />} />
    </form>
  );
}

export function EditStaffPanel({
  user,
  roles,
  canChangeRole,
  onClose,
}: {
  user: StaffRow;
  roles: RoleOption[];
  canChangeRole: boolean;
  onClose: () => void;
}) {
  const [details, detailsAction] = useActionState<ActionState, FormData>(updateStaffAction, IDLE);
  const [password, passwordAction] = useActionState<ActionState, FormData>(setStaffPasswordAction, IDLE);

  return (
    <div className="space-y-5 rounded-2xl border border-line bg-surface p-4 text-left">
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold">Editing {user.name}</p>
        <button type="button" className="btn btn-ghost btn-sm !px-2" onClick={onClose} aria-label="Close">
          <X size={14} />
        </button>
      </div>

      <form action={detailsAction} className="space-y-4">
        <input type="hidden" name="userId" value={user.id} />
        <Feedback state={details} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor={`name-${user.id}`}>Name</label>
            <input id={`name-${user.id}`} name="name" required defaultValue={user.name} className="input" />
          </div>
          <div>
            <label className="label" htmlFor={`email-${user.id}`}>Email</label>
            <input
              id={`email-${user.id}`}
              name="email"
              type="email"
              required
              defaultValue={user.email}
              className="input"
            />
          </div>
        </div>
        {canChangeRole ? (
          <RoleSelect roles={roles} value={user.role} id={`role-${user.id}`} />
        ) : (
          <>
            <input type="hidden" name="role" value={user.role} />
            <p className="text-xs text-subtle">
              You can&apos;t change your own role — another owner has to do it.
            </p>
          </>
        )}
        <Submit label="Save details" busy="Saving…" icon={<Save size={14} />} />
      </form>

      <form action={passwordAction} className="space-y-3 border-t border-line pt-4">
        <input type="hidden" name="userId" value={user.id} />
        <Feedback state={password} />
        <label className="label" htmlFor={`pwd-${user.id}`}>Set a new password</label>
        <input
          id={`pwd-${user.id}`}
          name="password"
          type="text"
          required
          minLength={8}
          placeholder="At least 8 characters"
          className="input"
        />
        <Submit label="Set password" busy="Setting…" icon={<KeyRound size={14} />} />
      </form>
    </div>
  );
}


export interface StaffListRow extends StaffRow {
  active: boolean;
  lastLoginAt: string | null;
  isMe: boolean;
}

/**
 * The staff table. It is a client component so the editor can open as a row
 * of its own under the person it belongs to, rather than squeezed into a cell.
 */
export function StaffRows({
  staff,
  roles,
  roleLabels,
  setActiveAction,
}: {
  staff: StaffListRow[];
  roles: RoleOption[];
  roleLabels: Record<string, string>;
  setActiveAction: (formData: FormData) => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);

  return (
    <tbody>
      {staff.map((user) => (
        <Fragment key={user.id}>
          <tr className="border-t border-line">
            <td className="px-4 py-3 text-sm font-medium">
              {user.name}
              {user.isMe && <span className="ml-2 badge bg-[var(--brand-soft)] text-brand">you</span>}
            </td>
            <td className="px-4 py-3 text-sm text-muted">{user.email}</td>
            <td className="px-4 py-3 text-sm">
              <span className="badge bg-surface-2 text-muted">{roleLabels[user.role] ?? user.role}</span>
            </td>
            <td className="px-4 py-3 text-sm text-muted">
              {user.lastLoginAt
                ? new Date(user.lastLoginAt).toLocaleString("en-KE", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "Never"}
            </td>
            <td className="px-4 py-3 text-right text-sm">
              <div className="flex items-center justify-end gap-1">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setEditing(editing === user.id ? null : user.id)}
                  aria-expanded={editing === user.id}
                >
                  <Pencil size={13} /> Edit
                </button>
                {user.role === "OWNER" ? (
                  <span className="text-xs text-subtle">Always on</span>
                ) : (
                  <form action={setActiveAction} className="inline">
                    <input type="hidden" name="userId" value={user.id} />
                    <input type="hidden" name="active" value={(!user.active).toString()} />
                    <button
                      type="submit"
                      className="btn btn-outline btn-sm"
                      style={user.active ? undefined : { color: "var(--danger)", borderColor: "var(--danger)" }}
                    >
                      {user.active ? "Active" : "Suspended"}
                    </button>
                  </form>
                )}
              </div>
            </td>
          </tr>
          {editing === user.id && (
            <tr className="border-t border-line">
              <td colSpan={5} className="p-3">
                <EditStaffPanel
                  user={{ id: user.id, name: user.name, email: user.email, role: user.role }}
                  roles={roles}
                  canChangeRole={!user.isMe}
                  onClose={() => setEditing(null)}
                />
              </td>
            </tr>
          )}
        </Fragment>
      ))}
    </tbody>
  );
}

export function OwnProfileForm({ name, email }: { name: string; email: string }) {
  const [state, action] = useActionState<ActionState, FormData>(updateOwnProfileAction, IDLE);
  return (
    <form action={action} className="space-y-4">
      <Feedback state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="me-name">Your name</label>
          <input id="me-name" name="name" required defaultValue={name} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="me-email">Your email</label>
          <input id="me-email" name="email" type="email" required defaultValue={email} className="input" />
        </div>
      </div>
      <p className="text-xs text-subtle">This is the email you sign in with.</p>
      <Submit label="Save details" busy="Saving…" icon={<Save size={14} />} />
    </form>
  );
}

export function OwnPasswordForm() {
  const [state, action] = useActionState<ActionState, FormData>(changeOwnPasswordAction, IDLE);
  return (
    <form action={action} className="space-y-4">
      <Feedback state={state} />
      <div>
        <label className="label" htmlFor="pwd-current">Current password</label>
        <input id="pwd-current" name="current" type="password" required autoComplete="current-password" className="input" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="pwd-new">New password</label>
          <input
            id="pwd-new"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className="input"
          />
        </div>
        <div>
          <label className="label" htmlFor="pwd-confirm">New password again</label>
          <input
            id="pwd-confirm"
            name="confirm"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className="input"
          />
        </div>
      </div>
      <Submit label="Change password" busy="Changing…" icon={<KeyRound size={14} />} />
    </form>
  );
}
