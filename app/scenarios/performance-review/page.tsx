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

const performanceReviewScenario = {
  title: "Performance Review",
  description:
    "A previously exceptional marketing manager's performance has declined over six months. They're missing deadlines, producing lower quality work, and showing signs of severe burnout.",
  character: {
    name: "Indira",
    role: "Burned-Out Marketing Manager",
    avatar: "/images/neutral-account.svg",
    initialMessage:
      "D-ID will provide the appropriate initial message based on its configuration.",
  },
}

export default function PerformanceReviewPage() {
  return (
    <>
      <AppSidebar />
      <SidebarInset>
        <ModernHeader title="Performance Review Training" subtitle="Practice difficult performance conversations" />

        <div className="flex flex-1 flex-col gap-4 p-6">
          <TrainingInterface scenario={performanceReviewScenario} />
        </div>
      </SidebarInset>
    </>
  )
}
