import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";
import { z } from "zod";

import { getErrorMessage } from "@/shared/api/errors";
import { FormField } from "@/shared/components/form-field";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

import { useForgotPasswordMutation, useResetPasswordMutation } from "../api";
import { AuthCard } from "../components/auth-card";
import { passwordRule } from "../schemas";

const forgotSchema = z.object({ email: z.email("Enter a valid email.") });

export const ForgotPasswordPage = () => {
  const [requestReset, { isLoading, isSuccess, error }] = useForgotPasswordMutation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof forgotSchema>>({ resolver: zodResolver(forgotSchema) });

  const onSubmit = handleSubmit(async (values) => {
    await requestReset(values)
      .unwrap()
      .catch(() => undefined);
  });

  return (
    <AuthCard
      title="Reset your password"
      description="We'll email you a link that's valid for 15 minutes."
      footer={<Link to="/login">Back to sign in</Link>}
    >
      {isSuccess ? (
        <p className="text-sm">
          If an account exists for that email, a reset link is on its way. Check your inbox.
        </p>
      ) : (
        <form onSubmit={(e) => void onSubmit(e)} className="grid gap-4" noValidate>
          <FormField label="Email" htmlFor="email" error={errors.email?.message}>
            <Input id="email" type="email" autoComplete="email" {...register("email")} />
          </FormField>
          {error && <p className="text-sm text-destructive">{getErrorMessage(error)}</p>}
          <Button type="submit" loading={isLoading}>
            Send reset link
          </Button>
        </form>
      )}
    </AuthCard>
  );
};

const resetSchema = z
  .object({ password: passwordRule, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const ResetPasswordPage = () => {
  const { token = "" } = useParams();
  const navigate = useNavigate();
  const [reset, { isLoading, error }] = useResetPasswordMutation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof resetSchema>>({ resolver: zodResolver(resetSchema) });

  const onSubmit = handleSubmit(async (values) => {
    await reset({ token, ...values })
      .unwrap()
      .then(() => navigate("/dashboard", { replace: true }))
      .catch(() => undefined);
  });

  return (
    <AuthCard title="Choose a new password" description="You'll be signed in afterwards.">
      <form onSubmit={(e) => void onSubmit(e)} className="grid gap-4" noValidate>
        <FormField
          label="New password"
          htmlFor="password"
          error={errors.password?.message}
          hint="8+ characters with upper- and lowercase letters and a number."
        >
          <Input id="password" type="password" autoComplete="new-password" {...register("password")} />
        </FormField>
        <FormField label="Confirm password" htmlFor="confirmPassword" error={errors.confirmPassword?.message}>
          <Input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            {...register("confirmPassword")}
          />
        </FormField>
        {error && <p className="text-sm text-destructive">{getErrorMessage(error)}</p>}
        <Button type="submit" loading={isLoading}>
          Reset password
        </Button>
      </form>
    </AuthCard>
  );
};
