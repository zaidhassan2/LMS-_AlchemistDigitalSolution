"use client";

import React, { useState } from "react";
import { Calendar, Megaphone } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { announcementSchema } from "@/lib/validation/schemas";
import { Widget } from "@/components/data/Widget";
import { Input, Select } from "@/components/ui/FormControls";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Badges";
import { AdminRecentMessagesWidget } from "@/components/domain/AdminRightWidget";

export default function AdminAnnouncementsPage() {
  const { batches, announcements, createAnnouncement } = useAppStore();
  const [selectedBatchId, setSelectedBatchId] = useState(batches[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [liveLink, setLiveLink] = useState("");
  const [errors, setErrors] = useState<{ title?: string; body?: string; batch_id?: string; live_link?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const filtered = announcements.filter(
    (a) => selectedBatchId === "all" || a.batch_id === selectedBatchId
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const parsed = announcementSchema.safeParse({
      batch_id: selectedBatchId,
      title,
      body,
      live_link: liveLink || undefined,
    });
    if (!parsed.success) {
      const errs: typeof errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof typeof errors;
        if (!errs[key]) errs[key] = issue.message;
      }
      setErrors(errs);
      return;
    }
    setErrors({});
    setSubmitting(true);
    createAnnouncement(parsed.data);
    setTimeout(() => {
      setSubmitting(false);
      setTitle("");
      setBody("");
      setLiveLink("");
    }, 500);
  };

  return (
    <AppShell
      role="admin"
      title="Announcements"
      rightWidget={<AdminRecentMessagesWidget />}
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <Widget title="Post announcement" className="xl:col-span-4">
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <Select
              label="Post to batch"
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              options={batches.map((b) => ({ value: b.id, label: b.name }))}
              error={errors.batch_id}
            />
            <Input
              label="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Live class moved to Friday"
              error={errors.title}
            />
            <div>
              <label
                htmlFor="admin-ann-body"
                className="block text-[13px] font-semibold text-text mb-1.5"
              >
                Message
              </label>
              <textarea
                id="admin-ann-body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={5}
                placeholder="Write the announcement students will see..."
                aria-invalid={Boolean(errors.body)}
                aria-describedby={errors.body ? "admin-ann-body-error" : undefined}
                className="w-full rounded-row border border-line bg-surface px-3.5 py-2.5 text-[16px] text-ink placeholder:text-muted focus:outline-none focus:border-electric focus:ring-2 focus:ring-electric/20"
              />
              {errors.body && (
                <p id="admin-ann-body-error" className="mt-1 text-[13px] text-rose font-medium">
                  {errors.body}
                </p>
              )}
            </div>
            <Input
              label="Live class link (optional)"
              type="url"
              value={liveLink}
              onChange={(e) => setLiveLink(e.target.value)}
              placeholder="https://meet.example.com/..."
              error={errors.live_link}
            />
            <Button type="submit" variant="electric" fullWidth disabled={submitting}>
              {submitting ? "Posting…" : (
                <>
                  <Megaphone size={16} strokeWidth={1.75} />
                  Post announcement
                </>
              )}
            </Button>
          </form>
        </Widget>

        <Widget
          title="Announcement feed"
          countText={`${filtered.length} posts`}
          className="xl:col-span-8"
        >
          <div className="flex flex-wrap gap-2 mb-4">
            <Chip
              active={selectedBatchId === "all"}
              onClick={() => setSelectedBatchId("all")}
            >
              All batches
            </Chip>
            {batches.slice(0, 6).map((b) => (
              <Chip
                key={b.id}
                active={selectedBatchId === b.id}
                onClick={() => setSelectedBatchId(b.id)}
              >
                {b.name}
              </Chip>
            ))}
          </div>
          <div className="space-y-3">
            {filtered.length === 0 && (
              <p className="rounded-row bg-canvas px-4 py-6 text-center text-[15px] text-muted">
                No announcements for this selection yet.
              </p>
            )}
            {filtered.map((a) => {
              const batch = batches.find((b) => b.id === a.batch_id);
              return (
                <article
                  key={a.id}
                  className="rounded-row bg-canvas p-4 space-y-2"
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <Chip active>{a.tag}</Chip>
                    <span className="inline-flex items-center gap-1 text-[13px] text-muted">
                      <Calendar size={13} strokeWidth={1.75} />
                      {a.created_at}
                    </span>
                  </div>
                  <h3 className="font-heading text-[16px] font-semibold text-ink">
                    {a.title}
                  </h3>
                  <p className="text-[15px] text-text whitespace-pre-line">
                    {a.body}
                  </p>
                  <p className="text-[13px] text-muted">
                    {batch?.name} · {a.read_count}/{a.total_recipients} read
                  </p>
                  {a.live_link && /^https:\/\//.test(a.live_link) && (
                    <a
                      href={a.live_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex text-[14px] font-semibold text-electric hover:underline"
                    >
                      Join live class link →
                    </a>
                  )}
                </article>
              );
            })}
          </div>
        </Widget>
      </div>
    </AppShell>
  );
}
