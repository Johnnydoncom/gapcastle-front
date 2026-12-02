"use client";

import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ReloadButton() {
  return (
    <Button size="lg" className="mt-8 h-12 gap-2 rounded-2xl px-8" onClick={() => window.location.reload()}>
      <RotateCw className="h-4 w-4" aria-hidden /> Try again
    </Button>
  );
}
