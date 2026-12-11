"use client";

import React, { useState } from "react";
import { Megaphone, ExternalLink } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAppStore } from "@/lib/store";
import { Widget } from "@/components/data/Widget";
import { Button } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/Badges";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { HourTimeline } from "@/components/domain/DashboardItems";

export default function InstructorAnnouncementsPage() {
  const {
    batches,
    announcements,
    profiles,
    createAnnouncement,
    searchQuery,
  } = useAppStore();

  const [batchId, setBatchId] = useState(batches[0]?.id ?? "batch-web-04");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [liveLink, setLiveLink] = useState("");
  const [error, setError] = useState("");

  const handlePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      setError("Title and announcement message are both required.");
      return;
    }
    if (liveLink.trim() && !/^https?:\/\/.+/i.test(liveLink.trim())) {
      setError("Live-class link must start with https:// or http://");
      return;
    }
    setError("");
    createAnnouncement({
      batch_id: batchId,
      title: title.trim(),
      body: body.trim(),
      live_link: liveLink.trim() || undefined,
    });
    setTitle("");
    setBody("");
    setLiveLink("");
  };

  const visibleAnnouncements = announcements.filter((a) =>
    searchQuery
      ? a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.body.toLowerCase().includes(searchQuery.toLowerCase())
      : true
  );

  return (
    <AppShell
      role="instructor"
      title="Announcements"
      rightWidget={
        <HourTimeline
          title="Today's classes"
          blocks={[
            {
              id: "an-1",
              hour: "17:00",
              title: "React Hooks Live Q&A",
              timeRange: "Web Dev — Batch 04",
              tone: "butter",
            },
          ]}
        />
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Composer */}
        <Widget title="Post announcement" className="lg:col-span-5">
          <form onSubmit={handlePost} className="space-y-4">
            <Select
              label="Target batch"
              value={batchId}
              onChange={(e) => setBatchId(e.target.value)}
              options={batches.map((b) => ({ value: b.id, label: b.name }))}
            />
            <Input
              label="Announcement title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Mock interview slots open for Batch 04"
            />
            <Textarea
              label="Message"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Share timing, lab instructions, or recording links..."
            />
            <Input
              label="Live-class link (optional)"
              type="url"
              value={liveLink}
              onChange={(e) => setLiveLink(e.target.value)}
              placeholder="https://meet.forgeline.edu.pk/..."
            />
            {error && (
              <p className="text-[13px] font-medium text-rose">{error}</p>
            )}
            <Button type="submit" variant="electric" fullWidth>
              <Megaphone size={16} strokeWidth={1.75} />
              Publish to batch
            </Button>
          </form>
        </Widget>

        {/* Feed */}
        <div className="lg:col-span-7 space-y-3">
          {visibleAnnouncements.map((ann) => {
            const batch = batches.find((b) => b.id === ann.batch_id);
            const author = profiles.find((p) => p.id === ann.author_id);
            return (
              <Widget key={ann.id}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <StatusPill tone="electric">{ann.tag}</StatusPill>
                    <span className="text-[13px] font-semibold text-ink">
                      {batch?.name}
                    </span>
                  </div>
                  <span className="text-[13px] font-semibold text-mint">
                    {ann.read_count}/{ann.total_recipients} read
                  </span>
                </div>
                <h3 className="font-heading text-[18px] font-semibold text-ink">
                  {ann.title}
                </h3>
                <p className="text-[15px] text-text mt-1 max-w-[65ch]">
                  {ann.body}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-line text-[13px] text-muted">
                  <span>
                    {author?.full_name} · {ann.created_at}
                  </span>
                  {ann.live_link && (
                    <a
                      href={ann.live_link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-electric hover:underline"
                    >
                      <span>Open live link</span>
                      <ExternalLink size={14} strokeWidth={1.75} />
                    </a>
                  )}
                </div>
              </Widget>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
