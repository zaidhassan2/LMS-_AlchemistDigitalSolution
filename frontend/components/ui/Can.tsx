"use client";

import React from "react";
import { can, Permission } from "@/lib/auth/permissions";
import { useAppStore } from "@/lib/store";

// <Can permission="fee:record"> hides actions a role cannot perform.
export function Can({
  permission,
  children,
  fallback = null,
}: {
  permission: Permission;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const { scope } = useAppStore();
  if (!can(scope.role, permission)) return <>{fallback}</>;
  return <>{children}</>;
}

export function useCan(permission: Permission): boolean {
  const { scope } = useAppStore();
  return can(scope.role, permission);
}
