import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";

import { getErrorMessage } from "@/shared/api/errors";
import { FormField } from "@/shared/components/form-field";
import { PageHeader } from "@/shared/components/page-header";
import { formatDateTime } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";

import { useChangePasswordMutation } from "../api";
import { changePasswordSchema, type ChangePasswordValues } from "../schemas";
import { useSession } from "../use-session";

/** Account settings for every role: identity summary + password change. */
export const AccountPage = () => {
  const { user, tenant } = useSession();
  const [changePassword, { isLoading }] = useChangePasswordMutation();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordValues>({ resolver: zodResolver(changePasswordSchema) });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await changePassword(values).unwrap();
      toast.success("Password updated. Other sessions were signed out.");
      reset();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  });

  return (
    <div className="grid gap-6">
      <PageHeader title="Account" description="Your sign-in identity and security." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Identity</CardTitle>
            <CardDescription>
              Used to sign in. Contact the platform team to change your email.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm">
            <Row label="Name" value={user?.fullName} />
            <Row label="Email" value={user?.email} />
            <Row
              label="Role"
              value={
                <Badge variant="secondary">{user?.role === "super_admin" ? "Super Admin" : "Admin"}</Badge>
              }
            />
            {tenant && <Row label="Workspace" value={`${tenant.name} (${tenant.slug})`} />}
            <Row label="Last sign-in" value={formatDateTime(user?.lastLoginAt)} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Change password</CardTitle>
            <CardDescription>Changing it signs out every other session.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void onSubmit(e)} className="grid gap-4" noValidate>
              <FormField
                label="Current password"
                htmlFor="currentPassword"
                error={errors.currentPassword?.message}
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
              <Button type="submit" loading={isLoading} className="justify-self-start">
                Update password
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

const Row = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex items-center justify-between gap-4 border-b pb-2 last:border-0">
    <span className="text-muted-foreground">{label}</span>
    <span className="text-right font-medium">{value ?? "—"}</span>
  </div>
);
