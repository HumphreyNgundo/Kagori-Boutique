import { PageHeader, Panel, TableWrap, Td, Th } from "@/components/admin/ui";
import { AddStaffForm, StaffRows, type RoleOption } from "@/components/admin/StaffForms";
import { requirePermission } from "@/lib/auth/session";
import { listStaff, STAFF_ROLES } from "@/lib/repo/admin";
import { setStaffActiveAction } from "@/lib/actions/admin";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, ROLE_PERMISSIONS, type Permission } from "@/lib/auth/rbac";
import type { Role } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "Staff & roles" };

const ROLES: Role[] = ["OWNER", "MANAGER", "SALES", "FULFILMENT", "RIDER", "CUSTOMER"];

export default async function StaffPage() {
  const me = await requirePermission("staff:manage");
  const staff = await listStaff();

  // The permission matrix, rendered from the same constants the guards use.
  const allPermissions = [...new Set(ROLES.flatMap((r) => [...ROLE_PERMISSIONS[r]]))] as Permission[];

  const roleOptions: RoleOption[] = STAFF_ROLES.map((role) => ({
    value: role,
    label: ROLE_LABELS[role],
    description: ROLE_DESCRIPTIONS[role],
  }));

  return (
    <>
      <PageHeader title="Staff & roles" subtitle="Who can do what, and who is currently allowed in." />

      <Panel title="Add a staff member" className="mb-6">
        <AddStaffForm roles={roleOptions} />
      </Panel>

      <TableWrap>
        <thead className="bg-surface-2">
          <tr>
            <Th>Name</Th>
            <Th>Email</Th>
            <Th>Role</Th>
            <Th>Last signed in</Th>
            <Th className="text-right">Edit &amp; access</Th>
          </tr>
        </thead>
        <StaffRows
          staff={staff.map((user) => ({
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            active: user.active,
            lastLoginAt: user.lastLoginAt,
            isMe: user.id === me.id,
          }))}
          roles={roleOptions}
          roleLabels={ROLE_LABELS}
          setActiveAction={setStaffActiveAction}
        />
      </TableWrap>

      <Panel title="Permission matrix" className="mt-6">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr>
                <Th>Permission</Th>
                {ROLES.map((role) => (
                  <Th key={role} className="text-center">{ROLE_LABELS[role]}</Th>
                ))}
              </tr>
            </thead>
            <tbody>
              {allPermissions.map((permission) => (
                <tr key={permission} className="border-t border-line">
                  <Td className="font-mono text-xs">{permission}</Td>
                  {ROLES.map((role) => (
                    <Td key={role} className="text-center">
                      {ROLE_PERMISSIONS[role].includes(permission) ? (
                        <span style={{ color: "var(--positive)" }}>●</span>
                      ) : (
                        <span className="text-subtle">·</span>
                      )}
                    </Td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="mt-4 space-y-1.5 text-xs text-muted">
          {ROLES.map((role) => (
            <li key={role}>
              <strong className="text-ink">{ROLE_LABELS[role]}</strong> — {ROLE_DESCRIPTIONS[role]}
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
