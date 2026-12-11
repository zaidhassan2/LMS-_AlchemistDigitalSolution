import { Role } from "@/lib/types";

// Demo credentials mirrored by /api/mock-login. Removed when real auth lands.
export const DEMO_CREDENTIALS: Record<
  Role,
  { email: string; password: string }
> = {
  student: {
    email: "hamza.rauf@forgeline.edu.pk",
    password: "batch04-student",
  },
  instructor: {
    email: "ayesha.tariq@forgeline.edu.pk",
    password: "mentor-forgeline",
  },
  admin: {
    email: "bilal.ahmed@forgeline.edu.pk",
    password: "admin-lahore",
  },
};
