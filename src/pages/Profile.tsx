import { AppLayout } from '@/components/layout/AppLayout';
import { useUserProfile, useBadges } from '@/hooks/useSupabaseData';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  User, 
  Settings, 
  LogOut, 
  ChevronRight, 
  Trophy, 
  Zap, 
  Target, 
  Calendar, 
  MapPin,
  Award,
  TrendingUp,
  BookOpen,
  Bell,
  HelpCircle,
  Shield
} from 'lucide-react';
import { format } from 'date-fns';

export default function Profile() {
  const { user, signOut } = useAuth();
  const { profile, badges: userBadges, loading } = useUserProfile();
  const { badges: allBadges } = useBadges();

  const points = profile?.points || 0;
  const currentLevel = Math.floor(points / 100) + 1;
  const pointsToNextLevel = 100 - (points % 100);
  const currentLevelProgress = (points % 100);
  const displayName = profile ? `${profile.first_name} ${profile.last_name}` : 'User';

  const menuItems = [
    { icon: BookOpen, label: 'My Progress', badge: null },
    { icon: Target, label: 'Completed Challenges', badge: '0' },
    { icon: Bell, label: 'Notifications', badge: null },
    { icon: Settings, label: 'Settings', badge: null },
    { icon: HelpCircle, label: 'Help & Support', badge: null },
    { icon: Shield, label: 'Privacy & Security', badge: null },
  ];

  if (loading) {
    return (
      <AppLayout>
        <div className="p-4 space-y-4">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      {/* Header */}
      <header className="bg-gradient-to-br from-primary to-primary/80 px-4 pt-8 pb-16">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-bold text-primary-foreground">Profile</h1>
          <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10">
            <Settings className="h-5 w-5" />
          </Button>
        </div>

        <div className="flex items-center gap-4">
          <Avatar className="h-20 w-20 border-4 border-primary-foreground/30">
            <AvatarImage src={profile?.avatar_url || ''} alt={displayName} />
            <AvatarFallback className="bg-primary-foreground/20 text-primary-foreground text-xl font-bold">
              {displayName.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <h2 className="text-xl font-bold text-primary-foreground">{displayName}</h2>
            <p className="text-primary-foreground/80 text-sm flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {profile?.city || 'Location not set'}
            </p>
            <div className="flex items-center gap-2 mt-2">
              <Badge className="bg-primary-foreground/20 text-primary-foreground border-0">
                <TrendingUp className="h-3 w-3 mr-1" />
                Level {currentLevel}
              </Badge>
              <Badge variant="outline" className="border-primary-foreground/30 text-primary-foreground">
                Participant
              </Badge>
            </div>
          </div>
        </div>
      </header>

      <div className="px-4 -mt-10 space-y-4">
        {/* Stats Card */}
        <Card className="shadow-lg">
          <CardContent className="p-4">
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 text-2xl font-bold text-foreground">
                  <Zap className="h-5 w-5 text-chart-4" />
                  {points}
                </div>
                <p className="text-xs text-muted-foreground">Points</p>
              </div>
              <div className="text-center border-x border-border">
                <div className="flex items-center justify-center gap-1 text-2xl font-bold text-foreground">
                  <Trophy className="h-5 w-5 text-primary" />
                  {userBadges.length}
                </div>
                <p className="text-xs text-muted-foreground">Badges</p>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 text-2xl font-bold text-foreground">
                  <Target className="h-5 w-5 text-chart-1" />
                  0
                </div>
                <p className="text-xs text-muted-foreground">Challenges</p>
              </div>
            </div>
            
            <div>
              <div className="flex items-center justify-between text-sm mb-1.5">
                <span className="text-muted-foreground">Level Progress</span>
                <span className="font-medium text-foreground">{pointsToNextLevel} pts to Level {currentLevel + 1}</span>
              </div>
              <Progress value={currentLevelProgress} className="h-2" />
            </div>
          </CardContent>
        </Card>

        {/* Badges Section */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-4">
              <span className="font-semibold text-foreground flex items-center gap-2">
                <Award className="h-4 w-4 text-chart-4" />
                Badges Earned
              </span>
              <Button variant="ghost" size="sm" className="text-xs text-primary">
                View All
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
            
            <div className="grid grid-cols-4 gap-3">
              {userBadges.length > 0 ? (
                userBadges.map((badge) => (
                  <div key={badge.id} className="flex flex-col items-center">
                    <div className="h-14 w-14 rounded-full bg-accent flex items-center justify-center text-2xl mb-1 shadow-sm">
                      {badge.icon || '🏆'}
                    </div>
                    <span className="text-xs text-center text-foreground font-medium line-clamp-1">{badge.name}</span>
                  </div>
                ))
              ) : (
                <p className="col-span-4 text-sm text-muted-foreground text-center py-4">
                  Complete challenges to earn badges!
                </p>
              )}
              {allBadges.filter(b => !userBadges.find(ub => ub.id === b.id)).slice(0, 4 - userBadges.length).map((badge) => (
                <div key={badge.id} className="flex flex-col items-center opacity-40">
                  <div className="h-14 w-14 rounded-full bg-muted flex items-center justify-center text-2xl mb-1 grayscale">
                    {badge.icon || '🏆'}
                  </div>
                  <span className="text-xs text-center text-muted-foreground line-clamp-1">{badge.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Info Card */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-muted-foreground flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Member since
              </span>
              <span className="text-sm font-medium text-foreground">
                {profile?.created_at ? format(new Date(profile.created_at), 'MMM d, yyyy') : 'N/A'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-t border-border">
              <span className="text-sm text-muted-foreground flex items-center gap-2">
                <User className="h-4 w-4" />
                Email
              </span>
              <span className="text-sm font-medium text-foreground">{profile?.email || user?.email}</span>
            </div>
          </CardContent>
        </Card>

        {/* Menu Items */}
        <Card>
          <CardContent className="p-0">
            {menuItems.map((item, index) => (
              <button
                key={item.label}
                className={`w-full flex items-center justify-between px-4 py-3.5 hover:bg-accent/50 transition-colors ${
                  index !== menuItems.length - 1 ? 'border-b border-border' : ''
                }`}
              >
                <span className="flex items-center gap-3 text-sm font-medium text-foreground">
                  <item.icon className="h-5 w-5 text-muted-foreground" />
                  {item.label}
                </span>
                <div className="flex items-center gap-2">
                  {item.badge && (
                    <Badge variant="default" className="text-xs bg-primary text-primary-foreground">
                      {item.badge}
                    </Badge>
                  )}
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </button>
            ))}
          </CardContent>
        </Card>

        {/* Logout Button */}
        <Button 
          variant="outline" 
          className="w-full gap-2 text-destructive border-destructive/30 hover:bg-destructive/10"
          onClick={() => signOut()}
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>

        <p className="text-center text-xs text-muted-foreground pb-4">
          YouthConnect v1.0.0
        </p>
      </div>
    </AppLayout>
  );
}
