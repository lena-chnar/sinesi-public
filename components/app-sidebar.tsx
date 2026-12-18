"use client"

import type * as React from "react"
import { User, BarChart3, Settings, Brain, Home, ChevronLeft, Target, LogOut } from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import { useRouter } from "next/navigation"

const navigationItems = [
  { title: "Dashboard", icon: Home, href: "/" },
  { title: "Training Scenarios", icon: Target, href: "/scenarios" },
  { title: "My Progress", icon: BarChart3, href: "/progress" },
  { title: "Context Profiles", icon: User, href: "/profiles" },
  { title: "Settings", icon: Settings, href: "/settings" },
]

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname()
  const { state, toggleSidebar } = useSidebar()
  const { user, signOut } = useAuth()
  const router = useRouter()

  const handleSignOut = async () => {
    await signOut()
    router.push('/login')
  }

  return (
    <Sidebar 
      variant="sidebar" 
      collapsible="offcanvas" 
      className="border-r-2 border-gray-200 shadow-xl bg-white z-50" 
      {...props}
    >
      <SidebarHeader className="border-b-2 border-gray-100 bg-gradient-to-r from-blue-50 to-purple-50 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-600 shadow-lg flex-shrink-0">
              <Brain className="h-5 w-5 text-white" />
            </div>
            <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden overflow-hidden">
              <span className="truncate font-bold text-lg text-gray-800">Sinesi</span>
              <span className="truncate text-xs text-gray-600">AI Training Platform</span>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleSidebar}
            className="h-8 w-8 p-0 hover:bg-white/70 group-data-[collapsible=icon]:hidden flex-shrink-0 rounded-lg !bg-transparent !shadow-none hover:!from-transparent hover:!to-transparent"
          >
            <ChevronLeft className="h-4 w-4 text-gray-600" />
            <span className="sr-only">Toggle Sidebar</span>
          </Button>
        </div>
      </SidebarHeader>

      <SidebarContent className="p-4 bg-white">
        <SidebarGroup>
          <SidebarGroupLabel className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider group-data-[collapsible=icon]:hidden">
            Navigation
          </SidebarGroupLabel>
          <SidebarGroupContent className="mt-2">
            <SidebarMenu className="space-y-1">
              {navigationItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === item.href}
                    className="h-11 px-3 rounded-lg hover:bg-gray-100 data-[active=true]:bg-gradient-to-r data-[active=true]:from-blue-50 data-[active=true]:to-purple-50 data-[active=true]:border-l-4 data-[active=true]:border-blue-500 data-[active=true]:shadow-sm group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-2 transition-all duration-200"
                    tooltip={item.title}
                  >
                    <Link href={item.href} className="flex items-center gap-3 w-full">
                      <item.icon className="h-5 w-5 flex-shrink-0 text-gray-600 group-data-[active=true]:text-blue-600" />
                      <span className="font-medium text-gray-700 group-data-[collapsible=icon]:hidden group-data-[active=true]:text-blue-700">{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t-2 border-gray-100 p-4 bg-gradient-to-r from-gray-50 to-blue-50">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton 
                  size="lg" 
                  className="h-14 p-3 hover:bg-white/70 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:w-12 group-data-[collapsible=icon]:h-12 rounded-lg transition-all duration-200"
                  tooltip={user?.email || "User"}
                >
                  <Avatar className="h-9 w-9 rounded-lg border-2 border-white shadow-sm flex-shrink-0">
                    <AvatarImage src="/images/neutral-account.svg" alt="User" />
                    <AvatarFallback>
                      {user?.email?.charAt(0).toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden overflow-hidden ml-2">
                    <span className="truncate font-semibold text-gray-800">
                      {user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User'}
                    </span>
                    <span className="truncate text-xs text-gray-600">
                      {user?.email ?? ''}
                    </span>
                  </div>
                  <Badge variant="secondary" className="group-data-[collapsible=icon]:hidden flex-shrink-0 bg-blue-100 text-blue-700 border-blue-200">
                    Free
                  </Badge>
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem asChild>
                  <Link href="/settings" className="flex items-center">
                    <User className="mr-2 h-4 w-4" />
                    Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/settings" className="flex items-center">
                    <Settings className="mr-2 h-4 w-4" />
                    Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} className="text-red-600">
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
