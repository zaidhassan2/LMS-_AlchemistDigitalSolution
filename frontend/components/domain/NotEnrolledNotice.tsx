import React from "react";
import Link from "next/link";
import { Compass, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/Button";

// Shown on student pages when the account has no enrolment yet — e.g. a
// self-registered student waiting for the admin to place them in a batch.
export function NotEnrolledNotice() {
  return (
    <div className="rounded-panel bg-surface border border-line p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center gap-4">
      <span className="w-11 h-11 rounded-pill bg-electric-50 text-electric inline-flex items-center justify-center shrink-0">
        <UserPlus size={20} strokeWidth={1.75} />
      </span>
      <div className="flex-1">
        <p className="font-heading text-[17px] font-semibold text-ink">
          Your account is ready.
        </p>
        <p className="text-[15px] text-muted mt-0.5">
          Browse courses and request enrolment — an admin reviews every
          request. You can also message the admin with questions.
        </p>
      </div>
      <Link href="/student/browse" className="shrink-0">
        <Button variant="volt" size="sm">
          <Compass size={15} strokeWidth={2} />
          Browse courses
        </Button>
      </Link>
    </div>
  );
}
