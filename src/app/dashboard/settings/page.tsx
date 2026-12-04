import type { Metadata } from "next";
import { UserProfile } from "@clerk/nextjs";
import { SettingsScreen } from "@/components/settings/settings-screen";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <SettingsScreen
      account={
        <UserProfile
          routing="hash"
          appearance={{ elements: { rootBox: "w-full", cardBox: "w-full max-w-none shadow-none border border-line rounded-lg" } }}
        />
      }
    />
  );
}
