"use client";

import { SsoGate } from "@/components/sso-gate";
import { TooltipProvider } from "@/components/ui/tooltip";
import { StoreProvider } from "@/lib/store";
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider>
      <SsoGate>
        <StoreProvider>{children}</StoreProvider>
      </SsoGate>
    </TooltipProvider>
  );
}
