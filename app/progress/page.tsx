import { AppSidebar } from "@/components/app-sidebar"
import { SidebarInset } from "@/components/ui/sidebar"
import { ModernHeader } from "@/components/modern-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import {
  Trophy,
  Target,
  Users,
  Brain,
  Calendar,
  Clock,
  CheckCircle,
  Star,
  Lightbulb,
  ShieldCheck,
  BarChart,
  Sparkles,
  ChevronRight,
} from "lucide-react"
import Link from "next/link"

const skillData = [
  {
    category: "Conflict Resolution",
    icon: ShieldCheck,
    color: "text-blue-500",
    bgColor: "bg-blue-500",
    subSkills: [
      {
        name: "Active Listening",
        progress: 17,
        description: "The ability to fully concentrate, understand, and respond to others.",
      },
      { name: "De-escalation", progress: 0, description: "Techniques to prevent and reduce conflicts from worsening." },
      { name: "Mediation", progress: 0, description: "Facilitating resolution between two or more parties." },
    ],
  },
  {
    category: "Team Leadership",
    icon: Users,
    color: "text-green-500",
    bgColor: "bg-green-500",
    subSkills: [
      { name: "Delegation", progress: 0, description: "Effectively assigning tasks and responsibilities." },
      { name: "Team Motivation", progress: 17, description: "Techniques to inspire and energize team members." },
      { name: "Team Development", progress: 17, description: "Growing skills and capabilities of team members." },
    ],
  },
  {
    category: "Decision Making",
    icon: Lightbulb,
    color: "text-purple-500",
    bgColor: "bg-purple-500",
    subSkills: [
      {
        name: "Problem Analysis",
        progress: 0,
        description: "Breaking down complex issues into manageable components.",
      },
      { name: "Options Evaluation", progress: 0, description: "Assessing multiple solutions against criteria." },
      {
        name: "Strategic Thinking",
        progress: 0,
        description: "Considering long-term implications and organizational context.",
      },
    ],
  },
]

const achievementsData = {
  earned: [
    {
      title: "Scenario Novice",
      description: "Complete your first scenario.",
      icon: Trophy,
      date: "2025-07-08",
      category: "Completion",
      color: "text-amber-500",
    },
  ],
  available: [
    {
      title: "Active Listener",
      description: "Reach level 3 in Active Listening skill.",
      icon: Users,
      category: "Skill Mastery",
      color: "text-blue-500",
    },
    {
      title: "Team Motivator",
      description: "Reach level 3 in Team Motivation skill.",
      icon: Sparkles,
      category: "Skill Mastery",
      color: "text-green-500",
    },
    {
      title: "Strategic Thinker",
      description: "Reach level 3 in Strategic Thinking skill.",
      icon: Brain,
      category: "Skill Mastery",
      color: "text-purple-500",
    },
    {
      title: "Mediator",
      description: "Reach level 3 in Mediation skill.",
      icon: ShieldCheck,
      category: "Skill Mastery",
      color: "text-blue-500",
    },
    {
      title: "Delegator",
      description: "Reach level 3 in Delegation skill.",
      icon: Target,
      category: "Skill Mastery",
      color: "text-green-500",
    },
    {
      title: "Analyst",
      description: "Reach level 3 in Problem Analysis skill.",
      icon: Lightbulb,
      category: "Skill Mastery",
      color: "text-purple-500",
    },
  ],
}

const statsData = {
  scenariosCompleted: 2,
  conversationTurns: 0,
  totalTrainingTime: "1h 15m",
  averageRating: 4.2,
  longestStreak: "3 days",
}

export default function ProgressPage() {
  return (
    <>
      <AppSidebar />
      <SidebarInset>
        <ModernHeader title="My Progress" subtitle="Track your growth and achievements" />

        <div className="flex flex-1 flex-col gap-6 p-6">
          <Tabs defaultValue="progress" className="w-full">
            <TabsList className="grid w-full grid-cols-3 bg-muted p-1 rounded-lg">
              <TabsTrigger value="progress" className="data-[state=active]:bg-background data-[state=active]:shadow-sm">
                Progress
              </TabsTrigger>
              <TabsTrigger
                value="achievements"
                className="data-[state=active]:bg-background data-[state=active]:shadow-sm"
              >
                Achievements
              </TabsTrigger>
              <TabsTrigger value="stats" className="data-[state=active]:bg-background data-[state=active]:shadow-sm">
                Stats
              </TabsTrigger>
            </TabsList>

            <TabsContent value="progress" className="mt-6 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>My Leadership Skills</CardTitle>
                  <CardDescription>Track your progress and development across key leadership domains.</CardDescription>
                </CardHeader>
                <CardContent>
                  <Accordion type="single" collapsible className="w-full" defaultValue="item-0">
                    {skillData.map((skill, index) => (
                      <AccordionItem value={`item-${index}`} key={skill.category}>
                        <AccordionTrigger className="hover:no-underline">
                          <div className="flex items-center gap-4 w-full">
                            <div className={`p-2 rounded-lg bg-muted`}>
                              <skill.icon className={`h-6 w-6 ${skill.color}`} />
                            </div>
                            <span className="font-semibold text-lg">{skill.category}</span>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="pt-4 pl-4 border-l-2 ml-6">
                          <div className="space-y-6">
                            {skill.subSkills.map((sub) => (
                              <div key={sub.name}>
                                <div className="flex justify-between items-center mb-1">
                                  <h4 className="font-medium flex items-center">
                                    {sub.name}{" "}
                                    {sub.progress === 0 && (
                                      <Badge variant="secondary" className="ml-2">
                                        New!
                                      </Badge>
                                    )}
                                  </h4>
                                  <span className="text-sm font-mono text-muted-foreground">{sub.progress}%</span>
                                </div>
                                <p className="text-sm text-muted-foreground mb-2">{sub.description}</p>
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Progress value={sub.progress} indicatorClassName={skill.bgColor} />
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      <p>Progress to next level: {sub.progress}%</p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              </div>
                            ))}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-r from-blue-50 to-purple-50">
                <CardContent className="p-6 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-lg">Ready for the next challenge?</h3>
                    <p className="text-muted-foreground">Put your skills to the test in a new scenario.</p>
                  </div>
                  <Button asChild>
                    <Link href="/scenarios/performance-review">
                      Simulate a Scenario <ChevronRight className="h-4 w-4 ml-2" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="achievements" className="mt-6 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Earned Achievements</CardTitle>
                  <CardDescription>Your leadership accomplishments and milestones.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {achievementsData.earned.map((badge) => (
                    <div
                      key={badge.title}
                      className="p-4 border rounded-lg flex items-center gap-4 bg-green-50 border-green-200"
                    >
                      <div className="p-3 rounded-full bg-green-100">
                        <badge.icon className="h-8 w-8 text-green-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold">{badge.title}</h4>
                        <p className="text-sm text-muted-foreground">{badge.description}</p>
                        <p className="text-xs text-green-700 mt-1">
                          Earned: {new Date(badge.date).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Available Skill Badges</CardTitle>
                  <CardDescription>These badges can be earned by reaching level 3 in specific skills.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {achievementsData.available.map((badge) => (
                    <div
                      key={badge.title}
                      className="p-4 border rounded-lg flex items-center gap-4 opacity-70 hover:opacity-100 transition-opacity"
                    >
                      <div className="p-3 rounded-full bg-muted">
                        <badge.icon className={`h-8 w-8 ${badge.color}`} />
                      </div>
                      <div>
                        <h4 className="font-semibold">{badge.title}</h4>
                        <p className="text-sm text-muted-foreground">{badge.description}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="stats" className="mt-6 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Your Training Statistics</CardTitle>
                  <CardDescription>An overview of your training activity and performance.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center gap-3 mb-2">
                      <CheckCircle className="h-6 w-6 text-green-500" />
                      <h4 className="font-semibold text-muted-foreground">Scenarios Completed</h4>
                    </div>
                    <p className="text-4xl font-bold">{statsData.scenariosCompleted}</p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center gap-3 mb-2">
                      <Clock className="h-6 w-6 text-blue-500" />
                      <h4 className="font-semibold text-muted-foreground">Total Training Time</h4>
                    </div>
                    <p className="text-4xl font-bold">{statsData.totalTrainingTime}</p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center gap-3 mb-2">
                      <Star className="h-6 w-6 text-yellow-500" />
                      <h4 className="font-semibold text-muted-foreground">Average Rating</h4>
                    </div>
                    <p className="text-4xl font-bold">{statsData.averageRating}</p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center gap-3 mb-2">
                      <Calendar className="h-6 w-6 text-red-500" />
                      <h4 className="font-semibold text-muted-foreground">Longest Streak</h4>
                    </div>
                    <p className="text-4xl font-bold">{statsData.longestStreak}</p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center gap-3 mb-2">
                      <BarChart className="h-6 w-6 text-purple-500" />
                      <h4 className="font-semibold text-muted-foreground">Conversation Turns</h4>
                    </div>
                    <p className="text-4xl font-bold">{statsData.conversationTurns}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      More detailed statistics will be available as you complete more training scenarios.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </SidebarInset>
    </>
  )
}
