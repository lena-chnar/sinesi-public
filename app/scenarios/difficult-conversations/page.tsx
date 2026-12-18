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

const difficultConversationsScenario = {
  title: "Other Difficult Conversation",
  description:
    "You need to discuss budget cuts that will affect a sales team member's pet merchandising initiative.",
  character: {
    name: "Whitney",
    role: "Invested Project Leader",
    avatar: "/images/neutral-account.svg",
    initialMessage:
      "D-ID will provide the appropriate initial message based on its configuration.",
  },
}

export default function DifficultConversationsPage() {
  return (
    <>
      <AppSidebar />
      <SidebarInset>
        <ModernHeader title="Difficult Conversations Training" subtitle="Practice navigating sensitive workplace discussions" />

        <div className="flex flex-1 flex-col gap-4 p-6">
          <TrainingInterface scenario={difficultConversationsScenario} />
        </div>
      </SidebarInset>
    </>
  )
} 