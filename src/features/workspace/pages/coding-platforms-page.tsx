import { zodResolver } from "@hookform/resolvers/zod";
import { ExternalLink, Plus } from "lucide-react";
import { useCallback, useEffect, useId, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { z } from "zod";

import { getErrorMessage } from "@/shared/api/errors";
import { DetailPanel } from "@/shared/components/detail-panel";
import { DiscardChangesDialog, EditableFieldset, EditActions } from "@/shared/components/edit-mode";
import { FileInput } from "@/shared/components/file-input";
import { FormField } from "@/shared/components/form-field";
import { PageHeader } from "@/shared/components/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/shared/components/states";
import { useEditMode } from "@/shared/hooks/use-edit-mode";
import { toFormData } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";

import {
  type CodingPlatform,
  useCodingPlatformsQuery,
  useCreateCodingPlatformMutation,
  useDeleteCodingPlatformMutation,
  useUpdateCodingPlatformMutation,
} from "../api";
import {
  ContentTile,
  PublishOnCreateField,
  PublishSwitch,
  RowActions,
  TileMedia,
} from "../components/content-controls";
import { SortableArea, SortableBlock, TruncatedNotice } from "../components/reorder";
import { ReadOnlyNote } from "../components/workspace-access";
import { useReorder } from "../hooks/use-reorder";
import { useWorkspaceAccess } from "../hooks/use-workspace-access";

const schema = z.object({
  name: z.string().trim().min(1, "Name the platform.").max(100),
  profileUrl: z.url({ protocol: /^https?$/, error: "Enter a full http(s) URL." }),
  highlight: z.string().trim().max(60, "Up to 60 characters."),
  description: z.string().trim().max(300, "Up to 300 characters."),
});
type Values = z.infer<typeof schema>;

const toValues = (p?: CodingPlatform): Values => ({
  name: p?.name ?? "",
  profileUrl: p?.profileUrl ?? "",
  highlight: p?.highlight ?? "",
  description: p?.description ?? "",
});

const PlatformDialog = ({
  platform,
  open,
  editOnOpen = false,
  readOnly = false,
  onClose,
}: {
  platform?: CodingPlatform;
  open: boolean;
  /** Opened from the row's "Edit" action: start unlocked instead of read-only. */
  editOnOpen?: boolean;
  /** Workspace is read-only: details only, no Edit. */
  readOnly?: boolean;
  onClose: () => void;
}) => {
  const [create, createState] = useCreateCodingPlatformMutation();
  const [update, updateState] = useUpdateCodingPlatformMutation();
  const [icon, setIcon] = useState<File | null>(null);
  const [iconError, setIconError] = useState<string>();
  const [publish, setPublish] = useState(true);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: toValues() });

  const restore = useCallback(() => {
    reset(toValues(platform));
    setIcon(null);
    setIconError(undefined);
    setPublish(true);
  }, [platform, reset]);
  const dirty = isDirty || !!icon;
  // Existing platforms open read-only ("Edit" unlocks them); a new one is a create form.
  const mode = useEditMode({
    dirty,
    onDiscard: platform ? restore : onClose,
    startEditing: !platform,
    active: open,
  });
  const { reset: resetMode } = mode;
  const formId = useId();

  useEffect(() => {
    if (open) {
      restore();
      resetMode(editOnOpen || undefined);
    }
  }, [open, editOnOpen, restore, resetMode]);

  const onSubmit = handleSubmit(async (values) => {
    if (!platform && !icon) {
      setIconError("An icon is required.");
      return;
    }
    try {
      const body = icon
        ? toFormData({ ...values, ...(!platform && { status: publish ? "published" : "draft" }) }, { icon })
        : values;
      if (platform) await update({ id: platform._id, body }).unwrap();
      else await create(body).unwrap();
      mode.done();
      toast.success(platform ? "Platform updated" : "Platform added");
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  });

  return (
    <>
      <DetailPanel
        open={open}
        onBack={() => mode.guard(onClose)}
        title={!platform ? "Add platform" : mode.editing ? "Edit platform" : "Platform details"}
        footer={
          readOnly ? undefined : (
            <EditActions
              editing={mode.editing}
              dirty={dirty}
              saving={createState.isLoading || updateState.isLoading}
              onEdit={mode.edit}
              onCancel={mode.cancel}
              saveLabel={platform ? "Save changes" : "Add platform"}
              form={formId}
              alwaysShowSave={!platform}
            />
          )
        }
      >
        <form id={formId} onSubmit={(e) => void onSubmit(e)} noValidate>
          <EditableFieldset editing={mode.editing} className="grid gap-4">
            <FormField label="Name" htmlFor="name" required error={errors.name?.message}>
              <Input id="name" placeholder="e.g. LeetCode" {...register("name")} />
            </FormField>
            <FormField label="Profile URL" htmlFor="profileUrl" required error={errors.profileUrl?.message}>
              <Input
                id="profileUrl"
                type="url"
                placeholder="https://leetcode.com/u/your-name/"
                {...register("profileUrl")}
              />
            </FormField>
            <FormField
              label="Highlight"
              htmlFor="highlight"
              error={errors.highlight?.message}
              hint="Short stat, e.g. “600+ problems solved”. The number also counts toward “Problems solved” in About."
            >
              <Input id="highlight" placeholder="600+ problems solved" {...register("highlight")} />
            </FormField>
            <FormField label="Description" htmlFor="description" error={errors.description?.message}>
              <Textarea id="description" rows={3} {...register("description")} />
            </FormField>
            <FileInput
              label={platform ? "Icon" : "Icon *"}
              accept="image/svg+xml,image/png,image/jpeg,image/webp"
              currentUrl={platform?.icon.url}
              value={icon}
              onChange={(f) => {
                setIcon(f);
                setIconError(undefined);
              }}
              error={iconError}
              hint="Square logo, SVG or PNG, up to 2 MB."
              readOnly={!mode.editing}
            />
            {!platform && <PublishOnCreateField checked={publish} onChange={setPublish} />}
          </EditableFieldset>
        </form>
      </DetailPanel>
      <DiscardChangesDialog {...mode.discardDialog} />
    </>
  );
};

export const CodingPlatformsPage = () => {
  const { data, isLoading, error, refetch } = useCodingPlatformsQuery({ sort: "sortOrder" });
  const [update] = useUpdateCodingPlatformMutation();
  const [remove] = useDeleteCodingPlatformMutation();
  const { writable, reason } = useWorkspaceAccess();
  const reorder = useReorder("coding-platforms", data?.items);
  const [editing, setEditing] = useState<CodingPlatform | undefined>();
  const [dialogOpen, setDialogOpen] = useState(false);

  const [editOnOpen, setEditOnOpen] = useState(false);
  const open = (platform?: CodingPlatform, edit = false) => {
    setEditing(platform);
    setEditOnOpen(edit);
    setDialogOpen(true);
  };
  const labelOf = (id: string) => reorder.items.find((p) => p._id === id)?.name ?? "item";

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Coding platforms"
        description="Practice and competitive-programming profiles shown on your portfolio. Drag to set their order."
        actions={
          <Button onClick={() => open()} disabled={!writable} title={reason}>
            <Plus /> Add platform
          </Button>
        }
      />
      <ReadOnlyNote />
      {data && <TruncatedNotice shown={data.items.length} total={data.meta.total} />}
      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : !data?.items.length ? (
        <EmptyState
          title="No platforms yet"
          description="Add LeetCode, GeeksforGeeks, CodeChef and more."
          action={
            writable && (
              <Button onClick={() => open()}>
                <Plus /> Add platform
              </Button>
            )
          }
        />
      ) : (
        <SortableArea enabled={writable} labelOf={labelOf} onMove={(a, o) => void reorder.moveTo(a, o)}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {reorder.items.map((platform) => (
              <SortableBlock
                key={platform._id}
                id={platform._id}
                label={platform.name}
                mode={writable ? "on" : "hidden"}
              >
                {(handle) => (
                  <ContentTile
                    handle={handle}
                    media={<TileMedia src={platform.icon.url} round />}
                    title={platform.name}
                    onOpen={() => open(platform)}
                    meta={
                      <>
                        {platform.highlight && (
                          <p className="truncate text-sm text-muted-foreground">{platform.highlight}</p>
                        )}
                        <a
                          href={platform.profileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex max-w-full items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                        >
                          <span className="truncate">
                            {platform.profileUrl.replace(/^https?:\/\/(www\.)?/, "")}
                          </span>
                          <ExternalLink aria-hidden className="h-3 w-3 shrink-0" />
                          <span className="sr-only">(opens in a new tab)</span>
                        </a>
                      </>
                    }
                    actions={
                      <RowActions
                        name={platform.name}
                        readOnly={!writable}
                        move={reorder.moveActions(platform._id)}
                        onView={() => open(platform)}
                        onEdit={() => open(platform, true)}
                        onDelete={() => remove(platform._id).unwrap()}
                      />
                    }
                    footer={
                      <PublishSwitch
                        label={platform.name}
                        status={platform.status}
                        disabled={!writable}
                        onChange={(status) => update({ id: platform._id, body: { status } }).unwrap()}
                      />
                    }
                  />
                )}
              </SortableBlock>
            ))}
          </div>
        </SortableArea>
      )}
      <PlatformDialog
        platform={editing}
        open={dialogOpen}
        editOnOpen={editOnOpen}
        readOnly={!writable}
        onClose={() => setDialogOpen(false)}
      />
    </div>
  );
};
