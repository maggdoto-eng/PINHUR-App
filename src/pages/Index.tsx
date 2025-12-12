import { AppLayout } from '@/components/layout/AppLayout';
import { PostCard } from '@/components/feed/PostCard';
import { mockPosts, mockUser, mockChallenges } from '@/data/mockData';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Bell, Search, Zap, Trophy, Target, TrendingUp } from 'lucide-react';
import heroGradient from '@/assets/hero-gradient.jpg';

export default function Index() {
  const activeChallenge = mockChallenges[0];

  return (
    <AppLayout>
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-lg border-b border-border/50">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10 border-2 border-primary/30">
              <AvatarImage src={mockUser.avatar} alt={mockUser.name} />
              <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                {mockUser.name.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-medium text-foreground">Hey, {mockUser.name.split(' ')[0]}! 👋</p>
              <p className="text-xs text-muted-foreground">Let's make an impact today</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-5 w-5" />
              <span className="absolute top-1 right-1 h-2 w-2 bg-destructive rounded-full" />
            </Button>
            <Button variant="ghost" size="icon">
              <Search className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <div className="px-4 py-4 space-y-5">
        {/* Hero Stats Card */}
        <Card className="overflow-hidden border-0 shadow-lg">
          <div 
            className="relative h-32 bg-cover bg-center"
            style={{ backgroundImage: `url(${heroGradient})` }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-primary/80 to-primary/40" />
            <div className="relative z-10 flex items-center justify-between h-full px-4 py-4">
              <div>
                <h2 className="text-xl font-bold text-primary-foreground mb-1">Your Impact</h2>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <Zap className="h-4 w-4 text-primary-foreground" />
                    <span className="text-lg font-bold text-primary-foreground">{mockUser.points}</span>
                    <span className="text-xs text-primary-foreground/80">points</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Trophy className="h-4 w-4 text-primary-foreground" />
                    <span className="text-lg font-bold text-primary-foreground">{mockUser.badges.length}</span>
                    <span className="text-xs text-primary-foreground/80">badges</span>
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <Badge className="bg-primary-foreground/20 text-primary-foreground border-0">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  Level 3
                </Badge>
                <span className="text-xs text-primary-foreground/80">120 pts to next level</span>
              </div>
            </div>
          </div>
        </Card>

        {/* Featured Challenge */}
        <Card className="border-primary/20 bg-gradient-to-br from-accent/50 to-card">
          <CardContent className="p-4">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <Target className="h-5 w-5 text-primary" />
                <span className="text-sm font-semibold text-foreground">Today's Challenge</span>
              </div>
              <Badge variant="default" className="bg-primary text-primary-foreground text-xs">
                +{activeChallenge.points} pts
              </Badge>
            </div>
            <h3 className="font-semibold text-foreground mb-2">{activeChallenge.title}</h3>
            <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{activeChallenge.description}</p>
            <Button size="sm" className="w-full gap-2">
              <Trophy className="h-4 w-4" />
              Take the Challenge
            </Button>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="grid grid-cols-4 gap-2">
          {[
            { icon: '📺', label: 'Live Sessions' },
            { icon: '🎯', label: 'Opportunities' },
            { icon: '🚀', label: 'Projects' },
            { icon: '📊', label: 'Surveys' },
          ].map((action) => (
            <button
              key={action.label}
              className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-card border border-border/50 hover:border-primary/30 hover:bg-accent/30 transition-colors"
            >
              <span className="text-xl">{action.icon}</span>
              <span className="text-xs text-muted-foreground font-medium">{action.label}</span>
            </button>
          ))}
        </div>

        {/* Feed */}
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4">Latest Updates</h2>
          <div className="space-y-4">
            {mockPosts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
