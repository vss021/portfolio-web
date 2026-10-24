import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { z } from "zod";

import { getErrorMessage } from "@/shared/api/errors";
import { DiscardChangesDialog, EditableFieldset, EditActions } from "@/shared/components/edit-mode";
import { FileInput } from "@/shared/components/file-input";
import { FormField } from "@/shared/components/form-field";
import { PageHeader } from "@/shared/components/page-header";
import { ErrorState, LoadingState } from "@/shared/components/states";
import { useEditMode } from "@/shared/hooks/use-edit-mode";
import { toFormData } from "@/shared/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Switch } from "@/shared/ui/misc";
import { Textarea } from "@/shared/ui/textarea";

import { type Profile, useProfileQuery, useUpdateProfileMutation } from "../api";

const url = z.union([z.literal(""), z.url({ protocol: /^https?$/, error: "Enter a full http(s) URL." })]);

const schema = z.object({
  fullName: z.string().trim().min(2, "Enter your name.").max(100),
  headline: z.string().trim().max(200),
  aboutMe: z.string().trim().max(5000),
  contactEmail: z.union([z.literal(""), z.email("Enter a valid email.")]),
  phone: z.union([z.literal(""), z.string().regex(/^\+?[\d\s\-()]{7,20}$/, "Enter a valid phone number.")]),
  showContactDetails: z.boolean(),
  portfolioURL: url,
  githubURL: url,
  linkedInURL: url,
  twitterURL: url,
  instagramURL: url,
  facebookURL: url,
  seoTitle: z.string().trim().max(70),
  seoDescription: z.string().trim().max(160),
});
type Values = z.infer<typeof schema>;

const toValues = (p: Profile): Values => ({
  fullName: p.fullName,
  headline: p.headline ?? "",
  aboutMe: p.aboutMe ?? "",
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
  const { data: profile, isLoading, error, refetch } = useProfileQuery();
  const [save, { isLoading: saving }] = useUpdateProfileMutation();
  const [avatar, setAvatar] = useState<File | null>(null);
  const [resume, setResume] = useState<File | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isDirty },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (profile) reset(toValues(profile));
  }, [profile, reset]);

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
      await save(toFormData(values, { avatar, resume })).unwrap();
      setAvatar(null);
      setResume(null);
      mode.done();
      toast.success("Profile saved");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  });

  const field = (name: keyof Values) => ({ id: name, "aria-invalid": !!errors[name], ...register(name) });

  return (
    <form onSubmit={(e) => void onSubmit(e)} className="grid gap-6" noValidate>
      <PageHeader
        title="Profile"
        description="Who you are on your public portfolio."
        actions={
          <EditActions
            editing={mode.editing}
            dirty={dirty}
            saving={saving}
            onEdit={mode.edit}
            onCancel={mode.cancel}
            editLabel="Edit profile"
          />
        }
      />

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
              label="Headline"
              htmlFor="headline"
              error={errors.headline?.message}
              hint="Shown under your name, e.g. “Full-stack developer”."
            >
              <Input {...field("headline")} />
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
              hint="Square image, up to 3 MB."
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
                  : "PDF or DOC, up to 5 MB."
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

        <div className="grid gap-6">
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
          <Card>
            <CardHeader>
              <CardTitle>Search engines</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <FormField
                label="SEO title"
                htmlFor="seoTitle"
                error={errors.seoTitle?.message}
                hint="Up to 70 characters."
              >
                <Input {...field("seoTitle")} />
              </FormField>
              <FormField
                label="SEO description"
                htmlFor="seoDescription"
                error={errors.seoDescription?.message}
                hint="Up to 160 characters."
              >
                <Textarea rows={3} {...field("seoDescription")} />
              </FormField>
            </CardContent>
          </Card>
        </div>
      </EditableFieldset>
      <DiscardChangesDialog {...mode.discardDialog} />
    </form>
  );
};
