"use client"

import type React from "react"

import { useState } from "react"
import { AppSidebar } from "@/components/app-sidebar"
import { SidebarInset } from "@/components/ui/sidebar"
import { ModernHeader } from "@/components/modern-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useRouter } from "next/navigation"
import { Lightbulb, PlusCircle, ChevronRight, Play, Sparkles } from "lucide-react"

const prebuiltScenarios = [
  {
    value: "performance-review",
    label: "Performance Review",
    description: "Address declining performance with a team member who was previously exceptional.",
    duration: "15-20 min",
    color: "text-orange-500",
  },
  {
    value: "conflict-resolution",
    label: "Conflict Resolution",
    description: "Mediate a disagreement between two colleagues about project approach.",
    duration: "20-25 min",
    color: "text-blue-500",
  },
  {
    value: "promotion",
    label: "Promotion Discussion",
    description: "Discuss career growth and advancement opportunities with an ambitious employee.",
    duration: "10-15 min",
    color: "text-green-500",
  },
  {
    value: "remote-team",
    label: "Remote Team Management",
    description: "Handle challenges specific to managing a distributed remote team.",
    duration: "15-20 min",
    color: "text-purple-500",
  },
  {
    value: "difficult-conversations",
    label: "Difficult Conversations",
    description: "Navigate other challenging workplace dialogues and sensitive topics.",
    duration: "20-30 min",
    color: "text-red-500",
  },
]


export default function ScenariosPage() {
  const router = useRouter()
  const [selectedScenario, setSelectedScenario] = useState("")
  const [customScenarios, setCustomScenarios] = useState<any[]>([])

  const selectedScenarioData = prebuiltScenarios.find((s) => s.value === selectedScenario)

  const handleStartScenario = () => {
    if (selectedScenario) {
      router.push(`/scenarios/${selectedScenario}`)
    }
  }

  const handleCreateScenario = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const newScenario = {
      title: formData.get("title"),
      description: formData.get("description"),
      character: formData.get("character"),
    }
    setCustomScenarios([...customScenarios, newScenario])
    // Here you would typically send this to a backend API
    alert("Custom scenario created! (This is a demo)")
    event.currentTarget.reset()
  }

  return (
    <>
      <AppSidebar />
      <SidebarInset className="flex flex-col">
        <ModernHeader title="Training Scenarios" subtitle="Select a pre-built scenario or create your own" />

        <div className="flex flex-1 flex-col gap-6 p-4 md:p-6 overflow-auto">
          <Tabs defaultValue="pre-built" className="w-full">
            <TabsList className="grid w-full grid-cols-2 bg-muted p-1 rounded-lg">
              <TabsTrigger
                value="pre-built"
                className="data-[state=active]:bg-background data-[state=active]:shadow-sm"
              >
                Pre-built Scenarios
              </TabsTrigger>
              <TabsTrigger value="custom" className="data-[state=active]:bg-background data-[state=active]:shadow-sm">
                Custom Scenarios
              </TabsTrigger>
            </TabsList>

            <TabsContent value="pre-built" className="mt-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    Select a Scenario to Practice
                  </CardTitle>
                  <CardDescription>
                    Choose from our expertly crafted scenarios to hone your management skills.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="scenario-select" className="text-sm font-medium">
                      Choose your training scenario:
                    </Label>
                    <Select value={selectedScenario} onValueChange={setSelectedScenario}>
                      <SelectTrigger className="w-full h-12 text-left">
                        <SelectValue placeholder="Select a scenario to get started..." />
                      </SelectTrigger>
                      <SelectContent 
                        className="w-full max-h-[300px] overflow-y-auto"
                        position="popper"
                        side="bottom"
                        align="start"
                        sideOffset={4}
                      >
                        {prebuiltScenarios.map((scenario) => (
                          <SelectItem key={scenario.value} value={scenario.value} className="cursor-pointer">
                            <div className="flex items-center gap-2 w-full">
                              <span className="flex-1">{scenario.label}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {selectedScenarioData && (
                    <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200 transition-all duration-300 transform">
                      <CardContent className="p-6">
                        <div className="flex items-start gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 mb-3 flex-wrap">
                              <h3 className="font-semibold text-lg text-gray-900">{selectedScenarioData.label}</h3>
                            </div>
                            <p className="text-gray-700 mb-4 leading-relaxed">{selectedScenarioData.description}</p>
                            <div className="flex items-center gap-4 text-sm text-gray-600">
                              <span className="flex items-center gap-1.5">
                                <Sparkles className="h-4 w-4" />
                                Duration: {selectedScenarioData.duration}
                              </span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  <Button 
                    onClick={handleStartScenario} 
                    disabled={!selectedScenario} 
                    size="lg" 
                    className="w-full transition-all duration-300 hover:scale-[1.02]"
                  >
                    <Play className="h-4 w-4 mr-2" />
                    Start Training Session
                    <ChevronRight className="h-4 w-4 ml-2" />
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="custom" className="mt-6 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PlusCircle className="h-5 w-5" />
                    Create a Custom Scenario
                  </CardTitle>
                  <CardDescription>
                    Tailor a scenario to your specific workplace challenges for a more relevant training experience.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateScenario} className="space-y-6">
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="title" className="text-base font-semibold mb-3 block">
                          Scenario Details
                        </Label>
                        <div className="space-y-4">
                          <div>
                            <Label htmlFor="title" className="text-sm font-medium">
                              Scenario Title
                            </Label>
                            <Input
                              id="title"
                              name="title"
                              placeholder="e.g., Remote Work Discussion"
                              required
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label htmlFor="description" className="text-sm font-medium">
                              Scenario Description
                            </Label>
                            <Textarea
                              id="description"
                              name="description"
                              placeholder="e.g., A team member has been missing deadlines since shifting to remote work"
                              required
                              className="mt-1"
                              rows={3}
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="character" className="text-base font-semibold mb-3 block">
                          Character Details
                        </Label>
                        <div>
                          <Label htmlFor="character" className="text-sm font-medium">
                            AI Character Description
                          </Label>
                          <Textarea
                            id="character"
                            name="character"
                            placeholder="e.g., A previously high-performing employee who is now dealing with home distractions. Include details about their position, your relationship, and the situation."
                            required
                            className="mt-1"
                            rows={4}
                          />
                        </div>
                      </div>
                    </div>

                    <Button type="submit" size="lg" className="w-full">
                      <PlusCircle className="h-4 w-4 mr-2" />
                      Create Custom Scenario
                    </Button>
                  </form>
                </CardContent>
              </Card>

              {customScenarios.length === 0 ? (
                <Alert>
                  <Lightbulb className="h-4 w-4" />
                  <AlertTitle>You haven't created any custom scenarios yet.</AlertTitle>
                  <AlertDescription>
                    Use the form above to create your first personalized training scenario tailored to your specific
                    workplace challenges.
                  </AlertDescription>
                </Alert>
              ) : (
                <Card>
                  <CardHeader>
                    <CardTitle>Your Custom Scenarios</CardTitle>
                    <CardDescription>Manage and access your personalized training scenarios.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4 md:grid-cols-2">
                      {customScenarios.map((scenario, index) => (
                        <Card key={index} className="border-dashed">
                          <CardContent className="p-4">
                            <h4 className="font-semibold mb-2">{scenario.title}</h4>
                            <p className="text-sm text-muted-foreground mb-3">{scenario.description}</p>
                            <Button size="sm" className="w-full">
                              Start Scenario
                            </Button>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </SidebarInset>
    </>
  )
}
