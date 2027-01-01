import type { Metadata } from "next";
import { Build } from "@/components/Build";

export const metadata: Metadata = { title: "Build" };

export default function Page() {
  return <Build />;
}
