import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { z } from "zod";

import { getErrorMessage, getFieldErrors } from "@/shared/api/errors";
import { DiscardChangesDialog, EditableFieldset, EditActions } from "@/shared/components/edit-mode";
import { FileInput } from "@/shared/components/file-input";
import { FormField } from "@/shared/components/form-field";
import { PageHeader } from "@/shared/components/page-header";
import { ErrorState, LoadingState } from "@/shared/components/states";
import { useEditMode } from "@/shared/hooks/use-edit-mode";
import { toFormData } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";

import {
  MAX_BANNER_IMAGES,
  type Project,
  useAddProjectBannersMutation,
  useAddProjectImagesMutation,
  useCreateProjectMutation,
  useProjectQuery,
  useRemoveProjectBannerMutation,
  useRemoveProjectImageMutation,
  useSetProjectCoverMutation,
  useUpdateProjectMutation,
} from "../api";
import { GalleryField } from "../components/gallery-field";
import { ReadOnlyNote } from "../components/workspace-access";
import { useWorkspaceAccess } from "../hooks/use-workspace-access";

const httpUrl = z.url({ protocol: /^https?$/, error: "Enter a full http(s) URL." });

const schema = z.object({
  title: z.string().trim().min(2, "Give the project a title.").max(200),
  description: z.string().trim().min(10, "Describe the project (10+ characters).").max(10_000),
  gitRepoLink: httpUrl,
  projectLink: z.union([z.literal(""), httpUrl]),
  technologies: z.string().trim().min(1, "List the technologies, comma-separated.").max(1000),
  stack: z.string().trim().min(1, "Choose a stack.").max(100),
  deployed: z.enum(["Yes", "No"]),
  status: z.enum(["draft", "published"]),
});
type Values = z.infer<typeof schema>;

const STACKS = ["Full Stack", "MERN", "MEAN", "Next.js", "React.js", "Frontend", "Backend", "Mobile"];

const BANNER_REQUIRED = "Add a cover image to create the project.";

const EMPTY: Values = {
  title: "",
  description: "",
  gitRepoLink: "",
  projectLink: "",
  technologies: "",
  stack: "",
  deployed: "No",
  status: "draft",
};

const toValues = (p: Project): Values => ({
  title: p.title,
  description: p.description,
  gitRepoLink: p.gitRepoLink,
  projectLink: p.projectLink ?? "",
  technologies: p.technologies,
  stack: p.stack,
  deployed: p.deployed,
  status: p.status,
});

/** Create (`/dashboard/projects/new`) or edit (`/dashboard/projects/:id`) a project. */
export const ProjectEditorPage = () => {
  const { writable } = useWorkspaceAccess();
  const { id } = useParams();
  const isNew = !id || id === "new";
  const navigate = useNavigate();
  const existing = useProjectQuery(id ?? "", { skip: isNew });
  const [create, createState] = useCreateProjectMutation();
  const [update, updateState] = useUpdateProjectMutation();
  const [banner, setBanner] = useState<File | null>(null);
  const [bannerError, setBannerError] = useState<string>();
  const bannerInput = useRef<HTMLInputElement>(null);
  // Gallery edits are held until Save, like every other field.
  const [newImages, setNewImages] = useState<File[]>([]);
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);
  const [addImages, addImagesState] = useAddProjectImagesMutation();
  const [removeImage, removeImageState] = useRemoveProjectImageMutation();
  // Extra banners (after the cover) and the cover choice are held until Save too.
  const [newBanners, setNewBanners] = useState<File[]>([]);
  const [removedBannerIds, setRemovedBannerIds] = useState<string[]>([]);
  const [coverId, setCoverId] = useState<string>();
  const [addBanners, addBannersState] = useAddProjectBannersMutation();
  const [removeBanner, removeBannerState] = useRemoveProjectBannerMutation();
  const [setCover, setCoverState] = useSetProjectCoverMutation();

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: EMPTY });

  useEffect(() => {
    if (existing.data) reset(toValues(existing.data));
  }, [existing.data, reset]);

  const dirty =
    isDirty ||
    !!banner ||
    newImages.length > 0 ||
    removedImageIds.length > 0 ||
    newBanners.length > 0 ||
    removedBannerIds.length > 0 ||
    !!coverId;
  const resetMedia = useCallback(() => {
    setBanner(null);
    setNewImages([]);
    setRemovedImageIds([]);
    setNewBanners([]);
    setRemovedBannerIds([]);
    setCoverId(undefined);
  }, []);
  const discard = useCallback(() => {
    if (isNew) {
      navigate("/dashboard/projects");
      return;
    }
    if (existing.data) reset(toValues(existing.data));
    setBannerError(undefined);
    resetMedia();
  }, [isNew, navigate, existing.data, reset, resetMedia]);
  // New projects are a create form (always editable); existing ones open read-only.
  const mode = useEditMode({ dirty, onDiscard: discard, startEditing: isNew });

  // "Edit" from the projects list (?edit=1): unlock once the project has loaded, then drop the flag.
  const [params, setParams] = useSearchParams();
  const wantsEdit = params.get("edit") === "1";
  const { reset: resetMode } = mode;
  const loadedId = existing.data?._id;
  useEffect(() => {
    if (!wantsEdit || !loadedId) return;
    resetMode(true);
    setParams({}, { replace: true, preventScrollReset: true });
  }, [wantsEdit, loadedId, resetMode, setParams]);

  if (!isNew && existing.isLoading) return <LoadingState />;
  if (!isNew && existing.error)
    return <ErrorState error={existing.error} onRetry={() => void existing.refetch()} />;

  const bannerMissing = isNew && !banner;
  const onSubmit = handleSubmit(
    async (values) => {
      if (bannerMissing) {
        setBannerError(BANNER_REQUIRED);
        // The field sits well below the button, so bring it into view (the input itself is
        // visually hidden, so scroll to its visible label).
        bannerInput.current?.focus({ preventScroll: true });
        bannerInput.current?.closest("label")?.scrollIntoView({ block: "center" });
        return;
      }
      try {
        const body = banner ? toFormData(values, { projectBanner: banner }) : values;
        const saved = isNew ? await create(body).unwrap() : await update({ id, body }).unwrap();

        // Then banners and gallery: removals first (frees room), then one upload per list,
        // then the cover swap (only between saved images).
        let mediaError: string | undefined;
        try {
          const projectId = saved._id;
          for (const imageId of removedBannerIds) await removeBanner({ id: projectId, imageId }).unwrap();
          if (newBanners.length) await addBanners({ id: projectId, files: newBanners }).unwrap();
          if (coverId && !removedBannerIds.includes(coverId)) {
            await setCover({ id: projectId, imageId: coverId }).unwrap();
          }
          for (const imageId of removedImageIds) await removeImage({ id: projectId, imageId }).unwrap();
          if (newImages.length) await addImages({ id: projectId, files: newImages }).unwrap();
        } catch (err) {
          mediaError = getErrorMessage(err);
        }

        mode.done();
        resetMedia();
        if (mediaError) {
          toast.error(
            `${isNew ? "Project created" : "Project saved"}, but some images weren’t updated: ${mediaError}`,
          );
          if (isNew) navigate(`/dashboard/projects/${saved._id}`);
          return;
        }
        toast.success(isNew ? "Project created" : "Project saved");
        if (isNew) navigate("/dashboard/projects");
      } catch (err) {
        for (const [name, message] of Object.entries(getFieldErrors(err))) {
          if (name in EMPTY) setError(name as keyof Values, { message });
        }
        toast.error(getErrorMessage(err));
      }
      // Other fields are invalid too: the form focuses the first one, but flag the image as well.
    },
    () => bannerMissing && setBannerError(BANNER_REQUIRED),
  );

  const field = (name: keyof Values) => ({ id: name, "aria-invalid": !!errors[name], ...register(name) });

  return (
    <form onSubmit={(e) => void onSubmit(e)} className="grid gap-6" noValidate>
      <Button asChild variant="ghost" className="-ml-3 w-fit">
        <Link to="/dashboard/projects">
          <ArrowLeft /> All projects
        </Link>
      </Button>
      <PageHeader
        title={isNew ? "New project" : (existing.data?.title ?? "Edit project")}
        description={!isNew && existing.data ? `Public URL: /project/${existing.data.slug}` : undefined}
        actions={
          writable && (
            <EditActions
              editing={mode.editing}
              dirty={dirty}
              saving={
                createState.isLoading ||
                updateState.isLoading ||
                addImagesState.isLoading ||
                removeImageState.isLoading ||
                addBannersState.isLoading ||
                removeBannerState.isLoading ||
                setCoverState.isLoading
              }
              onEdit={mode.edit}
              onCancel={mode.cancel}
              editLabel="Edit project"
              saveLabel={isNew ? "Create project" : "Save changes"}
              alwaysShowSave={isNew}
            />
          )
        }
      />
      <ReadOnlyNote />

      <EditableFieldset editing={mode.editing} className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card>
          <CardContent className="grid gap-4 pt-6">
            <FormField label="Title" htmlFor="title" required error={errors.title?.message}>
              <Input {...field("title")} />
            </FormField>
            <FormField label="Description" htmlFor="description" required error={errors.description?.message}>
              <Textarea rows={8} {...field("description")} />
            </FormField>
            <FormField
              label="Technologies"
              htmlFor="technologies"
              required
              error={errors.technologies?.message}
              hint="Comma-separated, e.g. React, Node.js, MongoDB"
            >
              <Input {...field("technologies")} />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Repository URL"
                htmlFor="gitRepoLink"
                required
                error={errors.gitRepoLink?.message}
              >
                <Input type="url" placeholder="https://github.com/…" {...field("gitRepoLink")} />
              </FormField>
              <FormField label="Live URL" htmlFor="projectLink" error={errors.projectLink?.message}>
                <Input type="url" placeholder="https://" {...field("projectLink")} />
              </FormField>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="grid gap-4 pt-6">
            <Controller
              control={control}
              name="stack"
              render={({ field: f }) => (
                <FormField label="Stack" htmlFor="stack" required error={errors.stack?.message}>
                  <Select value={f.value} onValueChange={f.onChange}>
                    <SelectTrigger id="stack">
                      <SelectValue placeholder="Choose…" />
                    </SelectTrigger>
                    <SelectContent>
                      {[...new Set([...STACKS, f.value].filter(Boolean))].map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
              )}
            />
            <Controller
              control={control}
              name="deployed"
              render={({ field: f }) => (
                <FormField label="Deployed" htmlFor="deployed">
                  <Select value={f.value} onValueChange={f.onChange}>
                    <SelectTrigger id="deployed">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Yes">Yes, it’s live</SelectItem>
                      <SelectItem value="No">No</SelectItem>
                    </SelectContent>
                  </Select>
                </FormField>
              )}
            />
            <Controller
              control={control}
              name="status"
              render={({ field: f }) => (
                <FormField label="Visibility" htmlFor="status" hint="Drafts never appear on the public site.">
                  <Select value={f.value} onValueChange={f.onChange}>
                    <SelectTrigger id="status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                    </SelectContent>
                  </Select>
                </FormField>
              )}
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Banner images</CardTitle>
            <CardDescription>
              The cover leads the project page and appears on cards and lists. Add up to {MAX_BANNER_IMAGES}{" "}
              more banner images to show after it as a slideshow, and pick any of them as the cover.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <FileInput
              label={isNew ? "Cover image *" : "Cover image"}
              accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
              currentUrl={existing.data?.projectBanner.url}
              value={banner}
              onChange={(file) => {
                setBanner(file);
                setBannerError(undefined);
              }}
              error={bannerError}
              inputRef={bannerInput}
              hint="Up to 5 MB."
              readOnly={!mode.editing}
            />
            <div className="grid content-start gap-2">
              <p className="text-sm font-medium">More banner images</p>
              <GalleryField
                editing={mode.editing}
                max={MAX_BANNER_IMAGES}
                noun="banner image"
                saved={(existing.data?.banners ?? []).filter(
                  (image) => !removedBannerIds.includes(image._id),
                )}
                pending={newBanners}
                onAdd={(files) => setNewBanners((current) => [...current, ...files])}
                onRemovePending={(index) => setNewBanners((current) => current.filter((_, i) => i !== index))}
                onRemoveSaved={(imageId) => {
                  setRemovedBannerIds((current) => [...current, imageId]);
                  setCoverId((current) => (current === imageId ? undefined : current));
                }}
                onMakeCover={(imageId) =>
                  setCoverId((current) => (current === imageId ? undefined : imageId))
                }
                coverId={coverId}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Gallery</CardTitle>
            <CardDescription>
              Screenshots shown on the project page under the banner. Add several at once, or more later.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <GalleryField
              editing={mode.editing}
              saved={(existing.data?.gallery ?? []).filter((image) => !removedImageIds.includes(image._id))}
              pending={newImages}
              onAdd={(files) => setNewImages((current) => [...current, ...files])}
              onRemovePending={(index) => setNewImages((current) => current.filter((_, i) => i !== index))}
              onRemoveSaved={(imageId) => setRemovedImageIds((current) => [...current, imageId])}
            />
          </CardContent>
        </Card>
      </EditableFieldset>
      <DiscardChangesDialog {...mode.discardDialog} />
    </form>
  );
};
