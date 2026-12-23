import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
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
import { Progress } from "@/shared/ui/misc";

import {
  type Skill,
  useCreateSkillMutation,
  useDeleteSkillMutation,
  useSkillsQuery,
  useUpdateSkillMutation,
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
  title: z.string().trim().min(1, "Name the skill.").max(100),
  proficiency: z.coerce.number<string>().int().min(0, "0–100").max(100, "0–100"),
});
type Values = z.input<typeof schema>;

const ICON_ACCEPT = "image/svg+xml,image/png,image/jpeg,image/webp";

const SkillDialog = ({
  skill,
  open,
  editOnOpen = false,
  readOnly = false,
  onClose,
}: {
  skill?: Skill;
  open: boolean;
  /** Opened from the row's "Edit" action: start unlocked instead of read-only. */
  editOnOpen?: boolean;
  /** Workspace is read-only: details only, no Edit. */
  readOnly?: boolean;
  onClose: () => void;
}) => {
  const [create, createState] = useCreateSkillMutation();
  const [update, updateState] = useUpdateSkillMutation();
  const [icon, setIcon] = useState<File | null>(null);
  const [iconError, setIconError] = useState<string>();
  const [publish, setPublish] = useState(true);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<Values, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", proficiency: "70" },
  });

  const restore = useCallback(() => {
    reset({ title: skill?.title ?? "", proficiency: String(skill?.proficiency ?? 70) });
    setIcon(null);
    setIconError(undefined);
    setPublish(true);
  }, [skill, reset]);
  const dirty = isDirty || !!icon;
  // Existing skills open read-only ("Edit" unlocks them); a new skill is a create form.
  const mode = useEditMode({
    dirty,
    onDiscard: skill ? restore : onClose,
    startEditing: !skill,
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
    if (!skill && !icon) {
      setIconError("An icon is required.");
      return;
    }
    try {
      const body = icon
        ? toFormData({ ...values, ...(!skill && { status: publish ? "published" : "draft" }) }, { svg: icon })
        : values;
      if (skill) await update({ id: skill._id, body }).unwrap();
      else await create(body).unwrap();
      mode.done();
      toast.success(skill ? "Skill updated" : "Skill added");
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
        title={!skill ? "Add skill" : mode.editing ? "Edit skill" : "Skill details"}
        footer={
          readOnly ? undefined : (
            <EditActions
              editing={mode.editing}
              dirty={dirty}
              saving={createState.isLoading || updateState.isLoading}
              onEdit={mode.edit}
              onCancel={mode.cancel}
              saveLabel={skill ? "Save changes" : "Add skill"}
              form={formId}
              alwaysShowSave={!skill}
            />
          )
        }
      >
        <form id={formId} onSubmit={(e) => void onSubmit(e)} noValidate>
          <EditableFieldset editing={mode.editing} className="grid gap-4">
            <FormField label="Skill" htmlFor="title" required error={errors.title?.message}>
              <Input id="title" placeholder="e.g. TypeScript" {...register("title")} />
            </FormField>
            <FormField label="Proficiency (0–100)" htmlFor="proficiency" error={errors.proficiency?.message}>
              <Input id="proficiency" type="number" min={0} max={100} {...register("proficiency")} />
            </FormField>
            <FileInput
              label={skill ? "Icon" : "Icon *"}
              accept={ICON_ACCEPT}
              currentUrl={skill?.svg.url}
              value={icon}
              onChange={(f) => {
                setIcon(f);
                setIconError(undefined);
              }}
              error={iconError}
              hint="SVG or PNG, up to 1 MB."
              readOnly={!mode.editing}
            />
            {!skill && <PublishOnCreateField checked={publish} onChange={setPublish} />}
          </EditableFieldset>
        </form>
      </DetailPanel>
      <DiscardChangesDialog {...mode.discardDialog} />
    </>
  );
};

export const SkillsPage = () => {
  const { data, isLoading, error, refetch } = useSkillsQuery({ sort: "sortOrder" });
  const [update] = useUpdateSkillMutation();
  const [remove] = useDeleteSkillMutation();
  const { writable, reason } = useWorkspaceAccess();
  const reorder = useReorder("skills", data?.items);
  const [editing, setEditing] = useState<Skill | undefined>();
  const [dialogOpen, setDialogOpen] = useState(false);

  const [editOnOpen, setEditOnOpen] = useState(false);
  const open = (skill?: Skill, edit = false) => {
    setEditing(skill);
    setEditOnOpen(edit);
    setDialogOpen(true);
  };
  const labelOf = (id: string) => reorder.items.find((s) => s._id === id)?.title ?? "item";

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Skills"
        description="What you're good at, with a proficiency level. Drag to set the order visitors see."
        actions={
          <Button onClick={() => open()} disabled={!writable} title={reason}>
            <Plus /> Add skill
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
          title="No skills yet"
          description="Add the technologies you work with and how well you know each."
          action={
            writable && (
              <Button onClick={() => open()}>
                <Plus /> Add skill
              </Button>
            )
          }
        />
      ) : (
        <SortableArea enabled={writable} labelOf={labelOf} onMove={(a, o) => void reorder.moveTo(a, o)}>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {reorder.items.map((skill) => (
              <SortableBlock
                key={skill._id}
                id={skill._id}
                label={skill.title}
                mode={writable ? "on" : "hidden"}
              >
                {(handle) => (
                  <ContentTile
                    handle={handle}
                    media={<TileMedia src={skill.svg.url} />}
                    title={skill.title}
                    onOpen={() => open(skill)}
                    meta={
                      <div className="mt-2 flex items-center gap-2">
                        <Progress
                          value={skill.proficiency}
                          className="h-1.5"
                          aria-label={`${skill.title} proficiency`}
                        />
                        <span className="w-9 text-right text-xs tabular-nums text-muted-foreground">
                          {skill.proficiency}%
                        </span>
                      </div>
                    }
                    actions={
                      <RowActions
                        name={skill.title}
                        readOnly={!writable}
                        move={reorder.moveActions(skill._id)}
                        onView={() => open(skill)}
                        onEdit={() => open(skill, true)}
                        onDelete={() => remove(skill._id).unwrap()}
                      />
                    }
                    footer={
                      <PublishSwitch
                        label={skill.title}
                        status={skill.status}
                        disabled={!writable}
                        onChange={(status) => update({ id: skill._id, body: { status } }).unwrap()}
                      />
                    }
                  />
                )}
              </SortableBlock>
            ))}
          </div>
        </SortableArea>
      )}
      <SkillDialog
        skill={editing}
        open={dialogOpen}
        editOnOpen={editOnOpen}
        readOnly={!writable}
        onClose={() => setDialogOpen(false)}
      />
    </div>
  );
};
