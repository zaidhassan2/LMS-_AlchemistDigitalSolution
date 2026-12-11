"use client";

import React, { useMemo, useState } from "react";
import { CalendarClock, FileQuestion, Plus } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { AssignmentBuilderModal } from "@/components/domain/AssignmentBuilderModal";
import { Widget } from "@/components/data/Widget";
import { Column, DataTable } from "@/components/data/DataTable";
import { Chip, StatusPill } from "@/components/ui/Badges";
import { Button } from "@/components/ui/Button";
import { isPastDue } from "@/lib/utils";
import { Assignment } from "@/lib/types";

export default function InstructorAssignmentsPage() {
  const { assignments, courses, modules, searchQuery } = useAppStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [kindFilter, setKindFilter] = useState<"all" | "assignment" | "quiz">("all");
  const [moduleFilter, setModuleFilter] = useState("all");

  const moduleOptions = useMemo(() => {
    const ids = [...new Set(assignments.map((a) => a.module_id).filter(Boolean))] as string[];
    return modules.filter((m) => ids.includes(m.id));
  }, [assignments, modules]);

  const rows = assignments
    .filter((a) => kindFilter === "all" || a.kind === kindFilter)
    .filter((a) => moduleFilter === "all" || a.module_id === moduleFilter)
    .filter((a) => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        a.title.toLowerCase().includes(q) ||
        a.module_name.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => a.due_date.localeCompare(b.due_date));

  const columns: Column<Assignment>[] = [
    {
      key: "title",
      header: "Assignment",
      render: (a) => (
        <div>
          <p className="font-semibold text-ink">{a.title}</p>
          <p className="text-[12px] text-muted">{a.module_name}</p>
        </div>
      ),
    },
    {
      key: "kind",
      header: "Type",
      render: (a) => (
        <Chip active={a.kind === "quiz"}>
          {a.kind === "quiz" ? "Quiz" : "Assignment"}
        </Chip>
      ),
    },
    {
      key: "due",
      header: "Deadline",
      render: (a) => (
        <span className="inline-flex items-center gap-1.5 text-[14px] text-text">
          <CalendarClock size={14} strokeWidth={1.75} />
          {a.due_date}
          {a.due_at ? ` · ${a.due_at}` : ""}
        </span>
      ),
    },
    {
      key: "marks",
      header: "Marks",
      render: (a) => (
        <span className="font-semibold">
          {a.pass_mark}/{a.max_score}
        </span>
      ),
    },
    {
      key: "flags",
      header: "Flags",
      render: (a) => (
        <div className="flex flex-wrap gap-1.5">
          {a.required_for_certificate && (
            <StatusPill tone="electric">Cert required</StatusPill>
          )}
          {isPastDue(a.due_date) && <StatusPill tone="rose">Past due</StatusPill>}
        </div>
      ),
    },
  ];

  return (
    <AppShell role="instructor" title="Assignments">
      <Widget
        title="Assignments & quizzes"
        countText={`${rows.length} items`}
        rightSlot={
          <Button variant="volt" size="sm" onClick={() => setModalOpen(true)}>
            <Plus size={16} strokeWidth={2} />
            New {kindFilter === "quiz" ? "quiz" : "assignment"}
          </Button>
        }
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-5">
          <div className="flex flex-wrap gap-2">
            {(["all", "assignment", "quiz"] as const).map((k) => (
              <Chip key={k} active={kindFilter === k} onClick={() => setKindFilter(k)}>
                {k === "all" ? "All" : k === "assignment" ? "Assignments" : "Quizzes"}
              </Chip>
            ))}
          </div>
          <select
            aria-label="Filter by module"
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="rounded-pill border border-line bg-surface px-3.5 h-9 text-[14px] font-medium text-text"
          >
            <option value="all">All modules</option>
            {moduleOptions.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
        </div>

        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(a) => a.id}
          emptyText="No assignments yet. Create your first assignment or quiz."
        />
      </Widget>

      <AssignmentBuilderModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        courses={courses}
        modules={modules}
      />
    </AppShell>
  );
}
