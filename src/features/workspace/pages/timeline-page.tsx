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
import { TableFrame } from "@/shared/components/panel";
import { EmptyState, ErrorState, LoadingState } from "@/shared/components/states";
import { useEditMode } from "@/shared/hooks/use-edit-mode";
import { useListParams } from "@/shared/hooks/use-list-params";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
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
import { PublishOnCreateField, PublishSwitch, RowActions } from "../components/content-controls";
import { SortableArea, SortableBlock, TruncatedNotice } from "../components/reorder";
import { ReadOnlyNote } from "../components/workspace-access";
import { useReorder } from "../hooks/use-reorder";
import { useWorkspaceAccess } from "../hooks/use-workspace-access";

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
  organization: z.string().trim().max(200),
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
  readOnly = false,
  defaultKind = "experience",
  onClose,
}: {
  item?: Timeline;
  open: boolean;
  /** Opened from the row's "Edit" action: start unlocked instead of read-only. */
  editOnOpen?: boolean;
  /** Workspace is read-only: details only, no Edit. */
  readOnly?: boolean;
  /** New entries start as this kind (the filter in use). */
  defaultKind?: TimelineKind;
  onClose: () => void;
}) => {
  const [create, createState] = useCreateTimelineMutation();
  const [update, updateState] = useUpdateTimelineMutation();
  const [publish, setPublish] = useState(true);
  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    formState: { errors, isDirty },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: toValues() });
  const kind = KIND[watch("kind")];

  const restore = useCallback(() => {
    reset(item ? toValues(item) : { ...toValues(), kind: defaultKind });
    setPublish(true);
  }, [item, defaultKind, reset]);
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
      else await create({ ...values, status: publish ? "published" : "draft" }).unwrap();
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
          readOnly ? undefined : (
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
          )
        }
      >
        <form id={formId} onSubmit={(e) => void onSubmit(e)} noValidate>
          <EditableFieldset editing={mode.editing} className="grid gap-4">
            {/* The radiogroup names itself ("Type"); the visible caption is decorative. */}
            <div className="grid content-start gap-1.5">
              <span aria-hidden className="text-sm font-medium leading-none">
                Type
              </span>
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
            </div>
            <FormField label={kind.title} htmlFor="title" required error={errors.title?.message}>
              <Input id="title" placeholder={kind.titlePlaceholder} {...register("title")} />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label={kind.organization}
                htmlFor="organization"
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
            {!item && <PublishOnCreateField checked={publish} onChange={setPublish} />}
          </EditableFieldset>
        </form>
      </DetailPanel>
      <DiscardChangesDialog {...mode.discardDialog} />
    </>
  );
};

type Filter = "all" | TimelineKind;

const kindOf = (item: Timeline): TimelineKind => item.kind ?? "experience";

/** One kind's entries, reorderable among themselves (visitors see the kinds separately). */
const TimelineGroup = ({
  kind,
  items,
  writable,
  reorder,
  onOpen,
}: {
  kind: TimelineKind;
  items: Timeline[];
  writable: boolean;
  reorder: ReturnType<typeof useReorder<Timeline>>;
  onOpen: (item: Timeline, edit?: boolean) => void;
}) => {
  const [update] = useUpdateTimelineMutation();
  const [remove] = useDeleteTimelineMutation();
  const meta = KIND[kind];
  const Icon = meta.icon;
  const labelOf = (id: string) => items.find((i) => i._id === id)?.title ?? "entry";

  return (
    <section aria-labelledby={`timeline-${kind}`} className="grid gap-3">
      <h2 id={`timeline-${kind}`} className="flex items-center gap-2 font-semibold">
        <Icon aria-hidden className="h-4 w-4 text-muted-foreground" /> {meta.label}
        <span className="text-sm font-normal text-muted-foreground">({items.length})</span>
      </h2>
      <SortableArea enabled={writable} labelOf={labelOf} onMove={(a, o) => void reorder.moveTo(a, o)}>
        <TableFrame className="divide-y">
          {items.map((item) => (
            <SortableBlock
              key={item._id}
              id={item._id}
              label={item.title}
              mode={writable ? "on" : "hidden"}
              className="rounded-none bg-card"
            >
              {(handle) => (
                <article className="flex flex-col gap-3 p-[var(--card-pad)] sm:flex-row sm:items-start">
                  <div className="flex items-start gap-2">
                    {handle}
                    <span
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-md [&_svg]:h-5 [&_svg]:w-5",
                        kind === "education"
                          ? "bg-sky-500/15 text-sky-700 dark:text-sky-400"
                          : "bg-primary/15 text-primary",
                      )}
                    >
                      <Icon />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onOpen(item)}
                      className="text-left font-medium hover:underline"
                    >
                      {item.title}
                    </button>
                    {item.organization && (
                      <p className="text-sm">
                        {item.organizationUrl ? (
                          <a
                            href={item.organizationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
                          >
                            {item.organization} <ExternalLink aria-hidden className="h-3 w-3" />
                            <span className="sr-only">(opens in a new tab)</span>
                          </a>
                        ) : (
                          item.organization
                        )}
                      </p>
                    )}
                    <p className="text-sm tabular-nums text-muted-foreground">{period(item)}</p>
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <PublishSwitch
                      label={item.title}
                      status={item.status}
                      disabled={!writable}
                      onChange={(status) => update({ id: item._id, body: { status } }).unwrap()}
                    />
                    <RowActions
                      name={item.title}
                      readOnly={!writable}
                      move={reorder.moveActions(item._id, items)}
                      onView={() => onOpen(item)}
                      onEdit={() => onOpen(item, true)}
                      onDelete={() => remove(item._id).unwrap()}
                    />
                  </div>
                </article>
              )}
            </SortableBlock>
          ))}
        </TableFrame>
      </SortableArea>
    </section>
  );
};

const SORTS = ["sortOrder"] as const;

export const TimelinePage = () => {
  const { params, sort, setFilter } = useListParams({ sorts: SORTS });
  const kindParam = params.get("kind");
  const filter: Filter = kindParam === "experience" || kindParam === "education" ? kindParam : "all";
  const { data, isLoading, error, refetch } = useTimelinesQuery({ sort });
  const { writable, reason } = useWorkspaceAccess();
  const reorder = useReorder("timelines", data?.items);
  const [editing, setEditing] = useState<Timeline | undefined>();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editOnOpen, setEditOnOpen] = useState(false);
  const open = (item?: Timeline, edit = false) => {
    setEditing(item);
    setEditOnOpen(edit);
    setDialogOpen(true);
  };

  const items = reorder.items;
  const ofKind = (kind: TimelineKind) => items.filter((i) => kindOf(i) === kind);
  const kinds: TimelineKind[] = filter === "all" ? ["experience", "education"] : [filter];
  const groups = kinds.map((kind) => ({ kind, items: ofKind(kind) })).filter((g) => g.items.length > 0);

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Timeline"
        description="Your experience and education, shown on your portfolio. Drag entries to set their order."
        actions={
          <Button onClick={() => open()} disabled={!writable} title={reason}>
            <Plus /> Add entry
          </Button>
        }
      />
      <ReadOnlyNote />
      {data && <TruncatedNotice shown={data.items.length} total={data.meta.total} />}
      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : !items.length ? (
        <EmptyState
          title="Your timeline is empty"
          description="Add your work experience and education. Visitors read it as your career story."
          action={
            writable && (
              <Button onClick={() => open()}>
                <Plus /> Add entry
              </Button>
            )
          }
        />
      ) : (
        <>
          <OptionGroup<Filter>
            label="Show"
            value={filter}
            onChange={(v) => setFilter({ kind: v === "all" ? undefined : v })}
            className="w-fit"
            options={[
              { value: "all", label: `All (${items.length})` },
              {
                value: "experience",
                label: `Experience (${ofKind("experience").length})`,
                icon: <Briefcase />,
              },
              {
                value: "education",
                label: `Education (${ofKind("education").length})`,
                icon: <GraduationCap />,
              },
            ]}
          />
          {!groups.length ? (
            <EmptyState
              title={`No ${filter} entries yet`}
              description="Add one with the button above, or switch the filter."
            />
          ) : (
            groups.map((g) => (
              <TimelineGroup
                key={g.kind}
                kind={g.kind}
                items={g.items}
                writable={writable}
                reorder={reorder}
                onOpen={open}
              />
            ))
          )}
        </>
      )}
      <TimelineDialog
        item={editing}
        open={dialogOpen}
        editOnOpen={editOnOpen}
        readOnly={!writable}
        defaultKind={filter === "all" ? "experience" : filter}
        onClose={() => setDialogOpen(false)}
      />
    </div>
  );
};
