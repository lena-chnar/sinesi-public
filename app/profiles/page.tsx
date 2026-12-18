import { AppSidebar } from "@/components/app-sidebar"
import { SidebarInset } from "@/components/ui/sidebar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Plus, Settings, Trash2 } from "lucide-react"
import { ModernHeader } from "@/components/modern-header"

export default function ProfilesPage() {
  return (
    <>
      <AppSidebar />
      <SidebarInset>
        <ModernHeader title="Context Profiles" subtitle="Customize your AI training experience" />

        <div className="flex flex-1 flex-col gap-6 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">Context Profiles</h2>
              <p className="text-muted-foreground">
                Customize how the AI adapts to your specific workplace environment. These profiles help make scenarios
                more realistic and feedback more relevant.
              </p>
            </div>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create New Profile
            </Button>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Default Profile</CardTitle>
                    <Badge variant="default" className="mt-1">
                      Active
                    </Badge>
                  </div>
                  <Button variant="ghost" size="sm">
                    <Settings className="h-4 w-4" />
                  </Button>
                </div>
                <CardDescription>Created: April 14, 2025</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Location:</span>
                    <span>Germany</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Department:</span>
                    <span>Product Management</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Industry:</span>
                    <span>Retail</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Team Size:</span>
                    <span>Small (6-15)</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center h-full p-6">
                <Plus className="h-8 w-8 text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground text-center">
                  Create a new profile for different workplace contexts
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Edit Profile: Default Profile</CardTitle>
              <CardDescription>This is your active profile. Changes will affect all new scenarios.</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="company" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="company">Company & Team</TabsTrigger>
                  <TabsTrigger value="culture">Work Culture</TabsTrigger>
                  <TabsTrigger value="glossary">Glossary</TabsTrigger>
                </TabsList>

                <TabsContent value="company" className="space-y-6">
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="location">Company Location</Label>
                      <Select defaultValue="germany">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="germany">Germany</SelectItem>
                          <SelectItem value="usa">United States</SelectItem>
                          <SelectItem value="uk">United Kingdom</SelectItem>
                          <SelectItem value="canada">Canada</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="department">Department</Label>
                      <Select defaultValue="product-management">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="product-management">Product Management</SelectItem>
                          <SelectItem value="engineering">Engineering</SelectItem>
                          <SelectItem value="marketing">Marketing</SelectItem>
                          <SelectItem value="sales">Sales</SelectItem>
                          <SelectItem value="hr">Human Resources</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="industry">Industry</Label>
                      <Select defaultValue="retail">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="retail">Retail</SelectItem>
                          <SelectItem value="technology">Technology</SelectItem>
                          <SelectItem value="finance">Finance</SelectItem>
                          <SelectItem value="healthcare">Healthcare</SelectItem>
                          <SelectItem value="manufacturing">Manufacturing</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="team-size">Team Size</Label>
                      <Select defaultValue="small">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="small">Small (6-15)</SelectItem>
                          <SelectItem value="medium">Medium (16-50)</SelectItem>
                          <SelectItem value="large">Large (51-200)</SelectItem>
                          <SelectItem value="enterprise">Enterprise (200+)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="company-size">Company Size</Label>
                      <Select defaultValue="medium">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="startup">Startup (1-50)</SelectItem>
                          <SelectItem value="small">Small (51-200)</SelectItem>
                          <SelectItem value="medium">Medium (201-1000)</SelectItem>
                          <SelectItem value="large">Large (1000+)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="work-arrangement">Team Working Arrangement</Label>
                      <Select defaultValue="hybrid">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="remote">Remote</SelectItem>
                          <SelectItem value="hybrid">Hybrid</SelectItem>
                          <SelectItem value="office">In-Office</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="culture" className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Define your workplace culture and communication style preferences.
                  </p>
                  {/* Add culture-specific fields here */}
                </TabsContent>

                <TabsContent value="glossary" className="space-y-4">
                  <p className="text-sm text-muted-foreground">Add company-specific terms and their definitions.</p>
                  {/* Add glossary fields here */}
                </TabsContent>
              </Tabs>

              <div className="flex gap-4 mt-6">
                <Button>Save Changes</Button>
                <Button variant="outline">Cancel</Button>
                <Button variant="destructive" className="ml-auto">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Profile
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </SidebarInset>
    </>
  )
}
