import type { Metadata } from "next";
import { AnalyticsScreen } from "@/components/analytics/analytics-screen";

export const metadata: Metadata = { title: "Demo analytics" };

export default function DemoAnalyticsPage() {
  return <AnalyticsScreen />;
}
