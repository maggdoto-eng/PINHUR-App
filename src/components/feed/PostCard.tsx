import type { Tables } from '@/integrations/supabase/types';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Heart, Bookmark, Share2, Play, Megaphone, Sparkles, BookOpen, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { usePostLike } from '@/hooks/usePostInteractions';
import { PostComments } from './PostComments';

interface PostCardProps {
  post: Tables<'posts'>;
}

const typeConfig = {
  highlight: { icon: Sparkles, label: 'Highlight', variant: 'default' as const },
  video: { icon: Play, label: 'Video', variant: 'secondary' as const },
  story: { icon: BookOpen, label: 'Story', variant: 'outline' as const },
  announcement: { icon: Megaphone, label: 'Important', variant: 'destructive' as const },
  challenge: { icon: Trophy, label: 'Challenge', variant: 'default' as const },
  resource: { icon: BookOpen, label: 'Resource', variant: 'secondary' as const },
};

export function PostCard({ post }: PostCardProps) {
  const config = typeConfig[post.post_type] || typeConfig.announcement;
  const TypeIcon = config.icon;
  const authorName = 'Community';
  const tags = post.tags || [];
  
  const { isLiked, likesCount, toggleLike, loading: likeLoading } = usePostLike(
    post.id, 
    post.likes_count || 0
  );

  return (
    <Card className="overflow-hidden border-border/50 shadow-sm hover:shadow-md transition-shadow">
      {post.media_url && post.post_type === 'story' && (
        <div className="relative h-48 overflow-hidden">
          <img 
            src={post.media_url} 
            alt={post.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-card/80 to-transparent" />
        </div>
      )}
      
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10 border-2 border-primary/20">
              <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                {authorName.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold text-sm text-foreground">{authorName}</p>
              <p className="text-xs text-muted-foreground">
                {post.created_at ? formatDistanceToNow(new Date(post.created_at), { addSuffix: true }) : ''}
              </p>
            </div>
          </div>
          <Badge 
            variant={config.variant}
            className={cn(
              "gap-1 text-xs",
              post.post_type === 'challenge' && "bg-primary text-primary-foreground"
            )}
          >
            <TypeIcon className="h-3 w-3" />
            {config.label}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <h3 className="font-semibold text-foreground mb-2 line-clamp-2">{post.title}</h3>
        <p className="text-sm text-muted-foreground line-clamp-3 mb-4">{post.content}</p>
        
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {tags.map((tag) => (
              <Badge key={tag} variant="outline" className="text-xs bg-accent/50">
                #{tag}
              </Badge>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-border/50">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              size="sm" 
              className={cn(
                "gap-1.5 transition-colors",
                isLiked 
                  ? "text-destructive hover:text-destructive" 
                  : "text-muted-foreground hover:text-primary"
              )}
              onClick={toggleLike}
              disabled={likeLoading}
            >
              <Heart className={cn("h-4 w-4", isLiked && "fill-current")} />
              <span className="text-xs">{likesCount}</span>
            </Button>
            <PostComments postId={post.id} commentCount={0} />
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary">
              <Bookmark className="h-4 w-4" />
            </Button>
          </div>
          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary">
            <Share2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
