"use client"

import dynamic from "next/dynamic"
import { AppSidebar } from "@/components/app-sidebar"
import { SidebarInset } from "@/components/ui/sidebar"
import { ModernHeader } from "@/components/modern-header"

// Dynamically import Enhanced TrainingInterface to avoid SSR issues
const TrainingInterface = dynamic(() => import("@/components/training-interface-enhanced").then(mod => ({ default: mod.TrainingInterface })), {
  ssr: false,
  loading: () => <div className="flex items-center justify-center h-96">Loading training interface...</div>
})

const remoteTeamScenario = {
  title: "Remote Team Management",
  description:
    "You need to discuss retail productivity concerns with a remote employee whose output has declined recently.",
  character: {
    name: "Robert Dow",
    role: "Distracted Remote Worker",
    avatar: "/images/neutral-account.svg",
    initialMessage:
      "D-ID will provide the appropriate initial message based on its configuration.",
  },
}

export default function RemoteTeamPage() {
  return (
    <>
      <AppSidebar />
      <SidebarInset>
        <ModernHeader title="Remote Team Management Training" subtitle="Practice managing remote team productivity challenges" />

        <div className="flex flex-1 flex-col gap-4 p-6">
          <TrainingInterface scenario={remoteTeamScenario} />
        </div>
      </SidebarInset>
    </>
  )
} 