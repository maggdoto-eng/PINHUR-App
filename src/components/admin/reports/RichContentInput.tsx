import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { supabase } from '@/integrations/supabase/client';
import { AlignLeft, List, ImageIcon, Plus, Trash2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export type ContentType = 'text' | 'bullets' | 'image';

export interface ContentItem {
  type: ContentType;
  value: string; // For text: the text, for bullets: JSON array, for image: URL
}

interface RichContentInputProps {
  label: string;
  value: ContentItem;
  onChange: (value: ContentItem) => void;
  programId: string;
}

export function RichContentInput({ label, value, onChange, programId }: RichContentInputProps) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleTypeChange = (newType: string) => {
    if (!newType) return;
    const type = newType as ContentType;
    
    if (type === 'bullets') {
      onChange({ type, value: JSON.stringify(['']) });
    } else if (type === 'image') {
      onChange({ type, value: '' });
    } else {
      onChange({ type, value: '' });
    }
  };

  const handleTextChange = (text: string) => {
    onChange({ ...value, value: text });
  };

  const getBullets = (): string[] => {
    try {
      return JSON.parse(value.value) || [''];
    } catch {
      return [''];
    }
  };

  const setBullets = (bullets: string[]) => {
    onChange({ ...value, value: JSON.stringify(bullets) });
  };

  const updateBullet = (index: number, text: string) => {
    const bullets = getBullets();
    bullets[index] = text;
    setBullets(bullets);
  };

  const addBullet = () => {
    setBullets([...getBullets(), '']);
  };

  const removeBullet = (index: number) => {
    const bullets = getBullets();
    if (bullets.length > 1) {
      bullets.splice(index, 1);
      setBullets(bullets);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${programId}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('assets')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('assets')
        .getPublicUrl(fileName);

      onChange({ ...value, value: publicUrl });
      toast.success('Image uploaded successfully');
    } catch (error) {
      console.error('Error uploading image:', error);
      toast.error('Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        <ToggleGroup type="single" value={value.type} onValueChange={handleTypeChange} size="sm">
          <ToggleGroupItem value="text" aria-label="Text">
            <AlignLeft className="h-4 w-4" />
          </ToggleGroupItem>
          <ToggleGroupItem value="bullets" aria-label="Bullets">
            <List className="h-4 w-4" />
          </ToggleGroupItem>
          <ToggleGroupItem value="image" aria-label="Image">
            <ImageIcon className="h-4 w-4" />
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      {value.type === 'text' && (
        <Textarea
          value={value.value}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="Enter text..."
          rows={4}
        />
      )}

      {value.type === 'bullets' && (
        <div className="space-y-2">
          {getBullets().map((bullet, index) => (
            <div key={index} className="flex items-center gap-2">
              <span className="text-muted-foreground">•</span>
              <Input
                value={bullet}
                onChange={(e) => updateBullet(index, e.target.value)}
                placeholder={`Point ${index + 1}`}
                className="flex-1"
              />
              {getBullets().length > 1 && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeBullet(index)}
                  className="h-8 w-8"
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              )}
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={addBullet}>
            <Plus className="h-4 w-4 mr-1" />
            Add Point
          </Button>
        </div>
      )}

      {value.type === 'image' && (
        <div className="space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
          {value.value ? (
            <div className="relative">
              <img
                src={value.value}
                alt="Uploaded content"
                className="max-h-48 rounded-lg border object-contain"
              />
              <Button
                variant="destructive"
                size="sm"
                className="absolute top-2 right-2"
                onClick={() => onChange({ ...value, value: '' })}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="w-full"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <ImageIcon className="h-4 w-4 mr-2" />
                  Upload Image
                </>
              )}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

// Helper to render content in review
export function RenderRichContent({ content }: { content: ContentItem | string | null }) {
  if (!content) return <span className="text-muted-foreground">Not provided</span>;

  // Handle legacy string content
  if (typeof content === 'string') {
    return <p className="text-muted-foreground whitespace-pre-wrap">{content}</p>;
  }

  if (content.type === 'text') {
    return <p className="text-muted-foreground whitespace-pre-wrap">{content.value || 'Not provided'}</p>;
  }

  if (content.type === 'bullets') {
    try {
      const bullets = JSON.parse(content.value) as string[];
      if (bullets.length === 0 || (bullets.length === 1 && !bullets[0])) {
        return <span className="text-muted-foreground">Not provided</span>;
      }
      return (
        <ul className="list-disc list-inside text-muted-foreground">
          {bullets.filter(b => b.trim()).map((b, i) => <li key={i}>{b}</li>)}
        </ul>
      );
    } catch {
      return <span className="text-muted-foreground">Not provided</span>;
    }
  }

  if (content.type === 'image') {
    if (!content.value) return <span className="text-muted-foreground">No image</span>;
    return (
      <img
        src={content.value}
        alt="Report content"
        className="max-h-64 rounded-lg border object-contain"
      />
    );
  }

  return null;
}