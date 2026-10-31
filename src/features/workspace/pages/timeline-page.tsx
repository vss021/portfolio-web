import { zodResolver } from "@hookform/resolvers/zod";
import { Briefcase, ExternalLink, GraduationCap, Plus } from "lucide-react";
import { useCallback, useEffect, useId, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { z } from "zod";

import { getErrorMessage } from "@/shared/api/errors";
import { DetailPanel } from "@/shared/components/detail-panel";
import { DiscardChangesDialog, EditableFieldset, EditActions } from "@/shared/components/edit-mode";
import { FormField } from "@/shared/components/form-field";
import { OptionGroup } from "@/shared/components/option-group";
import { PageHeader } from "@/shared/components/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/shared/components/states";
import { useEditMode } from "@/shared/hooks/use-edit-mode";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";

import {
  type Timeline,
  type TimelineKind,
  useCreateTimelineMutation,
  useDeleteTimelineMutation,
  useTimelinesQuery,
  useUpdateTimelineMutation,
} from "../api";
import { PublishSwitch, RowActions } from "../components/content-controls";

/** Labels follow the kind, so the same form reads naturally for a job and for a degree. */
const KIND = {
  experience: {
    label: "Experience",
    icon: Briefcase,
    title: "Role",
    titlePlaceholder: "e.g. Senior Developer",
    organization: "Company",
    organizationPlaceholder: "e.g. Acme Inc.",
    website: "Company website",
  },
  education: {
    label: "Education",
    icon: GraduationCap,
    title: "Degree or course",
    titlePlaceholder: "e.g. B.Tech Computer Science",
    organization: "Institution",
    organizationPlaceholder: "e.g. State Institute of Technology",
    website: "Institution website",
  },
} satisfies Record<TimelineKind, unknown>;

const schema = z.object({
  kind: z.enum(["experience", "education"]),
  title: z.string().trim().min(1, "Add a title.").max(200),
  organization: z.string().trim().min(1, "Add the name.").max(200),
  organizationUrl: z.union([
    z.literal(""),
    z.url({ protocol: /^https?$/, error: "Enter a full http(s) URL, e.g. https://example.com" }),
  ]),
  description: z.string().trim().min(1, "Add a short description.").max(5000),
  from: z.string().trim().min(1, "When did it start?").max(30),
  to: z.string().trim().max(30),
});
type Values = z.infer<typeof schema>;

const toValues = (item?: Timeline): Values => ({
  kind: item?.kind ?? "experience",
  title: item?.title ?? "",
  organization: item?.organization ?? "",
  organizationUrl: item?.organizationUrl ?? "",
  description: item?.description ?? "",
  from: item?.timeline.from ?? "",
  to: item?.timeline.to ?? "",
});

const period = (item: Timeline) => `${item.timeline.from} – ${item.timeline.to || "Present"}`;

const TimelineDialog = ({
  item,
  open,
  editOnOpen = false,
  onClose,
}: {
  item?: Timeline;
  open: boolean;
  /** Opened from the row's "Edit" action: start unlocked instead of read-only. */
  editOnOpen?: boolean;
  onClose: () => void;
}) => {
  const [create, createState] = useCreateTimelineMutation();
  const [update, updateState] = useUpdateTimelineMutation();
  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    formState: { errors, isDirty },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: toValues() });
  const kind = KIND[watch("kind")];

  const restore = useCallback(() => reset(toValues(item)), [item, reset]);
  // Existing entries open read-only ("Edit" unlocks them); a new entry is a create form.
  const mode = useEditMode({
    dirty: isDirty,
    onDiscard: item ? restore : onClose,
    startEditing: !item,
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
    <>
      <DetailPanel
        open={open}
        onBack={() => mode.guard(onClose)}
        title={!item ? "Add entry" : mode.editing ? "Edit entry" : "Entry details"}
        footer={
          <EditActions
            editing={mode.editing}
            dirty={isDirty}
            saving={createState.isLoading || updateState.isLoading}
            onEdit={mode.edit}
            onCancel={mode.cancel}
            saveLabel={item ? "Save changes" : "Add entry"}
            form={formId}
            alwaysShowSave={!item}
          />
        }
      >
        <form id={formId} onSubmit={(e) => void onSubmit(e)} noValidate>
          <EditableFieldset editing={mode.editing} className="grid gap-4">
            <FormField label="Type" htmlFor="kind">
              <Controller
                control={control}
                name="kind"
                render={({ field }) => (
                  <OptionGroup
                    label="Type"
                    value={field.value}
                    onChange={field.onChange}
                    options={(Object.keys(KIND) as TimelineKind[]).map((value) => {
                      const Icon = KIND[value].icon;
                      return { value, label: KIND[value].label, icon: <Icon /> };
                    })}
                    className="w-fit"
                  />
                )}
              />
            </FormField>
            <FormField label={kind.title} htmlFor="title" required error={errors.title?.message}>
              <Input id="title" placeholder={kind.titlePlaceholder} {...register("title")} />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label={kind.organization}
                htmlFor="organization"
                required
                error={errors.organization?.message}
              >
                <Input
                  id="organization"
                  placeholder={kind.organizationPlaceholder}
                  {...register("organization")}
                />
              </FormField>
              <FormField
                label={kind.website}
                htmlFor="organizationUrl"
                error={errors.organizationUrl?.message}
                hint="Linked from your portfolio."
              >
                <Input
                  id="organizationUrl"
                  type="url"
                  placeholder="https://"
                  {...register("organizationUrl")}
                />
              </FormField>
            </div>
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
        </form>
      </DetailPanel>
      <DiscardChangesDialog {...mode.discardDialog} />
    </>
  );
};

type Filter = "all" | TimelineKind;

export const TimelinePage = () => {
  const { data, isLoading, error, refetch } = useTimelinesQuery({ sort: "sortOrder" });
  const [update] = useUpdateTimelineMutation();
  const [remove] = useDeleteTimelineMutation();
  const [editing, setEditing] = useState<Timeline | undefined>();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");

  const [editOnOpen, setEditOnOpen] = useState(false);
  const open = (item?: Timeline, edit = false) => {
    setEditing(item);
    setEditOnOpen(edit);
    setDialogOpen(true);
  };

  const items = data?.items ?? [];
  const count = (kind: TimelineKind) => items.filter((i) => (i.kind ?? "experience") === kind).length;
  const visible = filter === "all" ? items : items.filter((i) => (i.kind ?? "experience") === filter);

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Timeline"
        description="Your experience and education, shown on your portfolio."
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
      ) : !items.length ? (
        <EmptyState title="Your timeline is empty" description="Add your work experience and education." />
      ) : (
        <>
          <OptionGroup<Filter>
            label="Show"
            value={filter}
            onChange={setFilter}
            className="w-fit"
            options={[
              { value: "all", label: `All (${items.length})` },
              { value: "experience", label: `Experience (${count("experience")})`, icon: <Briefcase /> },
              { value: "education", label: `Education (${count("education")})`, icon: <GraduationCap /> },
            ]}
          />
          {!visible.length ? (
            <EmptyState
              title={`No ${filter} entries yet`}
              description="Add one with the button above, or switch the filter."
            />
          ) : (
            <div className="grid gap-3">
              {visible.map((item) => {
                const meta = KIND[item.kind ?? "experience"];
                const Icon = meta.icon;
                return (
                  <Card key={item._id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
                    <span
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg [&_svg]:h-5 [&_svg]:w-5",
                        item.kind === "education"
                          ? "bg-sky-500/15 text-sky-500"
                          : "bg-primary/15 text-primary",
                      )}
                    >
                      <Icon />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{item.title}</p>
                        <Badge variant="secondary" className="text-[10px]">
                          {meta.label}
                        </Badge>
                      </div>
                      {item.organization && (
                        <p className="text-sm">
                          {item.organizationUrl ? (
                            <a
                              href={item.organizationUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
                            >
                              {item.organization} <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            item.organization
                          )}
                        </p>
                      )}
                      <p className="text-sm text-muted-foreground">{period(item)}</p>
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
                        onView={() => open(item)}
                        onEdit={() => open(item, true)}
                        onDelete={() => remove(item._id).unwrap()}
                      />
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}
      <TimelineDialog
        item={editing}
        open={dialogOpen}
        editOnOpen={editOnOpen}
        onClose={() => setDialogOpen(false)}
      />
    </div>
  );
};
