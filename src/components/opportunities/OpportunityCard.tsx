import type { Tables } from '@/integrations/supabase/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MapPin, Calendar, ExternalLink, Star, GraduationCap, Briefcase, Heart, Gift } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface OpportunityCardProps {
  opportunity: Tables<'opportunities'>;
}

const categoryConfig = {
  course: { icon: GraduationCap, label: 'Course', color: 'bg-chart-1/10 text-chart-1' },
  scholarship: { icon: Star, label: 'Scholarship', color: 'bg-chart-4/10 text-chart-4' },
  job: { icon: Briefcase, label: 'Job', color: 'bg-chart-2/10 text-chart-2' },
  volunteer: { icon: Heart, label: 'Volunteer', color: 'bg-chart-3/10 text-chart-3' },
  grant: { icon: Gift, label: 'Grant', color: 'bg-primary/10 text-primary' },
};

export function OpportunityCard({ opportunity }: OpportunityCardProps) {
  const config = categoryConfig[opportunity.category] || categoryConfig.course;
  const CategoryIcon = config.icon;

  return (
    <Card className={cn(
      "overflow-hidden border-border/50 shadow-sm motion-card",
      opportunity.is_featured && "ring-2 ring-primary/20"
    )}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className={cn("p-2 rounded-lg", config.color)}>
            <CategoryIcon className="h-5 w-5" />
          </div>
          <div className="flex items-center gap-2">
            {opportunity.is_featured && (
              <Badge variant="default" className="text-xs bg-primary text-primary-foreground">
                <Star className="h-3 w-3 mr-1" />
                Featured
              </Badge>
            )}
            <Badge variant="outline" className={cn("text-xs", config.color)}>
              {config.label}
            </Badge>
          </div>
        </div>

        <h3 className="font-semibold text-foreground mb-1 line-clamp-2">{opportunity.title}</h3>
        <p className="text-sm text-muted-foreground mb-3">{opportunity.organization}</p>
        
        <p className="text-sm text-muted-foreground/80 line-clamp-2 mb-4">{opportunity.description}</p>

        <div className="flex items-center gap-3 text-xs text-muted-foreground mb-4">
          {opportunity.location && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {opportunity.location}
            </span>
          )}
          {opportunity.deadline && (
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              Due: {format(new Date(opportunity.deadline), 'MMM d')}
            </span>
          )}
        </div>

        {opportunity.eligibility && (
          <p className="text-xs text-muted-foreground/70 mb-4 p-2 bg-accent/30 rounded-md">
            <span className="font-medium">Eligibility:</span> {opportunity.eligibility}
          </p>
        )}

        {opportunity.apply_link && (
          <Button className="w-full gap-2" size="sm" asChild>
            <a href={opportunity.apply_link} target="_blank" rel="noopener noreferrer" onClick={async () => { (await import('@/lib/haptics')).hapticSelection(); }}>
              Apply Now
              <ExternalLink className="h-4 w-4" />
            </a>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
