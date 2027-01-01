import type { Metadata } from "next";
import { Poses } from "@/components/Poses";

export const metadata: Metadata = { title: "Poses" };

export default function Page() {
  return <Poses />;
}
