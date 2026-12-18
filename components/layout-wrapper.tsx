import { ReactNode } from "react"
import { AppSidebar } from "./app-sidebar"
import { SidebarInset, SidebarProvider } from "./ui/sidebar"

interface LayoutWrapperProps {
  children: ReactNode
}

export function LayoutWrapper({ children }: LayoutWrapperProps) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-gray-50">
        <AppSidebar />
        <SidebarInset className="flex flex-1 flex-col w-full">
          <div className="flex-1 w-full">
            {children}
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  )
} 