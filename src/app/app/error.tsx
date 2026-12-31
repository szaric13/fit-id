"use client";

import { LoadProblem } from "@/components/app-shell/load-problem";

export default function AppError({ retry }: { retry: () => void }) {
  return <LoadProblem retry={retry} />;
}
