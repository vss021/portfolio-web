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

import {
  type Tool,
  useCreateToolMutation,
  useDeleteToolMutation,
  useToolsQuery,
  useUpdateToolMutation,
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

const schema = z.object({ name: z.string().trim().min(1, "Name the tool.").max(100) });
type Values = z.infer<typeof schema>;

const ToolDialog = ({
  tool,
  open,
  editOnOpen = false,
  readOnly = false,
  onClose,
}: {
  tool?: Tool;
  open: boolean;
  /** Opened from the row's "Edit" action: start unlocked instead of read-only. */
  editOnOpen?: boolean;
  /** Workspace is read-only: details only, no Edit. */
  readOnly?: boolean;
  onClose: () => void;
}) => {
  const [create, createState] = useCreateToolMutation();
  const [update, updateState] = useUpdateToolMutation();
  const [icon, setIcon] = useState<File | null>(null);
  const [iconError, setIconError] = useState<string>();
  const [publish, setPublish] = useState(true);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { name: "" } });

  const restore = useCallback(() => {
    reset({ name: tool?.name ?? "" });
    setIcon(null);
    setIconError(undefined);
    setPublish(true);
  }, [tool, reset]);
  const dirty = isDirty || !!icon;
  // Existing tools open read-only ("Edit" unlocks them); a new tool is a create form.
  const mode = useEditMode({
    dirty,
    onDiscard: tool ? restore : onClose,
    startEditing: !tool,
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
    if (!tool && !icon) {
      setIconError("An icon is required.");
      return;
    }
    try {
      const body = icon
        ? toFormData({ ...values, ...(!tool && { status: publish ? "published" : "draft" }) }, { svg: icon })
        : values;
      if (tool) await update({ id: tool._id, body }).unwrap();
      else await create(body).unwrap();
      mode.done();
      toast.success(tool ? "Tool updated" : "Tool added");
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
        title={!tool ? "Add tool" : mode.editing ? "Edit tool" : "Tool details"}
        footer={
          readOnly ? undefined : (
            <EditActions
              editing={mode.editing}
              dirty={dirty}
              saving={createState.isLoading || updateState.isLoading}
              onEdit={mode.edit}
              onCancel={mode.cancel}
              saveLabel={tool ? "Save changes" : "Add tool"}
              form={formId}
              alwaysShowSave={!tool}
            />
          )
        }
      >
        <form id={formId} onSubmit={(e) => void onSubmit(e)} noValidate>
          <EditableFieldset editing={mode.editing} className="grid gap-4">
            <FormField label="Name" htmlFor="name" required error={errors.name?.message}>
              <Input id="name" placeholder="e.g. VS Code" {...register("name")} />
            </FormField>
            <FileInput
              label={tool ? "Icon" : "Icon *"}
              accept="image/svg+xml,image/png,image/jpeg,image/webp"
              currentUrl={tool?.svg.url}
              value={icon}
              onChange={(f) => {
                setIcon(f);
                setIconError(undefined);
              }}
              error={iconError}
              hint="SVG or PNG, up to 1 MB."
              readOnly={!mode.editing}
            />
            {!tool && <PublishOnCreateField checked={publish} onChange={setPublish} />}
          </EditableFieldset>
        </form>
      </DetailPanel>
      <DiscardChangesDialog {...mode.discardDialog} />
    </>
  );
};

export const ToolsPage = () => {
  const { data, isLoading, error, refetch } = useToolsQuery({ sort: "sortOrder" });
  const [update] = useUpdateToolMutation();
  const [remove] = useDeleteToolMutation();
  const { writable, reason } = useWorkspaceAccess();
  const reorder = useReorder("software-applications", data?.items);
  const [editing, setEditing] = useState<Tool | undefined>();
  const [dialogOpen, setDialogOpen] = useState(false);

  const [editOnOpen, setEditOnOpen] = useState(false);
  const open = (tool?: Tool, edit = false) => {
    setEditing(tool);
    setEditOnOpen(edit);
    setDialogOpen(true);
  };
  const labelOf = (id: string) => reorder.items.find((t) => t._id === id)?.name ?? "item";

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Tools & technologies"
        description="Software you use day to day. Drag to set the order visitors see."
        actions={
          <Button onClick={() => open()} disabled={!writable} title={reason}>
            <Plus /> Add tool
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
          title="No tools yet"
          description="Show the software you build with: editors, databases, cloud services."
          action={
            writable && (
              <Button onClick={() => open()}>
                <Plus /> Add tool
              </Button>
            )
          }
        />
      ) : (
        <SortableArea enabled={writable} labelOf={labelOf} onMove={(a, o) => void reorder.moveTo(a, o)}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {reorder.items.map((tool) => (
              <SortableBlock key={tool._id} id={tool._id} label={tool.name} mode={writable ? "on" : "hidden"}>
                {(handle) => (
                  <ContentTile
                    handle={handle}
                    media={<TileMedia src={tool.svg.url} />}
                    title={tool.name}
                    onOpen={() => open(tool)}
                    actions={
                      <RowActions
                        name={tool.name}
                        readOnly={!writable}
                        move={reorder.moveActions(tool._id)}
                        onView={() => open(tool)}
                        onEdit={() => open(tool, true)}
                        onDelete={() => remove(tool._id).unwrap()}
                      />
                    }
                    footer={
                      <PublishSwitch
                        label={tool.name}
                        status={tool.status}
                        disabled={!writable}
                        onChange={(status) => update({ id: tool._id, body: { status } }).unwrap()}
                      />
                    }
                  />
                )}
              </SortableBlock>
            ))}
          </div>
        </SortableArea>
      )}
      <ToolDialog
        tool={editing}
        open={dialogOpen}
        editOnOpen={editOnOpen}
        readOnly={!writable}
        onClose={() => setDialogOpen(false)}
      />
    </div>
  );
};
