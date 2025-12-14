import { AppLayout } from '@/components/layout/AppLayout';
import { ProjectCard } from '@/components/projects/ProjectCard';
import { useProjects } from '@/hooks/useSupabaseData';
import { useAuth } from '@/contexts/AuthContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Card } from '@/components/ui/card';
import { FolderKanban, Plus, Rocket, Users } from 'lucide-react';

export default function Projects() {
  const { user } = useAuth();
  const { projects, loading } = useProjects();

  const myProjects = projects.filter(p => p.creator_id === user?.id);
  const allProjects = projects;

  return (
    <AppLayout>
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-lg border-b border-border/50">
        <div className="px-4 py-4 flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2 bg-clip-text text-transparent bg-gradient-to-r from-chart-1 to-primary">
              <FolderKanban className="h-5 w-5 text-primary" />
              Projects
            </h1>
            <p className="text-sm text-muted-foreground mt-1">Build and join community initiatives</p>
          </div>
          <Button size="sm" className="gap-1.5">
            <Plus className="h-4 w-4" />
            Create
          </Button>
        </div>
      </header>

      <div className="px-4 py-4 motion-fadein">
        <div className="flex justify-end -mt-2 mb-2">
          <button onClick={() => window.location.reload()} className="text-xs text-muted-foreground underline">Refresh</button>
        </div>
        <Tabs defaultValue="all" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="all" className="gap-2">
              <Users className="h-4 w-4" />
              All Projects
            </TabsTrigger>
            <TabsTrigger value="my" className="gap-2">
              <Rocket className="h-4 w-4" />
              My Projects
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-4">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-48 w-full" />
              ))
            ) : allProjects.length > 0 ? (
              allProjects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))
            ) : (
              <Card className="p-12 text-center">
                <FolderKanban className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
                <p className="text-muted-foreground">No projects yet</p>
                <p className="text-sm text-muted-foreground/70 mb-4">Be the first to create a community project!</p>
                <Button className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create Project
                </Button>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="my" className="space-y-4">
            {loading ? (
              Array.from({ length: 2 }).map((_, i) => (
                <Skeleton key={i} className="h-48 w-full" />
              ))
            ) : myProjects.length > 0 ? (
              myProjects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))
            ) : (
              <Card className="p-12 text-center">
                <Rocket className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
                <p className="text-muted-foreground mb-2">No projects yet</p>
                <p className="text-sm text-muted-foreground/70 mb-4">Start your first community project!</p>
                <Button className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create Project
                </Button>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
