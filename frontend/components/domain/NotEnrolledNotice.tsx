import React from "react";
import { UserPlus } from "lucide-react";

// Shown on student pages when the account has no enrolment yet — e.g. a
// self-registered student waiting for the admin to place them in a batch.
export function NotEnrolledNotice() {
  return (
    <div className="rounded-panel bg-surface border border-line p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center gap-4">
      <span className="w-11 h-11 rounded-pill bg-electric-50 text-electric inline-flex items-center justify-center shrink-0">
        <UserPlus size={20} strokeWidth={1.75} />
      </span>
      <div>
        <p className="font-heading text-[17px] font-semibold text-ink">
          Your account is ready.
        </p>
        <p className="text-[15px] text-muted mt-0.5">
          The academy admin will enrol you in a batch. You can explore your
          schedule, fees and messages in the meantime.
        </p>
      </div>
    </div>
  );
}
