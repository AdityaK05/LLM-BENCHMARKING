// frontend/lib/session.ts
"use client";

import { useSession } from "next-auth/react";

/**
 * Client-side hook that returns the session + accessToken.
 */
export function useAuthSession() {
  const { data: session, status } = useSession();

  return {
    session,
    status,
    isLoading: status === "loading",
    isAuthenticated: status === "authenticated",
    accessToken: (session as unknown as Record<string, unknown>)?.accessToken as string | undefined,
    userId: (session?.user as unknown as Record<string, unknown>)?.id as string | undefined,
    userName: session?.user?.name || "User",
  };
}
