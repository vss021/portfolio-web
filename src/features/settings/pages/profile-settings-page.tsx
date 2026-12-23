import { zodResolver } from "@hookform/resolvers/zod";
import { LocateFixed, LogOut } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { z } from "zod";

import {
  changePasswordSchema,
  type ChangePasswordValues,
  type SessionUser,
  useChangePasswordMutation,
  useSession,
} from "@/features/auth";
import { getErrorMessage, getFieldErrors } from "@/shared/api/errors";
import { ConfirmDialog } from "@/shared/components/confirm-dialog";
import { DiscardChangesDialog, EditableFieldset, EditActions } from "@/shared/components/edit-mode";
import { FormField } from "@/shared/components/form-field";
import { PageHeader } from "@/shared/components/page-header";
import { UserAvatar } from "@/shared/components/user-avatar";
import { useEditMode } from "@/shared/hooks/use-edit-mode";
import { formatDate, formatDateTime, supportedTimeZones, userTimezone } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";

import { useLogoutAllMutation, useUpdateProfileMutation } from "../api";
import { SettingsNav } from "../components/settings-nav";

/** Mirrors backend/src/modules/account/account.schemas.ts. */
const profileSchema = z.object({
  fullName: z.string().trim().min(2, "At least 2 characters.").max(100, "At most 100 characters."),
  jobTitle: z.string().trim().max(100, "At most 100 characters."),
  phone: z.union([
    z.literal(""),
    z
      .string()
      .trim()
      .regex(/^\+?[0-9 ()-]{7,20}$/, "Enter a valid phone number, e.g. +91 98765 43210."),
  ]),
  timezone: z
    .string()
    .trim()
    .refine((tz) => !tz || supportedTimeZones().includes(tz), "Choose a time zone from the list."),
  bio: z.string().trim().max(500, "At most 500 characters."),
});
type ProfileValues = z.infer<typeof profileSchema>;

const emailSchema = z.object({
  email: z.email("Enter a valid email."),
  currentPassword: z.string().min(1, "Enter your current password."),
});
type EmailValues = z.infer<typeof emailSchema>;

const toValues = (user: SessionUser | undefined): ProfileValues => ({
  fullName: user?.fullName ?? "",
  jobTitle: user?.jobTitle ?? "",
  phone: user?.phone ?? "",
  timezone: user?.timezone ?? "",
  bio: user?.bio ?? "",
});

/** /dashboard/settings/profile: the signed-in user's personal details and sign-in security. */
export const ProfileSettingsPage = () => {
  const { user } = useSession();

  return (
    <div className="grid gap-6">
      <PageHeader title="Settings" description="Your profile, sign-in details and how the panel looks." />
      <SettingsNav />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="grid content-start gap-6 lg:col-span-2">
          <PersonalInfoCard user={user} />
          <PasswordCard />
        </div>
        <div className="grid content-start gap-6">
          <SummaryCard />
          <EmailCard user={user} />
          <SessionsCard />
        </div>
      </div>
    </div>
  );
};

/** Ends every signed-in session, e.g. after using a shared computer or losing a device. */
const SessionsCard = () => {
  const navigate = useNavigate();
  const [logoutAll, { isLoading }] = useLogoutAllMutation();
  const [confirming, setConfirming] = useState(false);

  const signOutEverywhere = async () => {
    try {
      const { revoked } = await logoutAll().unwrap();
      setConfirming(false);
      toast.success(
        revoked > 1
          ? `Signed out of ${revoked} sessions. Sign in again to continue.`
          : "Signed out everywhere.",
      );
      navigate("/login", { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sessions</CardTitle>
        <CardDescription>
          Signed in somewhere you no longer use? End every session, including this one.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="outline" onClick={() => setConfirming(true)}>
          <LogOut /> Sign out of all devices
        </Button>
      </CardContent>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Sign out of all devices?"
        description="Every browser and device signed in to this account is signed out, including this one. You'll need your password to sign in again."
        confirmLabel="Sign out everywhere"
        destructive
        loading={isLoading}
        onConfirm={() => void signOutEverywhere()}
      />
    </Card>
  );
};

const SummaryCard = () => {
  const { user, tenant } = useSession();
  return (
    <Card>
      <CardContent className="grid gap-4 pt-[var(--card-pad)]">
        <div className="flex items-center gap-4">
          <UserAvatar name={user?.fullName} className="h-14 w-14 text-lg" />
          <div className="min-w-0">
            <p className="truncate font-semibold">{user?.fullName}</p>
            <p className="truncate text-sm text-muted-foreground">{user?.jobTitle ?? user?.email}</p>
          </div>
        </div>
        <dl className="grid gap-2 text-sm">
          <Row label="Role">
            <Badge variant="secondary">{user?.role === "super_admin" ? "Super Admin" : "Admin"}</Badge>
          </Row>
          {tenant && <Row label="Workspace">{tenant.name}</Row>}
          <Row label="Member since">{formatDate(user?.createdAt)}</Row>
          <Row label="Last sign-in">{formatDateTime(user?.lastLoginAt)}</Row>
        </dl>
      </CardContent>
    </Card>
  );
};

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex items-center justify-between gap-4 border-b pb-2 last:border-0 last:pb-0">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="truncate text-right font-medium">{children}</dd>
  </div>
);

/** Card header with the edit actions on the right. */
const SectionHeader = ({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions: React.ReactNode;
}) => (
  <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0">
    <div className="grid gap-1.5">
      <CardTitle>{title}</CardTitle>
      <CardDescription>{description}</CardDescription>
    </div>
    {actions}
  </CardHeader>
);

const PersonalInfoCard = ({ user }: { user: SessionUser | undefined }) => {
  const [update, { isLoading, error }] = useUpdateProfileMutation();
  const formId = useId();
  const zonesId = useId();
  const zones = useMemo(supportedTimeZones, []);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isDirty },
  } = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues: toValues(user) });

  // Re-sync when the saved profile changes (not on unrelated session updates such as preferences).
  const saved = JSON.stringify(toValues(user));
  const restore = useCallback(() => reset(JSON.parse(saved) as ProfileValues), [saved, reset]);
  useEffect(restore, [restore]);
  const mode = useEditMode({ dirty: isDirty, onDiscard: restore });

  const serverErrors = getFieldErrors(error);
  const fieldError = (name: keyof ProfileValues) => errors[name]?.message ?? serverErrors[name];
  const bioLength = watch("bio").length;

  const onSubmit = handleSubmit(async (values) => {
    try {
      await update(values).unwrap();
      mode.done();
      toast.success("Profile updated");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  });

  return (
    <Card>
      <SectionHeader
        title="Personal information"
        description="Shown in the dashboard only, never on the public portfolio."
        actions={
          <EditActions
            editing={mode.editing}
            dirty={isDirty}
            saving={isLoading}
            onEdit={mode.edit}
            onCancel={mode.cancel}
            form={formId}
            size="sm"
          />
        }
      />
      <CardContent>
        <form id={formId} onSubmit={(e) => void onSubmit(e)} noValidate>
          <EditableFieldset editing={mode.editing} className="grid gap-4 sm:grid-cols-2">
            <FormField label="Full name" htmlFor="fullName" error={fieldError("fullName")} required>
              <Input id="fullName" autoComplete="name" {...register("fullName")} />
            </FormField>
            <FormField label="Job title" htmlFor="jobTitle" error={fieldError("jobTitle")}>
              <Input
                id="jobTitle"
                placeholder="e.g. Founder"
                autoComplete="organization-title"
                {...register("jobTitle")}
              />
            </FormField>
            <FormField label="Phone" htmlFor="phone" error={fieldError("phone")}>
              <Input
                id="phone"
                type="tel"
                placeholder="+91 98765 43210"
                autoComplete="tel"
                {...register("phone")}
              />
            </FormField>
            <FormField
              label="Time zone"
              htmlFor="timezone"
              error={fieldError("timezone")}
              hint="Dashboard dates and times are shown in this zone."
            >
              <div className="flex gap-2">
                <Input
                  id="timezone"
                  list={zonesId}
                  placeholder={userTimezone()}
                  autoComplete="off"
                  {...register("timezone")}
                />
                {mode.editing && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Use this device's time zone"
                    title="Use this device's time zone"
                    onClick={() =>
                      setValue("timezone", userTimezone(), { shouldDirty: true, shouldValidate: true })
                    }
                  >
                    <LocateFixed />
                  </Button>
                )}
              </div>
              <datalist id={zonesId}>
                {zones.map((zone) => (
                  <option key={zone} value={zone} />
                ))}
              </datalist>
            </FormField>
            <FormField
              label="Bio"
              htmlFor="bio"
              error={fieldError("bio")}
              hint={mode.editing ? `${bioLength}/500` : undefined}
              className="sm:col-span-2"
            >
              <Textarea id="bio" rows={4} placeholder="A line or two about you." {...register("bio")} />
            </FormField>
          </EditableFieldset>
        </form>
      </CardContent>
      <DiscardChangesDialog {...mode.discardDialog} />
    </Card>
  );
};

const EmailCard = ({ user }: { user: SessionUser | undefined }) => {
  const [update, { isLoading, error }] = useUpdateProfileMutation();
  const formId = useId();
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<EmailValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: user?.email ?? "", currentPassword: "" },
  });
  const serverErrors = getFieldErrors(error);
  const changed = watch("email").trim().toLowerCase() !== user?.email;
  const restore = useCallback(
    () => reset({ email: user?.email ?? "", currentPassword: "" }),
    [user?.email, reset],
  );
  const mode = useEditMode({ dirty: changed, onDiscard: restore });

  const onSubmit = handleSubmit(async (values) => {
    if (!user) return;
    try {
      const updated = await update({ fullName: user.fullName, ...values }).unwrap();
      reset({ email: updated.email, currentPassword: "" });
      mode.done();
      toast.success(`You now sign in with ${updated.email}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  });

  return (
    <Card>
      <SectionHeader
        title="Sign-in email"
        description="Used to sign in and for password resets."
        actions={
          <EditActions
            editing={mode.editing}
            dirty={changed}
            saving={isLoading}
            onEdit={mode.edit}
            onCancel={mode.cancel}
            editLabel="Change"
            saveLabel="Save email"
            form={formId}
            size="sm"
          />
        }
      />
      <CardContent>
        <form id={formId} onSubmit={(e) => void onSubmit(e)} noValidate>
          <EditableFieldset editing={mode.editing} className="grid gap-4">
            <FormField label="Email" htmlFor="email" error={errors.email?.message ?? serverErrors.email}>
              <Input id="email" type="email" autoComplete="email" {...register("email")} />
            </FormField>
            {mode.editing && changed && (
              <FormField
                label="Current password"
                htmlFor="emailCurrentPassword"
                error={errors.currentPassword?.message ?? serverErrors.currentPassword}
                hint="Confirm it's you before changing your sign-in email."
              >
                <Input
                  id="emailCurrentPassword"
                  type="password"
                  autoComplete="current-password"
                  {...register("currentPassword")}
                />
              </FormField>
            )}
          </EditableFieldset>
        </form>
      </CardContent>
      <DiscardChangesDialog {...mode.discardDialog} />
    </Card>
  );
};

const PasswordCard = () => {
  const [changePassword, { isLoading }] = useChangePasswordMutation();
  const formId = useId();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmNewPassword: "" },
  });
  const restore = useCallback(() => reset(), [reset]);
  const mode = useEditMode({ dirty: isDirty, onDiscard: restore });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await changePassword(values).unwrap();
      reset();
      mode.done();
      toast.success("Password updated. Other sessions were signed out.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  });

  return (
    <Card>
      <SectionHeader
        title="Password"
        description="Changing it signs out every other session."
        actions={
          <EditActions
            editing={mode.editing}
            dirty={isDirty}
            saving={isLoading}
            onEdit={mode.edit}
            onCancel={mode.cancel}
            editLabel="Change password"
            saveLabel="Update password"
            form={formId}
            size="sm"
          />
        }
      />
      <CardContent>
        {mode.editing ? (
          <form
            id={formId}
            onSubmit={(e) => void onSubmit(e)}
            className="grid gap-4 sm:grid-cols-2"
            noValidate
          >
            <FormField
              label="Current password"
              htmlFor="currentPassword"
              error={errors.currentPassword?.message}
              className="sm:col-span-2"
            >
              <Input
                id="currentPassword"
                type="password"
                autoComplete="current-password"
                {...register("currentPassword")}
              />
            </FormField>
            <FormField
              label="New password"
              htmlFor="newPassword"
              error={errors.newPassword?.message}
              hint="8+ characters with upper- and lowercase letters and a number."
            >
              <Input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                {...register("newPassword")}
              />
            </FormField>
            <FormField
              label="Confirm new password"
              htmlFor="confirmNewPassword"
              error={errors.confirmNewPassword?.message}
            >
              <Input
                id="confirmNewPassword"
                type="password"
                autoComplete="new-password"
                {...register("confirmNewPassword")}
              />
            </FormField>
          </form>
        ) : (
          <p className="font-mono text-sm tracking-widest text-muted-foreground" aria-label="Password hidden">
            ••••••••••
          </p>
        )}
      </CardContent>
      <DiscardChangesDialog {...mode.discardDialog} />
    </Card>
  );
};
