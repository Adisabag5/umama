"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { PublicSupabaseConfig } from "@/core/public-config";

// Where dish photos are uploaded. Only the server reads the settings (DA-4),
// so the dish page's layout hands them down.
const PhotoStorage = createContext<PublicSupabaseConfig | null>(null);

export function PhotoStorageProvider({
  config,
  children,
}: {
  config: PublicSupabaseConfig;
  children: ReactNode;
}) {
  return <PhotoStorage value={config}>{children}</PhotoStorage>;
}

export function usePhotoStorage(): PublicSupabaseConfig {
  const config = useContext(PhotoStorage);
  if (!config) throw new Error("PhotoStorageProvider is missing.");
  return config;
}
