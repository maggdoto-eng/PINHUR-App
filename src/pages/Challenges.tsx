import { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { ChallengeCard } from '@/components/challenges/ChallengeCard';
import { useChallenges, useUserProfile, useBadges } from '@/hooks/useSupabaseData';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Trophy, Flame, Target, Award, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

const categories = [
  { id: 'all', label: 'All' },
  { id: 'kindness', label: '💝 Kindness' },
  { id: 'leadership', label: '👑 Leadership' },
  { id: 'community', label: '👥 Community' },
  { id: 'culture', label: '🎭 Culture' },
  { id: 'environment', label: '🌱 Environment' },
];

export default function Challenges() {
  const [activeCategory, setActiveCategory] = useState('all');
  const { challenges, loading: challengesLoading } = useChallenges();
  const { profile, badges: userBadges, loading: profileLoading } = useUserProfile();
  const { badges: allBadges } = useBadges();

  const filteredChallenges = activeCategory === 'all'
    ? challenges
    : challenges.filter(c => c.category === activeCategory);

  const weeklyProgress = 3;
  const weeklyGoal = 5;
  const points = profile?.points || 0;

  return (
    <AppLayout>
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-lg border-b border-border/50">
        <div className="px-4 py-4">
          <h1 className="text-xl font-bold flex items-center gap-2 bg-clip-text text-transparent bg-gradient-to-r from-primary to-chart-4">
            <Trophy className="h-5 w-5 text-primary" />
            Challenges
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Complete challenges and earn rewards</p>
        </div>
      </header>

      <div className="px-4 py-4 space-y-5 motion-fadein">
        {/* Weekly Progress Card */}
        <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-card overflow-hidden">
          <CardContent className="p-4">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-chart-4" />
                <span className="font-semibold text-foreground">Weekly Streak</span>
              </div>
              <Badge variant="outline" className="gap-1 text-chart-4 border-chart-4/30">
                <Zap className="h-3 w-3" />
                {points} pts
              </Badge>
            </div>
            
            <div className="mb-3">
              <div className="flex items-center justify-between text-sm mb-1.5">
                <span className="text-muted-foreground">Challenges this week</span>
                <span className="font-medium text-foreground">{weeklyProgress}/{weeklyGoal}</span>
              </div>
              <Progress value={(weeklyProgress / weeklyGoal) * 100} className="h-2.5" />
            </div>
            
            <p className="text-xs text-muted-foreground">
              Complete {weeklyGoal - weeklyProgress} more challenges to earn bonus points!
            </p>
          </CardContent>
        </Card>

        {/* Badges Preview */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="font-semibold text-foreground flex items-center gap-2">
                <Award className="h-4 w-4 text-chart-4" />
                Your Badges
              </span>
              <span className="text-xs text-muted-foreground">{userBadges.length}/{allBadges.length}</span>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1">
              {userBadges.length > 0 ? (
                userBadges.map((badge) => (
                  <div key={badge.id} className="flex flex-col items-center min-w-[60px]">
                    <div className="h-12 w-12 rounded-full bg-accent flex items-center justify-center text-xl mb-1">
                      {badge.icon || '🏆'}
                    </div>
                    <span className="text-xs text-center text-muted-foreground line-clamp-1">{badge.name}</span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">Complete challenges to earn badges!</p>
              )}
              {allBadges.filter(b => !userBadges.find(ub => ub.id === b.id)).slice(0, 2).map((badge) => (
                <div key={badge.id} className="flex flex-col items-center min-w-[60px] opacity-40">
                  <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center text-xl mb-1 grayscale">
                    {badge.icon || '🏆'}
                  </div>
                  <span className="text-xs text-center text-muted-foreground line-clamp-1">{badge.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Category Filter */}
        <div className="overflow-x-auto scrollbar-hide -mx-4 px-4">
          <div className="flex gap-2">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-sm font-medium transition-all whitespace-nowrap",
                  activeCategory === cat.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/50 text-muted-foreground hover:bg-muted"
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Active Challenges */}
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
            <Target className="h-4 w-4 text-primary" />
            Active Challenges
          </h2>
          <div className="space-y-4">
            {challengesLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-56 w-full" />
              ))
            ) : filteredChallenges.length > 0 ? (
              filteredChallenges.map((challenge) => (
                <ChallengeCard key={challenge.id} challenge={challenge} />
              ))
            ) : (
              <Card className="p-8 text-center">
                <Target className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
                <p className="text-muted-foreground">No challenges found</p>
                <p className="text-sm text-muted-foreground/70">Try a different category</p>
              </Card>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
