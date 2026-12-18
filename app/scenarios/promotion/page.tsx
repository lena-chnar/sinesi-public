"use client"

import dynamic from "next/dynamic"
import { AppSidebar } from "@/components/app-sidebar"
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar"
import { Separator } from "@/components/ui/separator"
import { UsageHeader } from "@/components/usage-header"

// Dynamically import Enhanced TrainingInterface to avoid SSR issues
const TrainingInterface = dynamic(() => import("@/components/training-interface-enhanced").then(mod => ({ default: mod.TrainingInterface })), {
  ssr: false,
  loading: () => <div className="flex items-center justify-center h-96">Loading training interface...</div>
})

const promotionScenario = {
  title: "Promotion Discussion",
  description:
    "An employee is comparing their position to coworkers and feels unfairly treated regarding advancement opportunities.",
  character: {
    name: "Priya",
    role: "Disgruntled Employee",
    avatar: "/images/neutral-account.svg",
    initialMessage:
      "D-ID will provide the appropriate initial message based on its configuration.",
  },
}

export default function PromotionPage() {
  return (
    <>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <h1 className="text-lg font-semibold">Promotion Discussion Training</h1>
          <div className="ml-auto">
            <UsageHeader />
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-4 p-6">
          <TrainingInterface scenario={promotionScenario} />
        </div>
      </SidebarInset>
    </>
  )
}
