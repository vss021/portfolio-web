import { Columns3, Link2, Rows3, Search } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";

import { PageHeader } from "@/shared/components/page-header";
import { useDebounce } from "@/shared/hooks/use-debounce";
import { copyToClipboard } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import { type Lead, useLeadBoardQuery, useLeadsQuery } from "../api";
import { LeadBoard } from "../components/lead-board";
import { LeadDrawer } from "../components/lead-drawer";
import { LeadTable } from "../components/lead-table";
import { ProvisionDialog } from "../components/provision-dialog";
import { StageDialog } from "../components/stage-dialog";
import { type LeadStage, STAGE_ORDER, STAGES } from "../lifecycle";

type View = "board" | "table";
const ALL = "all";

/**
 * Super Admin onboarding pipeline: the same leads as a kanban board or a
 * table. View, filters and the open lead live in the URL, so they survive
 * reloads and can be shared.
 */
export const OnboardingPage = () => {
  const [params, setParams] = useSearchParams();
  const view: View = params.get("view") === "table" ? "table" : "board";
  const stage = (params.get("stage") as LeadStage | null) ?? undefined;
  const openLeadId = params.get("lead") ?? undefined;

  const [search, setSearch] = useState(params.get("q") ?? "");
  const q = useDebounce(search);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("-createdAt");

  const [moving, setMoving] = useState<{ lead: Lead; to: LeadStage }>();
  const [provisioning, setProvisioning] = useState<Lead>();

  const update = (changes: Record<string, string | undefined>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(changes)) {
          if (v) next.set(k, v);
          else next.delete(k);
        }
        return next;
      },
      { replace: true },
    );

  const board = useLeadBoardQuery({ q }, { skip: view !== "board" });
  const table = useLeadsQuery({ q, stage, page, sort, limit: 25 }, { skip: view !== "table" });

  const onMove = (lead: Lead, to: LeadStage) => {
    if (to === "completed") setProvisioning(lead);
    else setMoving({ lead, to });
  };
  const openLead = (lead: Lead) => update({ lead: lead._id });

  const copyBookingLink = async () => {
    const ok = await copyToClipboard(`${window.location.origin}/booking`);
    if (ok) toast.success("Booking link copied");
  };

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Onboarding"
        description="Booking requests through demo and approval to a live workspace."
        actions={
          <Button variant="outline" onClick={() => void copyBookingLink()}>
            <Link2 /> Copy booking link
          </Button>
        }
      />

      <Tabs value={view} onValueChange={(v) => update({ view: v === "table" ? "table" : undefined })}>
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <TabsList>
            <TabsTrigger value="board">
              <Columns3 /> Board
            </TabsTrigger>
            <TabsTrigger value="table">
              <Rows3 /> Table
            </TabsTrigger>
          </TabsList>
          <div className="relative md:ml-auto md:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, portfolio…"
              className="pl-9"
              aria-label="Search leads"
            />
          </div>
          {view === "table" && (
            <Select
              value={stage ?? ALL}
              onValueChange={(v) => {
                update({ stage: v === ALL ? undefined : v });
                setPage(1);
              }}
            >
              <SelectTrigger className="md:w-48" aria-label="Filter by stage">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All stages</SelectItem>
                {STAGE_ORDER.map((s) => (
                  <SelectItem key={s} value={s}>
                    {STAGES[s].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <TabsContent value="board">
          <LeadBoard
            columns={board.data}
            loading={board.isLoading}
            onOpen={openLead}
            onMove={onMove}
            onShowAll={(s) => update({ view: "table", stage: s })}
          />
        </TabsContent>
        <TabsContent value="table">
          <LeadTable
            data={table.data}
            loading={table.isLoading}
            fetching={table.isFetching}
            error={table.error}
            sort={sort}
            onSortChange={setSort}
            onPageChange={setPage}
            onOpen={openLead}
            onRetry={() => void table.refetch()}
          />
        </TabsContent>
      </Tabs>

      <LeadDrawer
        leadId={openLeadId}
        onClose={() => update({ lead: undefined })}
        onMove={onMove}
        onProvision={setProvisioning}
      />
      <StageDialog lead={moving?.lead} to={moving?.to} onClose={() => setMoving(undefined)} />
      <ProvisionDialog lead={provisioning} onClose={() => setProvisioning(undefined)} />
    </div>
  );
};
