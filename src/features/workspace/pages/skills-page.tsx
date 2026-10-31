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
import { Card } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Progress } from "@/shared/ui/misc";

import {
  type Skill,
  useCreateSkillMutation,
  useDeleteSkillMutation,
  useSkillsQuery,
  useUpdateSkillMutation,
} from "../api";
import { PublishSwitch, RowActions } from "../components/content-controls";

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
  onClose,
}: {
  skill?: Skill;
  open: boolean;
  /** Opened from the row's "Edit" action: start unlocked instead of read-only. */
  editOnOpen?: boolean;
  onClose: () => void;
}) => {
  const [create, createState] = useCreateSkillMutation();
  const [update, updateState] = useUpdateSkillMutation();
  const [icon, setIcon] = useState<File | null>(null);
  const [iconError, setIconError] = useState<string>();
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
        ? toFormData({ ...values, ...(!skill && { status: "published" }) }, { svg: icon })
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
  const [editing, setEditing] = useState<Skill | undefined>();
  const [dialogOpen, setDialogOpen] = useState(false);

  const [editOnOpen, setEditOnOpen] = useState(false);
  const open = (skill?: Skill, edit = false) => {
    setEditing(skill);
    setEditOnOpen(edit);
    setDialogOpen(true);
  };

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Skills"
        description="What you're good at, with a proficiency level."
        actions={
          <Button onClick={() => open()}>
            <Plus /> Add skill
          </Button>
        }
      />
      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : !data?.items.length ? (
        <EmptyState title="No skills yet" description="Add the technologies you work with." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.items.map((skill) => (
            <Card key={skill._id} className="flex flex-col gap-4 p-4">
              <div className="flex items-start gap-3">
                <img src={skill.svg.url} alt="" className="h-10 w-10 shrink-0 object-contain" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{skill.title}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <Progress value={skill.proficiency} className="h-1.5" />
                    <span className="w-9 text-right text-xs text-muted-foreground">{skill.proficiency}%</span>
                  </div>
                </div>
                <RowActions
                  name={skill.title}
                  onView={() => open(skill)}
                  onEdit={() => open(skill, true)}
                  onDelete={() => remove(skill._id).unwrap()}
                />
              </div>
              <PublishSwitch
                label={skill.title}
                status={skill.status}
                onChange={(status) => update({ id: skill._id, body: { status } }).unwrap()}
              />
            </Card>
          ))}
        </div>
      )}
      <SkillDialog
        skill={editing}
        open={dialogOpen}
        editOnOpen={editOnOpen}
        onClose={() => setDialogOpen(false)}
      />
    </div>
  );
};
