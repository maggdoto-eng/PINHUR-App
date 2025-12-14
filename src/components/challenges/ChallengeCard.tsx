import type { Tables } from '@/integrations/supabase/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Calendar, Users, Trophy, Heart, Crown, Leaf, Palette, Zap } from 'lucide-react';
import { differenceInDays } from 'date-fns';
import { cn } from '@/lib/utils';

interface ChallengeCardProps {
  challenge: Tables<'challenges'>;
}

const categoryConfig = {
  kindness: { icon: Heart, color: 'bg-destructive/10 text-destructive', gradient: 'from-destructive/20 to-transparent' },
  leadership: { icon: Crown, color: 'bg-chart-4/10 text-chart-4', gradient: 'from-chart-4/20 to-transparent' },
  community: { icon: Users, color: 'bg-chart-1/10 text-chart-1', gradient: 'from-chart-1/20 to-transparent' },
  culture: { icon: Palette, color: 'bg-chart-3/10 text-chart-3', gradient: 'from-chart-3/20 to-transparent' },
  environment: { icon: Leaf, color: 'bg-primary/10 text-primary', gradient: 'from-primary/20 to-transparent' },
};

export function ChallengeCard({ challenge }: ChallengeCardProps) {
  const config = categoryConfig[challenge.category] || categoryConfig.community;
  const CategoryIcon = config.icon;
  const daysLeft = challenge.deadline ? differenceInDays(new Date(challenge.deadline), new Date()) : 0;
  const participantsCount = 0; // This would come from a count query
  const progress = Math.min((participantsCount / 150) * 100, 100);

  return (
    <Card className="overflow-hidden border-border/50 shadow-sm motion-card relative">
      <div className={cn("absolute inset-0 bg-gradient-to-br opacity-50", config.gradient)} />
      
      <CardContent className="p-4 relative">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className={cn("p-2.5 rounded-xl", config.color)}>
            <CategoryIcon className="h-5 w-5" />
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="default" className="text-xs bg-primary text-primary-foreground gap-1">
              <Zap className="h-3 w-3" />
              {challenge.points || 0} pts
            </Badge>
          </div>
        </div>

        <h3 className="font-semibold text-foreground mb-2">{challenge.title}</h3>
        <p className="text-sm text-muted-foreground line-clamp-2 mb-4">{challenge.description}</p>

        <div className="flex items-center gap-4 text-xs text-muted-foreground mb-4">
          <span className="flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            {participantsCount} joined
          </span>
          {challenge.deadline && (
            <span className={cn(
              "flex items-center gap-1",
              daysLeft <= 3 && daysLeft > 0 && "text-destructive font-medium"
            )}>
              <Calendar className="h-3.5 w-3.5" />
              {daysLeft > 0 ? `${daysLeft} days left` : daysLeft === 0 ? 'Ends today!' : 'Ended'}
            </span>
          )}
        </div>

        <div className="mb-4">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-muted-foreground">Community Progress</span>
            <span className="font-medium text-foreground">{participantsCount}/150</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        <Button className="w-full gap-2" size="sm" onClick={async () => { (await import('@/lib/haptics')).hapticMedium(); }}>
          <Trophy className="h-4 w-4" />
          Accept Challenge
        </Button>
      </CardContent>
    </Card>
  );
}
