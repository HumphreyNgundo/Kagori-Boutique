import { PageHeader, Panel } from "@/components/admin/ui";
import { OwnPasswordForm, OwnProfileForm } from "@/components/admin/StaffForms";
import { requireUser } from "@/lib/auth/session";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/auth/rbac";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your account" };

/**
 * Anyone with a back-office login can change their own name, email and
 * password here — no owner needed, and no permission beyond being signed in.
 */
export default async function AccountPage() {
  const me = await requireUser();

  return (
    <>
      <PageHeader
        title="Your account"
        subtitle="The name on your actions, the email you sign in with, and your password."
      />

      <div className="grid max-w-4xl gap-4 lg:grid-cols-2 lg:items-start">
        <Panel title="Your details">
          <OwnProfileForm name={me.name} email={me.email} />
        </Panel>

        <Panel title="Change your password">
          <OwnPasswordForm />
        </Panel>
      </div>

      <Panel title="What you can do" className="mt-4 max-w-4xl">
        <p className="text-sm">
          You are signed in as <strong>{ROLE_LABELS[me.role]}</strong>.
        </p>
        <p className="mt-1.5 text-sm text-muted">{ROLE_DESCRIPTIONS[me.role]}</p>
        <p className="mt-3 text-xs text-subtle">
          Only an owner can change your role or add someone new, under Staff &amp; roles.
        </p>
      </Panel>
    </>
  );
}
