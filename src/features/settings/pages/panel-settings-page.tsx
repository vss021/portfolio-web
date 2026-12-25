import { Monitor, Moon, PanelLeft, PanelLeftClose, RotateCcw, Rows3, Rows4, Sun } from "lucide-react";
import { type ReactNode, useEffect, useId, useState } from "react";
import { toast } from "react-toastify";

import { usePanelPreferencesContext, useResetPreferencesMutation } from "@/features/preferences";
import { getErrorMessage } from "@/shared/api/errors";
import { ConfirmDialog } from "@/shared/components/confirm-dialog";
import { DiscardChangesDialog, EditableFieldset, EditActions } from "@/shared/components/edit-mode";
import { OptionGroup } from "@/shared/components/option-group";
import { PageHeader } from "@/shared/components/page-header";
import { ACCENTS, DEFAULT_PREFERENCES, type PanelPreferences } from "@/shared/config/panel-preferences";
import { useEditMode } from "@/shared/hooks/use-edit-mode";
import { useRovingRadio } from "@/shared/hooks/use-roving-radio";
import { formatDateTime } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Switch } from "@/shared/ui/switch";

import { SettingsNav } from "../components/settings-nav";

export interface LandingOption {
  value: string;
  label: string;
}

const isSame = (a: PanelPreferences, b: PanelPreferences) =>
  (Object.keys(a) as (keyof PanelPreferences)[]).every((k) => a[k] === b[k]);

const ACCENT_VALUES = ACCENTS.map((a) => a.value);

const AccentPicker = ({
  value,
  onChange,
}: {
  value: PanelPreferences["accent"];
  onChange: (value: PanelPreferences["accent"]) => void;
}) => {
  const radio = useRovingRadio(ACCENT_VALUES, value, onChange);
  return (
    <div role="radiogroup" aria-label="Accent colour" className="flex flex-wrap gap-3">
      {ACCENTS.map((accent, i) => {
        const checked = accent.value === value;
        return (
          <button
            key={accent.value}
            {...radio(i)}
            aria-label={accent.label}
            title={accent.label}
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full ring-offset-2 ring-offset-background transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              checked && "ring-2 ring-foreground",
            )}
            style={{ background: accent.swatch }}
          >
            {checked && <span className="h-2.5 w-2.5 rounded-full bg-white" />}
          </button>
        );
      })}
    </div>
  );
};

/**
 * /dashboard/settings/panel: per-user panel customisation. Every change
 * previews live across the whole dashboard; nothing is stored until Save.
 * `landingOptions` comes from the app's navigation (pages this role can open).
 */
export const PanelSettingsPage = ({ landingOptions = [] }: { landingOptions?: LandingOption[] }) => {
  const { effective: draft, saved, save, saving, setPreview } = usePanelPreferencesContext();
  const [reset, { isLoading: resetting }] = useResetPreferencesMutation();
  const [confirmReset, setConfirmReset] = useState(false);
  const dirty = !isSame(draft, saved);
  const formId = useId();
  // Read-only until "Customize"; while editing, every change previews live across the panel.
  const mode = useEditMode({ dirty, onDiscard: () => setPreview({}) });

  // Leaving the page drops any unsaved preview.
  useEffect(() => () => setPreview({}), [setPreview]);

  const set = <K extends keyof PanelPreferences>(key: K, value: PanelPreferences[K]) => {
    const next = { ...draft, [key]: value };
    setPreview(
      Object.fromEntries(
        (Object.keys(next) as (keyof PanelPreferences)[])
          .filter((k) => next[k] !== saved[k])
          .map((k) => [k, next[k]]),
      ),
    );
  };

  const onSave = async () => {
    const changes = Object.fromEntries(
      (Object.keys(draft) as (keyof PanelPreferences)[])
        .filter((k) => draft[k] !== saved[k])
        .map((k) => [k, draft[k]]),
    ) as Partial<PanelPreferences>;
    if (await save(changes)) {
      setPreview({});
      mode.done();
      toast.success("Panel settings saved");
    }
  };

  const onReset = async () => {
    try {
      await reset().unwrap();
      setPreview({});
      setConfirmReset(false);
      toast.success("Panel settings reset to defaults");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const isDefault = isSame(saved, DEFAULT_PREFERENCES);

  return (
    <div className="grid gap-6 pb-24">
      <PageHeader
        title="Settings"
        description="Your profile, sign-in details and how the panel looks."
        actions={
          <>
            {!mode.editing && (
              <Button variant="ghost" onClick={() => setConfirmReset(true)} disabled={isDefault}>
                <RotateCcw /> Reset to defaults
              </Button>
            )}
            <EditActions
              editing={mode.editing}
              dirty={dirty}
              saving={saving}
              onEdit={mode.edit}
              onCancel={mode.cancel}
              editLabel="Customize"
              form={formId}
            />
          </>
        }
      />
      <SettingsNav />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <form
          id={formId}
          className="min-w-0"
          onSubmit={(e) => {
            e.preventDefault();
            void onSave();
          }}
        >
          <EditableFieldset editing={mode.editing} className="grid content-start gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Appearance</CardTitle>
                <CardDescription>Colours and shapes across the whole dashboard.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6">
                <Setting label="Theme">
                  <OptionGroup
                    label="Theme"
                    variant="cards"
                    value={draft.theme}
                    onChange={(v) => set("theme", v)}
                    options={[
                      {
                        value: "light",
                        label: "Light",
                        icon: <ThemeSwatch mode="light" />,
                        description: "Bright surfaces",
                      },
                      {
                        value: "dark",
                        label: "Dark",
                        icon: <ThemeSwatch mode="dark" />,
                        description: "Easy on the eyes",
                      },
                      {
                        value: "system",
                        label: "System",
                        icon: <ThemeSwatch mode="system" />,
                        description: "Follows your device",
                      },
                    ]}
                  />
                </Setting>

                <Setting label="Accent colour" hint="Buttons, links, focus rings and highlights.">
                  <AccentPicker value={draft.accent} onChange={(v) => set("accent", v)} />
                </Setting>

                <div className="grid gap-6 md:grid-cols-2">
                  <Setting label="Corner radius">
                    <OptionGroup
                      label="Corner radius"
                      value={draft.radius}
                      onChange={(v) => set("radius", v)}
                      options={[
                        { value: "none", label: "None" },
                        { value: "small", label: "Small" },
                        { value: "medium", label: "Medium" },
                        { value: "large", label: "Large" },
                      ]}
                    />
                  </Setting>
                  <Setting label="Text size">
                    <OptionGroup
                      label="Text size"
                      value={draft.fontSize}
                      onChange={(v) => set("fontSize", v)}
                      options={[
                        { value: "small", label: <span className="text-xs">Small</span> },
                        { value: "default", label: "Default" },
                        { value: "large", label: <span className="text-base">Large</span> },
                      ]}
                    />
                  </Setting>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Layout</CardTitle>
                <CardDescription>How much fits on screen and where you start.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6">
                <div className="grid gap-6 md:grid-cols-2">
                  <Setting label="Density" hint="Compact tightens cards and table rows.">
                    <OptionGroup
                      label="Density"
                      value={draft.density}
                      onChange={(v) => set("density", v)}
                      options={[
                        { value: "comfortable", label: "Comfortable", icon: <Rows3 /> },
                        { value: "compact", label: "Compact", icon: <Rows4 /> },
                      ]}
                    />
                  </Setting>
                  <Setting label="Sidebar" hint="Collapsed shows icons only (large screens).">
                    <OptionGroup
                      label="Sidebar"
                      value={draft.sidebar}
                      onChange={(v) => set("sidebar", v)}
                      options={[
                        { value: "expanded", label: "Expanded", icon: <PanelLeft /> },
                        { value: "collapsed", label: "Collapsed", icon: <PanelLeftClose /> },
                      ]}
                    />
                  </Setting>
                </div>
                <Setting label="Start page" hint="Where you land after signing in." htmlFor="landingPage">
                  <Select value={draft.landingPage} onValueChange={(v) => set("landingPage", v)}>
                    <SelectTrigger id="landingPage" className="sm:w-80">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {landingOptions.map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          {o.label}
                        </SelectItem>
                      ))}
                      {!landingOptions.some((o) => o.value === draft.landingPage) && (
                        <SelectItem value={draft.landingPage}>{draft.landingPage}</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </Setting>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Date, time & accessibility</CardTitle>
                <CardDescription>
                  Time zone is set on your profile. Date pickers use this device&apos;s time zone.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6">
                <Setting label="Clock" hint={`Example: ${formatDateTime(new Date())}`}>
                  <OptionGroup
                    label="Clock"
                    value={draft.hourCycle}
                    onChange={(v) => set("hourCycle", v)}
                    options={[
                      { value: "auto", label: "Automatic" },
                      { value: "h12", label: "12-hour" },
                      { value: "h24", label: "24-hour" },
                    ]}
                  />
                </Setting>
                <div className="flex items-start justify-between gap-4 rounded-lg border p-4">
                  <div className="grid gap-1">
                    <Label htmlFor="reduceMotion">Reduce motion</Label>
                    <p className="text-xs text-muted-foreground">
                      Turns off animations and transitions in the dashboard.
                    </p>
                  </div>
                  <Switch
                    id="reduceMotion"
                    checked={draft.reduceMotion}
                    onCheckedChange={(v) => set("reduceMotion", v)}
                  />
                </div>
              </CardContent>
            </Card>
          </EditableFieldset>
        </form>

        <PreviewCard />
      </div>

      {mode.editing && dirty && (
        <div
          role="region"
          aria-label="Unsaved changes"
          className="fixed inset-x-0 bottom-4 z-40 mx-auto flex w-[calc(100%-2rem)] max-w-xl items-center gap-3 rounded-xl border bg-card p-3 shadow-lg lg:left-64"
        >
          <p className="flex-1 text-sm">
            <span className="font-medium">Previewing changes.</span>{" "}
            <span className="hidden text-muted-foreground sm:inline">Save to keep them on every device.</span>
          </p>
          <Button variant="ghost" onClick={mode.cancel}>
            Cancel
          </Button>
          <Button loading={saving} onClick={() => void onSave()}>
            Save
          </Button>
        </div>
      )}

      <DiscardChangesDialog {...mode.discardDialog} />
      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset panel settings?"
        description="Theme, colours, layout and clock go back to the defaults on every device. Your profile is not affected."
        confirmLabel="Reset"
        loading={resetting}
        onConfirm={() => void onReset()}
      />
    </div>
  );
};

const Setting = ({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  hint?: ReactNode;
  htmlFor?: string;
  children: ReactNode;
}) => (
  <div className="grid content-start gap-2">
    {htmlFor ? (
      <Label htmlFor={htmlFor}>{label}</Label>
    ) : (
      <p className="text-sm font-medium leading-none">{label}</p>
    )}
    {children}
    {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
  </div>
);

/** Miniature window in the given mode (system = half light, half dark). */
const ThemeSwatch = ({ mode }: { mode: "light" | "dark" | "system" }) => {
  const Icon = { light: Sun, dark: Moon, system: Monitor }[mode];
  return (
    <span className="relative block h-16 overflow-hidden rounded-md border">
      <span
        className={cn(
          "absolute inset-0",
          mode === "light" && "bg-zinc-100",
          mode === "dark" && "bg-zinc-900",
          mode === "system" && "bg-[linear-gradient(135deg,#f4f4f5_50%,#18181b_50%)]",
        )}
      />
      <span className="absolute left-2 top-2 h-1.5 w-10 rounded-full bg-primary" />
      <span className="absolute left-2 top-5 h-1.5 w-14 rounded-full bg-zinc-400/60" />
      <span className="absolute left-2 top-8 h-1.5 w-8 rounded-full bg-zinc-400/60" />
      <Icon className="absolute bottom-2 right-2 h-4 w-4 text-zinc-500" />
    </span>
  );
};

/** Real components, so it shows exactly what the current (previewed) settings produce. */
const PreviewCard = () => (
  <Card className="h-fit xl:sticky xl:top-20">
    <CardHeader>
      <CardTitle>Preview</CardTitle>
      <CardDescription>Changes apply live; save to keep them.</CardDescription>
    </CardHeader>
    <CardContent className="grid gap-4">
      <div className="flex flex-wrap gap-2">
        <Button size="sm">Primary</Button>
        <Button size="sm" variant="outline">
          Outline
        </Button>
        <Button size="sm" variant="ghost">
          Ghost
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Badge>Active</Badge>
        <Badge variant="secondary">Draft</Badge>
        <Badge variant="outline">Archived</Badge>
      </div>
      <Input placeholder="Search…" aria-label="Preview input" />
      <div className="overflow-hidden rounded-[var(--radius)] border text-sm">
        {["New request", "Demo scheduled", "Approved"].map((row, i) => (
          <div
            key={row}
            className="flex items-center justify-between border-b p-[var(--cell-pad)] last:border-0"
          >
            <span>{row}</span>
            <span className={cn("h-2 w-2 rounded-full", i === 2 ? "bg-primary" : "bg-muted-foreground/40")} />
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Now: <span className="font-medium text-foreground">{formatDateTime(new Date())}</span>
      </p>
    </CardContent>
  </Card>
);
