import type { Metadata } from "next";
import { DiscoverScreen } from "@/components/discover/discover-screen";

export const metadata: Metadata = { title: "Demo discover" };

export default function DemoDiscoverPage() {
  return <DiscoverScreen />;
}
