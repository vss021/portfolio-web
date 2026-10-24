import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { z } from "zod";

import { getErrorMessage } from "@/shared/api/errors";
import { DiscardChangesDialog, EditableFieldset, EditActions } from "@/shared/components/edit-mode";
import { FormField } from "@/shared/components/form-field";
import { PageHeader } from "@/shared/components/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/shared/components/states";
import { useEditMode } from "@/shared/hooks/use-edit-mode";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";

import {
  type Timeline,
  useCreateTimelineMutation,
  useDeleteTimelineMutation,
  useTimelinesQuery,
  useUpdateTimelineMutation,
} from "../api";
import { PublishSwitch, RowActions } from "../components/content-controls";

const schema = z.object({
  title: z.string().trim().min(1, "Add a title.").max(200),
  description: z.string().trim().min(1, "Add a short description.").max(5000),
  from: z.string().trim().min(1, "When did it start?").max(30),
  to: z.string().trim().max(30),
});
type Values = z.infer<typeof schema>;

const TimelineDialog = ({ item, open, onClose }: { item?: Timeline; open: boolean; onClose: () => void }) => {
  const [create, createState] = useCreateTimelineMutation();
  const [update, updateState] = useUpdateTimelineMutation();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  const restore = useCallback(
    () =>
      reset({
        title: item?.title ?? "",
        description: item?.description ?? "",
        from: item?.timeline.from ?? "",
        to: item?.timeline.to ?? "",
      }),
    [item, reset],
  );
  // Existing entries open read-only ("Edit" unlocks them); a new entry is a create form.
  const mode = useEditMode({ dirty: isDirty, onDiscard: item ? restore : onClose, startEditing: !item });
  const { reset: resetMode } = mode;

  useEffect(() => {
    if (open) {
      restore();
      resetMode();
    }
  }, [open, restore, resetMode]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (item) await update({ id: item._id, body: values }).unwrap();
      else await create({ ...values, status: "published" }).unwrap();
      mode.done();
      toast.success(item ? "Entry updated" : "Entry added");
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  });

  return (
    <Dialog open={open} onOpenChange={(o) => !o && mode.guard(onClose)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{!item ? "Add entry" : mode.editing ? "Edit entry" : "Entry details"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={(e) => void onSubmit(e)} className="grid gap-4" noValidate>
          <EditableFieldset editing={mode.editing} className="grid gap-4">
            <FormField label="Title" htmlFor="title" required error={errors.title?.message}>
              <Input id="title" placeholder="e.g. Senior Developer at Acme" {...register("title")} />
            </FormField>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="From" htmlFor="from" required error={errors.from?.message}>
                <Input id="from" placeholder="2021" {...register("from")} />
              </FormField>
              <FormField label="To" htmlFor="to" error={errors.to?.message} hint="Empty = Present">
                <Input id="to" placeholder="Present" {...register("to")} />
              </FormField>
            </div>
            <FormField label="Description" htmlFor="description" required error={errors.description?.message}>
              <Textarea id="description" rows={4} {...register("description")} />
            </FormField>
          </EditableFieldset>
          <DialogFooter>
            <EditActions
              editing={mode.editing}
              dirty={isDirty}
              saving={createState.isLoading || updateState.isLoading}
              onEdit={mode.edit}
              onCancel={mode.cancel}
              onClose={onClose}
              saveLabel={item ? "Save changes" : "Add entry"}
              alwaysShowSave={!item}
            />
          </DialogFooter>
        </form>
      </DialogContent>
      <DiscardChangesDialog {...mode.discardDialog} />
    </Dialog>
  );
};

export const TimelinePage = () => {
  const { data, isLoading, error, refetch } = useTimelinesQuery({ sort: "sortOrder" });
  const [update] = useUpdateTimelineMutation();
  const [remove] = useDeleteTimelineMutation();
  const [editing, setEditing] = useState<Timeline | undefined>();
  const [dialogOpen, setDialogOpen] = useState(false);

  const open = (item?: Timeline) => {
    setEditing(item);
    setDialogOpen(true);
  };

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Timeline"
        description="Education and experience, shown in order on your portfolio."
        actions={
          <Button onClick={() => open()}>
            <Plus /> Add entry
          </Button>
        }
      />
      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : !data?.items.length ? (
        <EmptyState title="Your timeline is empty" description="Add your education and work history." />
      ) : (
        <div className="grid gap-3">
          {data.items.map((item) => (
            <Card key={item._id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{item.title}</p>
                <p className="text-sm text-muted-foreground">
                  {item.timeline.from} – {item.timeline.to ?? "Present"}
                </p>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
              </div>
              <div className="flex items-center gap-3">
                <PublishSwitch
                  label={item.title}
                  status={item.status}
                  onChange={(status) => update({ id: item._id, body: { status } }).unwrap()}
                />
                <RowActions
                  name={item.title}
                  onEdit={() => open(item)}
                  onDelete={() => remove(item._id).unwrap()}
                />
              </div>
            </Card>
          ))}
        </div>
      )}
      <TimelineDialog item={editing} open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </div>
  );
};
