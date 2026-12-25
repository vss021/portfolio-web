import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { z } from "zod";

import { getErrorMessage } from "@/shared/api/errors";
import { DiscardChangesDialog, EditableFieldset, EditActions } from "@/shared/components/edit-mode";
import { FileInput } from "@/shared/components/file-input";
import { FormField } from "@/shared/components/form-field";
import { PageHeader } from "@/shared/components/page-header";
import { ErrorState, LoadingState } from "@/shared/components/states";
import { TagInput } from "@/shared/components/tag-input";
import { useEditMode } from "@/shared/hooks/use-edit-mode";
import { toFormData } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Switch } from "@/shared/ui/switch";
import { Textarea } from "@/shared/ui/textarea";

import { type Profile, useProfileQuery, useUpdateProfileMutation } from "../api";
import { ReadOnlyNote } from "../components/workspace-access";
import { useWorkspaceAccess } from "../hooks/use-workspace-access";

const url = z.union([z.literal(""), z.url({ protocol: /^https?$/, error: "Enter a full http(s) URL." })]);

const MAX_SERVICES = 6;

const schema = z.object({
  fullName: z.string().trim().min(2, "Enter your name.").max(100),
  titles: z.array(z.string().trim().min(1).max(60)).max(10, "Add at most 10 titles."),
  aboutMe: z.string().trim().max(5000),
  services: z
    .array(
      z.object({
        title: z.string().trim().min(2, "Enter a name, or remove this service.").max(60),
        description: z.string().trim().max(240, "Up to 240 characters."),
      }),
    )
    .max(MAX_SERVICES),
  contactEmail: z.union([z.literal(""), z.email("Enter a valid email.")]),
  phone: z.union([z.literal(""), z.string().regex(/^\+?[\d\s\-()]{7,20}$/, "Enter a valid phone number.")]),
  showContactDetails: z.boolean(),
  portfolioURL: url,
  githubURL: url,
  linkedInURL: url,
  twitterURL: url,
  instagramURL: url,
  facebookURL: url,
  seoTitle: z.string().trim().max(70, "Up to 70 characters."),
  seoDescription: z.string().trim().max(160, "Up to 160 characters."),
});
type Values = z.infer<typeof schema>;

/** Profiles saved before titles existed fall back to the comma-separated headline. */
const profileTitles = (p: Profile): string[] =>
  p.titles?.length
    ? p.titles
    : (p.headline ?? "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

const toValues = (p: Profile): Values => ({
  fullName: p.fullName,
  titles: profileTitles(p),
  aboutMe: p.aboutMe ?? "",
  services: (p.services ?? []).map((s) => ({ title: s.title, description: s.description ?? "" })),
  contactEmail: p.contactEmail ?? "",
  phone: p.phone ?? "",
  showContactDetails: p.showContactDetails,
  portfolioURL: p.portfolioURL ?? "",
  githubURL: p.githubURL ?? "",
  linkedInURL: p.linkedInURL ?? "",
  twitterURL: p.twitterURL ?? "",
  instagramURL: p.instagramURL ?? "",
  facebookURL: p.facebookURL ?? "",
  seoTitle: p.seo?.title ?? "",
  seoDescription: p.seo?.description ?? "",
});

const LINKS = [
  ["portfolioURL", "Website"],
  ["githubURL", "GitHub"],
  ["linkedInURL", "LinkedIn"],
  ["twitterURL", "Twitter / X"],
  ["instagramURL", "Instagram"],
  ["facebookURL", "Facebook"],
] as const;

export const ProfilePage = () => {
  const { writable } = useWorkspaceAccess();
  const { data: profile, isLoading, error, refetch } = useProfileQuery();
  const [save, { isLoading: saving }] = useUpdateProfileMutation();
  const [avatar, setAvatar] = useState<File | null>(null);
  const [resume, setResume] = useState<File | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    formState: { errors, isDirty },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (profile) reset(toValues(profile));
  }, [profile, reset]);

  const services = useFieldArray({ control, name: "services" });

  const dirty = isDirty || !!avatar || !!resume;
  const discard = useCallback(() => {
    if (profile) reset(toValues(profile));
    setAvatar(null);
    setResume(null);
  }, [profile, reset]);
  const mode = useEditMode({ dirty, onDiscard: discard });

  if (isLoading) return <LoadingState />;
  if (error || !profile) return <ErrorState error={error} onRetry={() => void refetch()} />;

  const onSubmit = handleSubmit(async (values) => {
    try {
      const { titles, services, ...rest } = values;
      // The headline is kept in sync as the plain-text form of the titles.
      const body = {
        ...rest,
        titles: JSON.stringify(titles),
        services: JSON.stringify(services),
        headline: titles.join(", "),
      };
      await save(toFormData(body, { avatar, resume })).unwrap();
      setAvatar(null);
      setResume(null);
      mode.done();
      toast.success("Profile saved");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  });

  const field = (name: Exclude<keyof Values, "services">) => ({
    id: name,
    "aria-invalid": !!errors[name],
    ...register(name),
  });

  return (
    <form onSubmit={(e) => void onSubmit(e)} className="grid gap-6" noValidate>
      <PageHeader
        title="Profile"
        description="Who you are on your public portfolio."
        actions={
          writable && (
            <EditActions
              editing={mode.editing}
              dirty={dirty}
              saving={saving}
              onEdit={mode.edit}
              onCancel={mode.cancel}
              editLabel="Edit profile"
            />
          )
        }
      />
      <ReadOnlyNote />

      <EditableFieldset editing={mode.editing} className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>About you</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <FormField label="Full name" htmlFor="fullName" required error={errors.fullName?.message}>
              <Input {...field("fullName")} />
            </FormField>
            <FormField
              label="Titles"
              htmlFor="titles"
              error={
                errors.titles?.message ?? (errors.titles ? "Each title must be 1–60 characters." : undefined)
              }
              hint="Each title is typed out one by one under your name. Press Enter to add one."
            >
              <Controller
                control={control}
                name="titles"
                render={({ field: f }) => (
                  <TagInput id="titles" value={f.value} onChange={f.onChange} invalid={!!errors.titles} />
                )}
              />
            </FormField>
            <FormField
              label="About me"
              htmlFor="aboutMe"
              error={errors.aboutMe?.message}
              hint="Separate paragraphs with a blank line."
            >
              <Textarea rows={8} {...field("aboutMe")} />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Media</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <FileInput
              label="Avatar"
              accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
              currentUrl={profile.avatar?.url}
              value={avatar}
              onChange={setAvatar}
              readOnly={!mode.editing}
              hint="Square image (PNG, JPG, WebP), up to 10 MB."
            />
            <FileInput
              label="Resume"
              accept=".pdf,.doc,.docx,image/png,image/jpeg"
              currentUrl={profile.resume?.url}
              value={resume}
              onChange={setResume}
              readOnly={!mode.editing}
              preview="none"
              hint={
                profile.resume?.url
                  ? "A resume is uploaded. Pick a file to replace it."
                  : "PDF or Word document, up to 10 MB."
              }
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Links</CardTitle>
            <CardDescription>Leave empty to hide a link.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {LINKS.map(([name, label]) => (
              <FormField key={name} label={label} htmlFor={name} error={errors[name]?.message}>
                <Input type="url" placeholder="https://" {...field(name)} />
              </FormField>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Search and sharing</CardTitle>
            <CardDescription>
              How your site appears in search results and link previews. Empty fields fall back to your name
              and titles.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <FormField
              label="Page title"
              htmlFor="seoTitle"
              error={errors.seoTitle?.message}
              hint={`${watch("seoTitle")?.length ?? 0}/70 · e.g. “Asha Rao, product designer”`}
            >
              <Input maxLength={70} {...field("seoTitle")} />
            </FormField>
            <FormField
              label="Description"
              htmlFor="seoDescription"
              error={errors.seoDescription?.message}
              hint={`${watch("seoDescription")?.length ?? 0}/160 · One or two sentences about your work.`}
            >
              <Textarea rows={3} maxLength={160} {...field("seoDescription")} />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>What I can help with</CardTitle>
            <CardDescription>
              Services you offer clients. Shown above Contact on your site; leave empty to hide the section.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            {services.fields.length === 0 && (
              <p className="text-sm text-muted-foreground">No services yet.</p>
            )}
            {services.fields.map((item, i) => {
              const problems = errors.services?.[i];
              return (
                <div
                  key={item.id}
                  role="group"
                  aria-label={`Service ${i + 1}`}
                  className="grid gap-4 rounded-md border p-4"
                >
                  <FormField
                    label="Service"
                    htmlFor={`service-${i}-title`}
                    required
                    error={problems?.title?.message}
                  >
                    <Input
                      id={`service-${i}-title`}
                      maxLength={60}
                      placeholder="e.g. Payment integrations"
                      {...register(`services.${i}.title`)}
                    />
                  </FormField>
                  <FormField
                    label="What the client gets"
                    htmlFor={`service-${i}-description`}
                    error={problems?.description?.message}
                    hint={`${watch(`services.${i}.description`)?.length ?? 0}/240`}
                  >
                    <Textarea
                      id={`service-${i}-description`}
                      rows={2}
                      maxLength={240}
                      {...register(`services.${i}.description`)}
                    />
                  </FormField>
                  {mode.editing && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="justify-self-start"
                      aria-label={`Remove service ${i + 1}`}
                      onClick={() => {
                        services.remove(i);
                        // The clicked button is gone: keep keyboard focus in this card.
                        requestAnimationFrame(() => document.getElementById("add-service")?.focus());
                      }}
                    >
                      <Trash2 /> Remove
                    </Button>
                  )}
                </div>
              );
            })}
            {mode.editing && (
              <Button
                id="add-service"
                type="button"
                variant="outline"
                size="sm"
                className="justify-self-start"
                // Stays focusable at the limit, so focus isn't lost; the label says why.
                aria-disabled={services.fields.length >= MAX_SERVICES}
                onClick={() => {
                  if (services.fields.length < MAX_SERVICES) services.append({ title: "", description: "" });
                }}
              >
                <Plus />
                {services.fields.length < MAX_SERVICES ? "Add a service" : `Limit of ${MAX_SERVICES} reached`}
              </Button>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Contact details</CardTitle>
            <CardDescription>Private unless you choose to show them.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <FormField label="Contact email" htmlFor="contactEmail" error={errors.contactEmail?.message}>
              <Input type="email" {...field("contactEmail")} />
            </FormField>
            <FormField label="Phone" htmlFor="phone" error={errors.phone?.message}>
              <Input type="tel" {...field("phone")} />
            </FormField>
            <Controller
              control={control}
              name="showContactDetails"
              render={({ field: f }) => (
                <label className="flex items-center justify-between gap-3 text-sm">
                  Show on public portfolio
                  <Switch checked={f.value} onCheckedChange={f.onChange} />
                </label>
              )}
            />
          </CardContent>
        </Card>
      </EditableFieldset>
      <DiscardChangesDialog {...mode.discardDialog} />
    </form>
  );
};
