"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useRef } from "react";

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,       // 1 minute — data is fresh
        gcTime: 5 * 60 * 1000,      // 5 minutes — keep in cache after unmount
        retry: 1,
        refetchOnWindowFocus: false, // avoid jarring refetches on tab switch
        // Keep previous data while fetching new page — smoother pagination
        placeholderData: (prev: unknown) => prev,
      },
      mutations: {
        retry: 0, // mutations should fail fast
      },
    },
  });
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
  // useRef ensures we don't re-create the QueryClient on every render,
  // but also don't share it across requests on the server.
  const clientRef = useRef<QueryClient | null>(null);
  if (!clientRef.current) clientRef.current = makeQueryClient();

  return (
    <QueryClientProvider client={clientRef.current}>
      {children}
      {process.env.NODE_ENV === "development" && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}
    </QueryClientProvider>
  );
}
