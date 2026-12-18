import { LayoutWrapper } from "@/components/layout-wrapper"
import { ModernHeader } from "@/components/modern-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CheckCircle, Clock, TrendingUp } from "lucide-react"
import Link from "next/link"

const features = [
  {
    title: "Practice Difficult Conversations",
    description: "Engage in realistic management scenarios in a safe environment",
  },
  {
    title: "AI-Powered Feedback",
    description: "Receive personalized feedback on your approach and communication style",
  },
  {
    title: "Skill Development",
    description: "Improve your skills in conflict resolution, performance reviews, and more",
  },
  {
    title: "Multiple Training Modes",
    description: "Choose between text chat or video call modes for your training sessions",
  },
  {
    title: "Track Progress",
    description: "Monitor your development across key leadership domains",
  },
  {
    title: "Custom Scenarios",
    description: "Create scenarios tailored to your specific workplace challenges",
  },
]

const quickStats = [
  { label: "Scenarios Completed", value: "12", icon: CheckCircle, color: "text-green-600" },
  { label: "Hours Trained", value: "8.5", icon: Clock, color: "text-blue-600" },
  { label: "Skills Improved", value: "5", icon: TrendingUp, color: "text-purple-600" },
]

export default function HomePage() {
  return (
    <LayoutWrapper>
      <ModernHeader title="Welcome to Sinesi" subtitle="AI-powered management training platform" showSearch={true} />
      
      <div className="flex flex-1 flex-col gap-6 p-6 lg:p-8 overflow-auto bg-gray-50">
        {/* Hero Section */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-8 lg:p-10 shadow-sm">
          <div className="relative z-10">
            <h2 className="text-3xl lg:text-4xl font-bold tracking-tight text-gray-900 mb-4">
              Improve your management skills through AI-powered training
            </h2>
            <p className="text-lg lg:text-xl text-gray-600 mb-8 max-w-3xl">
              Sinesi helps you practice real-world management scenarios through interactive conversations with an AI
              agent. Select a scenario from the sidebar to get started.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button size="lg" asChild className="w-full sm:w-auto px-8 py-3">
                <Link href="/scenarios">Start Training</Link>
              </Button>
              <Button variant="outline" size="lg" asChild className="w-full sm:w-auto px-8 py-3">
                <Link href="/profiles">Setup Profile</Link>
              </Button>
            </div>
          </div>
          <div className="absolute top-0 right-0 -mt-4 -mr-4 h-32 w-32 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 opacity-20"></div>
          <div className="absolute bottom-0 left-0 -mb-8 -ml-8 h-24 w-24 rounded-full bg-gradient-to-br from-indigo-400 to-blue-500 opacity-20"></div>
        </div>

        {/* Quick Stats */}
        <div className="grid gap-6 md:grid-cols-3">
          {quickStats.map((stat) => (
            <Card key={stat.label} className="hover:shadow-lg transition-shadow bg-white">
              <CardContent className="flex items-center p-6">
                <stat.icon className={`h-10 w-10 ${stat.color} mr-4 flex-shrink-0`} />
                <div className="min-w-0">
                  <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
                  <p className="text-sm text-gray-600">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Features Grid */}
        <div className="mt-4">
          <h3 className="text-2xl lg:text-3xl font-bold mb-8 text-gray-900">Features</h3>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <Card key={feature.title} className="hover:shadow-lg transition-shadow bg-white">
                <CardHeader>
                  <div className="flex items-center gap-4">
                    <CardTitle className="text-lg text-gray-900">{feature.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base text-gray-600">{feature.description}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Call to Action */}
        <Card className="bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg mt-4">
          <CardContent className="p-8 lg:p-10">
            <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
              <div className="text-center lg:text-left">
                <h3 className="text-2xl lg:text-3xl font-bold mb-3">Ready to start your training?</h3>
                <p className="text-blue-100 text-lg">
                  Select a scenario from the sidebar to begin your AI-powered management training journey.
                </p>
              </div>
              <Button size="lg" variant="secondary" asChild className="flex-shrink-0 w-full lg:w-auto px-8 py-3">
                <Link href="/scenarios">Get Started</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </LayoutWrapper>
  )
}
