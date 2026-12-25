import { Columns3, Link2, Rows3 } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";

import { SearchInput } from "@/shared/components/filter-bar";
import { PageHeader } from "@/shared/components/page-header";
import { useListParams } from "@/shared/hooks/use-list-params";
import { copyToClipboard } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import { type Lead, useLeadBoardQuery, useLeadsQuery } from "../api";
import { LeadBoard } from "../components/lead-board";
import { LeadDrawer } from "../components/lead-drawer";
import { LEAD_SORTS, LeadTable } from "../components/lead-table";
import { StageDialog } from "../components/stage-dialog";
import { type LeadStage, parseStage, STAGE_ORDER, STAGES } from "../lifecycle";

type View = "board" | "table";
const ALL = "all";

/**
 * Super Admin onboarding pipeline: the same leads as a kanban board or a
 * table. View, search, stage, sort, page and the open lead all live in the
 * URL, so they survive reloads and can be shared. Unknown values fall back
 * to defaults rather than producing a failed request.
 */
export const OnboardingPage = () => {
  const list = useListParams({ sorts: LEAD_SORTS });
  const { params, update, openPanel, closePanel, search, setSearch, q, page, setPage, sort, setSort } = list;
  const view: View = params.get("view") === "table" ? "table" : "board";
  const stage = parseStage(params.get("stage"));
  const openLeadId = params.get("lead") ?? undefined;

  const [moving, setMoving] = useState<{ lead: Lead; to: LeadStage }>();

  const board = useLeadBoardQuery({ q }, { skip: view !== "board" });
  const table = useLeadsQuery({ q, stage, page, sort, limit: 25 }, { skip: view !== "table" });

  const onMove = (lead: Lead, to: LeadStage) => setMoving({ lead, to });
  const openLead = (lead: Lead) => openPanel("lead", lead._id);

  const copyBookingLink = async () => {
    const url = `${window.location.origin}/booking`;
    if (await copyToClipboard(url)) toast.success("Booking link copied");
    else toast.error(`Couldn't copy the link. Copy it from here: ${url}`);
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
          <SearchInput
            className="md:ml-auto"
            value={search}
            onChange={setSearch}
            label="Search leads"
            placeholder="Search name, email, portfolio…"
          />
          {view === "table" && (
            <Select
              value={stage ?? ALL}
              onValueChange={(v) => list.setFilter({ stage: v === ALL ? undefined : v })}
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
            error={board.error}
            onRetry={() => void board.refetch()}
            onOpen={openLead}
            onMove={onMove}
            onShowAll={(s) => update({ view: "table", stage: s, page: undefined })}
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
            filtered={Boolean(q || stage)}
            onClearFilters={() => {
              setSearch("");
              update({ q: undefined, stage: undefined, page: undefined });
            }}
          />
        </TabsContent>
      </Tabs>

      <LeadDrawer leadId={openLeadId} onClose={() => closePanel("lead")} onMove={onMove} />
      <StageDialog lead={moving?.lead} to={moving?.to} onClose={() => setMoving(undefined)} />
    </div>
  );
};
