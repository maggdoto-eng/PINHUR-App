import { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { OpportunityCard } from '@/components/opportunities/OpportunityCard';
import { useOpportunities } from '@/hooks/useSupabaseData';
import { Skeleton } from '@/components/ui/skeleton';
import { Card } from '@/components/ui/card';
import { Briefcase, Filter, GraduationCap, Heart, Gift, Star } from 'lucide-react';
import { cn } from '@/lib/utils';

const categories = [
  { id: 'all', label: 'All', icon: null },
  { id: 'course', label: 'Courses', icon: GraduationCap },
  { id: 'scholarship', label: 'Scholarships', icon: Star },
  { id: 'job', label: 'Jobs', icon: Briefcase },
  { id: 'volunteer', label: 'Volunteer', icon: Heart },
  { id: 'grant', label: 'Grants', icon: Gift },
];

export default function Opportunities() {
  const [activeCategory, setActiveCategory] = useState('all');
  const { opportunities, loading } = useOpportunities();

  const filteredOpportunities = activeCategory === 'all' 
    ? opportunities 
    : opportunities.filter(o => o.category === activeCategory);

  const featuredOpportunities = filteredOpportunities.filter(o => o.is_featured);
  const regularOpportunities = filteredOpportunities.filter(o => !o.is_featured);

  return (
    <AppLayout>
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-lg border-b border-border/50">
        <div className="px-4 py-4">
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2 bg-clip-text text-transparent bg-gradient-to-r from-primary to-chart-4">
            <Briefcase className="h-5 w-5 text-primary" />
            Opportunities
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Find courses, jobs, and scholarships</p>
        </div>

        {/* Category Filter */}
        <div className="px-4 pb-3 overflow-x-auto scrollbar-hide">
          <div className="flex gap-2">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all whitespace-nowrap",
                  activeCategory === cat.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/50 text-muted-foreground hover:bg-muted"
                )}
              >
                {cat.icon && <cat.icon className="h-3.5 w-3.5" />}
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="px-4 py-4 space-y-6 motion-fadein">
        <div className="flex justify-end -mt-2 mb-2">
          <button onClick={() => window.location.reload()} className="text-xs text-muted-foreground underline">Refresh</button>
        </div>
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-48 w-full" />
            ))}
          </div>
        ) : (
          <>
            {/* Featured Section */}
            {featuredOpportunities.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
                  <Star className="h-4 w-4 text-chart-4" />
                  Featured
                </h2>
                <div className="space-y-4">
                  {featuredOpportunities.map((opportunity) => (
                    <OpportunityCard key={opportunity.id} opportunity={opportunity} />
                  ))}
                </div>
              </div>
            )}

            {/* All Opportunities */}
            <div>
              {featuredOpportunities.length > 0 && (
                <h2 className="text-lg font-semibold text-foreground mb-3">All Opportunities</h2>
              )}
              <div className="space-y-4">
                {regularOpportunities.map((opportunity) => (
                  <OpportunityCard key={opportunity.id} opportunity={opportunity} />
                ))}
              </div>
            </div>

            {filteredOpportunities.length === 0 && (
              <Card className="p-12 text-center">
                <Filter className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
                <p className="text-muted-foreground">No opportunities found</p>
                <p className="text-sm text-muted-foreground/70">Try a different category</p>
              </Card>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
