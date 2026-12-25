import { useState } from "react";
import { toast } from "react-toastify";

import { getErrorMessage } from "@/shared/api/errors";
import { ConfirmDialog } from "@/shared/components/confirm-dialog";
import { FormField } from "@/shared/components/form-field";
import { SecretRevealDialog } from "@/shared/components/secret-reveal-dialog";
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
import { Switch } from "@/shared/ui/switch";
import { Textarea } from "@/shared/ui/textarea";

import {
  type PlatformTenant,
  type TenantStatus,
  useChangeTenantStatusMutation,
  useRotateTenantKeyMutation,
} from "../api";

/** Statuses the backend requires a reason for (contract C2 adds archive). */
const NEEDS_REASON: TenantStatus[] = ["suspended", "offboarding", "archived"];
const REASON_MIN = 3;

const EFFECT: Record<TenantStatus, string> = {
  provisioning: "",
  active: "The public portfolio becomes visible and the client can edit content.",
  suspended: "The client’s dashboard becomes read-only. The client is not notified automatically.",
  offboarding: "The dashboard becomes read-only and the public portfolio is hidden.",
  archived:
    "All access ends: the client can no longer sign in, the public site goes offline and every publishable key is revoked. This can’t be undone.",
};

const ACTION_LABEL: Record<TenantStatus, string> = {
  provisioning: "Confirm",
  active: "Activate",
  suspended: "Suspend",
  offboarding: "Start offboarding",
  archived: "Archive permanently",
};

export interface StatusTarget {
  tenant: Pick<PlatformTenant, "_id" | "name" | "slug" | "status">;
  to: TenantStatus;
}

/**
 * Lifecycle change. The form lives in a keyed child, so every opening starts
 * blank (no reason or switch carried over from a previous tenant). Archive is
 * irreversible: it requires a reason and typing the tenant's slug.
 */
export const StatusDialog = ({ target, onClose }: { target?: StatusTarget; onClose: () => void }) =>
  target ? (
    <StatusDialogBody key={`${target.tenant._id}-${target.to}`} target={target} onClose={onClose} />
  ) : null;

const StatusDialogBody = ({ target, onClose }: { target: StatusTarget; onClose: () => void }) => {
  const [change, { isLoading }] = useChangeTenantStatusMutation();
  const [reason, setReason] = useState("");
  const [keepPublic, setKeepPublic] = useState(false);
  const { tenant, to } = target;
  const needsReason = NEEDS_REASON.includes(to);
  const reasonOk = !needsReason || reason.trim().length >= REASON_MIN;

  const submit = async () => {
    try {
      await change({
        id: tenant._id,
        status: to,
        ...(reason.trim() && { reason: reason.trim() }),
        ...(to === "suspended" && { publicAccessEnabled: keepPublic }),
        ...(to === "active" && { publicAccessEnabled: true }),
      }).unwrap();
      toast.success(`${tenant.name} is now ${to}`);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const reasonField = needsReason && (
    <FormField
      label="Reason"
      htmlFor="status-reason"
      required
      hint="Recorded in the audit log and shown in the client’s activity history."
    >
      <Textarea id="status-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
    </FormField>
  );

  if (to === "archived") {
    return (
      <ConfirmDialog
        open
        onOpenChange={(o) => !o && onClose()}
        title={`Archive ${tenant.name}?`}
        description={EFFECT.archived}
        confirmLabel={ACTION_LABEL.archived}
        destructive
        loading={isLoading}
        confirmText={tenant.slug}
        confirmDisabled={!reasonOk}
        onConfirm={() => void submit()}
      >
        {reasonField}
      </ConfirmDialog>
    );
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !isLoading && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {ACTION_LABEL[to]} {tenant.name}?
          </DialogTitle>
          <DialogDescription>{EFFECT[to]}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          {reasonField}
          {to === "suspended" && (
            <label className="flex items-center justify-between gap-3 text-sm">
              Keep the public portfolio visible
              <Switch checked={keepPublic} onCheckedChange={setKeepPublic} />
            </label>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            variant={to === "active" ? "default" : "destructive"}
            loading={isLoading}
            disabled={!reasonOk}
            onClick={() => void submit()}
          >
            {ACTION_LABEL[to]}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

/**
 * Key rotation: ask for a reason, then reveal the new key exactly once in a
 * dialog that can't be dismissed by accident (Esc, outside click and X are
 * disabled until the admin confirms they stored it).
 */
export const RotateKeyDialog = ({
  tenant,
  onClose,
}: {
  tenant?: Pick<PlatformTenant, "_id" | "name">;
  onClose: () => void;
}) => (tenant ? <RotateKeyDialogBody key={tenant._id} tenant={tenant} onClose={onClose} /> : null);

const RotateKeyDialogBody = ({
  tenant,
  onClose,
}: {
  tenant: Pick<PlatformTenant, "_id" | "name">;
  onClose: () => void;
}) => {
  const [rotate, { isLoading, data }] = useRotateTenantKeyMutation();
  const [reason, setReason] = useState("");

  if (data) {
    return (
      <SecretRevealDialog
        secret={data.token}
        title={`New key for ${tenant.name}`}
        description="The previous key keeps working for 24 hours so the client can redeploy. Send this key to the client over a secure channel."
        label="New publishable key"
        onDone={onClose}
      />
    );
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !isLoading && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rotate key for {tenant.name}?</DialogTitle>
          <DialogDescription>
            A new key is issued; the previous one keeps working for 24 hours. Allowed sites carry over to the
            new key.
          </DialogDescription>
        </DialogHeader>
        <FormField label="Reason" htmlFor="rotate-reason" required hint="Recorded in the audit log.">
          <Input id="rotate-reason" value={reason} onChange={(e) => setReason(e.target.value)} />
        </FormField>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            loading={isLoading}
            disabled={reason.trim().length < REASON_MIN}
            onClick={() =>
              void rotate({ id: tenant._id, reason: reason.trim() })
                .unwrap()
                .catch((err: unknown) => toast.error(getErrorMessage(err)))
            }
          >
            Rotate key
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
