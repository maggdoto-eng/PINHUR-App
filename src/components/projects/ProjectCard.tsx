import { Project } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { MapPin, Users, Lightbulb, Clock, CheckCircle2, Leaf, Heart, BookOpen, Palette, Cpu } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProjectCardProps {
  project: Project;
}

const categoryConfig = {
  education: { icon: BookOpen, color: 'bg-chart-1/10 text-chart-1' },
  health: { icon: Heart, color: 'bg-destructive/10 text-destructive' },
  environment: { icon: Leaf, color: 'bg-primary/10 text-primary' },
  culture: { icon: Palette, color: 'bg-chart-4/10 text-chart-4' },
  technology: { icon: Cpu, color: 'bg-chart-3/10 text-chart-3' },
};

const statusConfig = {
  idea: { icon: Lightbulb, label: 'Idea', color: 'bg-chart-4/10 text-chart-4 border-chart-4/30' },
  in_progress: { icon: Clock, label: 'In Progress', color: 'bg-chart-1/10 text-chart-1 border-chart-1/30' },
  completed: { icon: CheckCircle2, label: 'Completed', color: 'bg-primary/10 text-primary border-primary/30' },
};

export function ProjectCard({ project }: ProjectCardProps) {
  const category = categoryConfig[project.category];
  const status = statusConfig[project.status];
  const CategoryIcon = category.icon;
  const StatusIcon = status.icon;

  return (
    <Card className="overflow-hidden border-border/50 shadow-sm hover:shadow-md transition-all">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className={cn("p-2 rounded-lg", category.color)}>
            <CategoryIcon className="h-5 w-5" />
          </div>
          <Badge variant="outline" className={cn("text-xs gap-1", status.color)}>
            <StatusIcon className="h-3 w-3" />
            {status.label}
          </Badge>
        </div>

        <h3 className="font-semibold text-foreground mb-2 line-clamp-2">{project.title}</h3>
        <p className="text-sm text-muted-foreground line-clamp-2 mb-4">{project.description}</p>

        <div className="flex items-center gap-3 text-xs text-muted-foreground mb-4">
          <span className="flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {project.district}
          </span>
          <span className="flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            {project.teamMembers.length} members
          </span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex -space-x-2">
            {project.teamMembers.slice(0, 3).map((member, i) => (
              <Avatar key={i} className="h-7 w-7 border-2 border-card">
                <AvatarFallback className="bg-primary/10 text-primary text-xs">
                  {member.slice(0, 1)}
                </AvatarFallback>
              </Avatar>
            ))}
            {project.teamMembers.length > 3 && (
              <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center text-xs font-medium border-2 border-card">
                +{project.teamMembers.length - 3}
              </div>
            )}
          </div>
          
          {project.status !== 'completed' && (
            <Button variant="outline" size="sm">
              Join Team
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
