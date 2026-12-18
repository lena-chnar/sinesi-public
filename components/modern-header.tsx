"use client"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useSidebar } from "@/components/ui/sidebar"
import { useAuth } from "@/components/auth-provider"
import { Menu, X, Bell, Search, User } from "lucide-react"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { UsageHeader } from "@/components/usage-header"

interface ModernHeaderProps {
  title: string
  subtitle?: string
  showSearch?: boolean
}

export function ModernHeader({ title, subtitle, showSearch = false }: ModernHeaderProps) {
  const { state, toggleSidebar } = useSidebar()
  const { user } = useAuth()

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-16 items-center gap-4 px-4">
        {/* Sidebar Toggle - Much Better Design */}
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleSidebar}
          className="h-9 w-9 p-0 hover:bg-accent hover:text-accent-foreground transition-all duration-200 md:hidden lg:flex !bg-transparent !shadow-none hover:!from-transparent hover:!to-transparent"
        >
          {state === "expanded" ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          <span className="sr-only">Toggle Sidebar</span>
        </Button>

        {/* Title Section */}
        <div className="flex flex-1 items-center gap-2">
          <div>
            <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
            {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
          </div>
        </div>

        {/* Search Bar */}
        {showSearch && (
          <div className="hidden md:flex items-center gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search scenarios, progress..."
                className="pl-9 bg-muted/50 border-0 focus-visible:bg-background"
              />
            </div>
          </div>
        )}

        {/* Right Side Actions */}
        <div className="flex items-center gap-2">
          {/* Usage Header */}
          <div className="hidden lg:flex">
            <UsageHeader />
          </div>

          {/* Notifications */}
          <Button variant="ghost" size="sm" className="h-9 w-9 p-0 !bg-transparent !shadow-none hover:!from-transparent hover:!to-transparent">
            <Bell className="h-4 w-4" />
            <span className="sr-only">Notifications</span>
          </Button>

          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-9 w-9 p-0 rounded-full !bg-transparent !shadow-none hover:!from-transparent hover:!to-transparent">
                <Avatar className="h-8 w-8">
                  <AvatarImage src="/images/neutral-account.svg" alt="User"/>
                  <AvatarFallback>AI</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium">{user?.user_metadata?.full_name ?? ''}</p>
                  <p className="text-xs text-muted-foreground">{user?.email ?? ''}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <User className="mr-2 h-4 w-4" />
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem>Settings</DropdownMenuItem>
              <DropdownMenuItem>Help & Support</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-red-600">Sign out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
