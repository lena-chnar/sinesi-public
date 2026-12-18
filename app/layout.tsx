import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { SidebarProvider } from "@/components/ui/sidebar"
import { Toaster } from "@/components/ui/toaster"
import { AuthProvider } from "@/components/auth-provider"
import { UsageProvider } from "@/components/usage-context"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Sinesi - AI Management Training",
  description: "Improve your management skills through AI-powered training",
    generator: 'v0.dev'
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <AuthProvider>
          <UsageProvider>
            <SidebarProvider>
              {children}
              <Toaster />
            </SidebarProvider>
          </UsageProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
