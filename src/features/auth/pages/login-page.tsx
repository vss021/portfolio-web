import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";

import { getErrorMessage } from "@/shared/api/errors";
import { FormField } from "@/shared/components/form-field";
import { LoadingState } from "@/shared/components/states";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

import { useLoginMutation } from "../api";
import { AuthCard } from "../components/auth-card";
import { useSession } from "../use-session";

const schema = z.object({
  email: z.email("Enter a valid email."),
  password: z.string().min(1, "Enter your password."),
});
type Values = z.infer<typeof schema>;

export const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;
  // Where a deep link was headed, else the landing page chosen in panel settings.
  const destination = (landingPage?: string) =>
    from ?? (landingPage?.startsWith("/dashboard") ? landingPage : "/dashboard");
  const { isAuthenticated, isLoading, user } = useSession();
  const [login, { isLoading: submitting, error }] = useLoginMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  if (isLoading) return <LoadingState className="min-h-screen" />;
  if (isAuthenticated) return <Navigate to={destination(user?.preferences.landingPage)} replace />;

  const onSubmit = handleSubmit(async (values) => {
    await login(values)
      .unwrap()
      .then((signedIn) => navigate(destination(signedIn.preferences.landingPage), { replace: true }))
      .catch(() => undefined); // shown below from `error`
  });

  return (
    <AuthCard
      title="Sign in"
      description="Manage your portfolio or the platform."
      footer={
        <>
          New here?{" "}
          <Link to="/booking" className="font-medium text-foreground underline-offset-4 hover:underline">
            Request a workspace
          </Link>
        </>
      }
    >
      <form onSubmit={(e) => void onSubmit(e)} className="grid gap-4" noValidate>
        <FormField label="Email" htmlFor="email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={!!errors.email}
            {...register("email")}
          />
        </FormField>
        <FormField label="Password" htmlFor="password" error={errors.password?.message}>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
        </FormField>
        {error && (
          <p role="alert" className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">
            {getErrorMessage(error)}
          </p>
        )}
        <Button type="submit" loading={submitting} className="w-full">
          Sign in
        </Button>
        <Link
          to="/password/forgot"
          className="text-center text-sm text-muted-foreground hover:text-foreground"
        >
          Forgot your password?
        </Link>
      </form>
    </AuthCard>
  );
};
