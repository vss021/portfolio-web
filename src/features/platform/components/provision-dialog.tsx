import { AlertTriangle, MailCheck, MailWarning, PartyPopper } from "lucide-react";
import { useEffect, useState } from "react";

import { getErrorMessage, getFieldErrors } from "@/shared/api/errors";
import { CopyField } from "@/shared/components/copy-field";
import { FormField } from "@/shared/components/form-field";
import { slugify } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";

import { type Lead, type ProvisionResult, useProvisionLeadMutation } from "../api";

/** Shown once: the only time the temporary password and full key are visible. */
export const CredentialsPanel = ({ result }: { result: ProvisionResult }) => (
  <div className="grid gap-4">
    <div className="flex items-start gap-3 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
      <p>
        Copy these now. They are <strong>not stored in readable form</strong> and won&apos;t be shown again.
        Share the password securely; the client should change it after first sign-in.
      </p>
    </div>
    <CopyField label="Workspace" value={`${result.tenant.name} (${result.tenant.slug})`} />
    <CopyField label="Admin email" value={result.credentials.email} />
    <CopyField label="Temporary password" value={result.credentials.temporaryPassword} secret />
    <CopyField label="Publishable key (frontend .env)" value={result.publishableKey} secret />
  </div>
);

/**
 * Approved lead → workspace. Creates tenant (status "provisioning"), Client
 * Admin, initial profile and publishable key; the lead becomes "completed".
 */
export const ProvisionDialog = ({ lead, onClose }: { lead: Lead | undefined; onClose: () => void }) => {
  const [provision, { isLoading, error }] = useProvisionLeadMutation();
  const [tenantName, setTenantName] = useState("");
  const [tenantSlug, setTenantSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [result, setResult] = useState<ProvisionResult>();

  useEffect(() => {
    if (lead) {
      setTenantName(lead.portfolioName);
      setTenantSlug(slugify(lead.portfolioName));
      setSlugTouched(false);
      setAdminName(lead.name);
      setAdminEmail(lead.email);
      setResult(undefined);
    }
  }, [lead]);

  if (!lead) return null;
  const fieldErrors = getFieldErrors(error);

  const submit = async () => {
    try {
      const res = await provision({
        id: lead._id,
        tenantName: tenantName.trim(),
        tenantSlug,
        adminName: adminName.trim(),
        adminEmail: adminEmail.trim(),
      }).unwrap();
      setResult(res);
    } catch {
      // shown from `error`
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl" onInteractOutside={(e) => result && e.preventDefault()}>
        {result ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <PartyPopper className="h-5 w-5 text-emerald-500" /> Workspace created
              </DialogTitle>
              <DialogDescription>
                The tenant is in <strong>provisioning</strong>: the client can sign in and add content.
                Activate it from the Tenants page when their site is ready to go live.
              </DialogDescription>
            </DialogHeader>
            {result.emailed ? (
              <p className="flex items-start gap-2 rounded-md border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm">
                <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <span>
                  Sign-in details and the dashboard link were emailed to{" "}
                  <span className="font-medium">{result.credentials.email}</span>.
                </span>
              </p>
            ) : (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm"
              >
                <MailWarning className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <span>
                  The sign-in email could not be sent. Copy the details below and share them with the client
                  securely.
                </span>
              </p>
            )}
            <CredentialsPanel result={result} />
            <DialogFooter>
              <Button onClick={onClose}>I&apos;ve saved these</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Provision workspace for {lead.name}</DialogTitle>
              <DialogDescription>
                Creates the tenant, its admin account and a publishable key, then completes the lead. The
                admin receives an email with a temporary password and the dashboard sign-in link.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4">
              <FormField label="Workspace name" htmlFor="tenantName" required error={fieldErrors.tenantName}>
                <Input
                  id="tenantName"
                  value={tenantName}
                  onChange={(e) => {
                    setTenantName(e.target.value);
                    if (!slugTouched) setTenantSlug(slugify(e.target.value));
                  }}
                />
              </FormField>
              <FormField
                label="Workspace slug"
                htmlFor="tenantSlug"
                required
                error={fieldErrors.tenantSlug}
                hint="Lowercase letters, numbers and hyphens. Unique across the platform."
              >
                <Input
                  id="tenantSlug"
                  value={tenantSlug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setTenantSlug(slugify(e.target.value));
                  }}
                />
              </FormField>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Admin name" htmlFor="adminName" error={fieldErrors.adminName}>
                  <Input id="adminName" value={adminName} onChange={(e) => setAdminName(e.target.value)} />
                </FormField>
                <FormField label="Admin email" htmlFor="adminEmail" error={fieldErrors.adminEmail}>
                  <Input
                    id="adminEmail"
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                  />
                </FormField>
              </div>
              {error && !Object.keys(fieldErrors).length && (
                <p role="alert" className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">
                  {getErrorMessage(error)}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                onClick={() => void submit()}
                loading={isLoading}
                disabled={!tenantName.trim() || !tenantSlug}
              >
                Create workspace
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
