import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { ADMIN_MODULES, type AppRole } from '@/hooks/usePermissions';

interface RoleAssignmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
  } | null;
  onSuccess: () => void;
}

export function RoleAssignmentDialog({ open, onOpenChange, user, onSuccess }: RoleAssignmentDialogProps) {
  const [role, setRole] = useState<AppRole>('participant');
  const [selectedModules, setSelectedModules] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!user || !open) return;

    const fetchCurrentRole = async () => {
      setFetching(true);
      try {
        // Fetch current role
        const { data: roleData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id)
          .single();

        const currentRole = (roleData?.role as AppRole) || 'participant';
        setRole(currentRole);

        // Fetch module permissions if organizer
        if (currentRole === 'organizer') {
          const { data: permData } = await supabase
            .from('organizer_permissions')
            .select('module')
            .eq('user_id', user.id);

          setSelectedModules(permData?.map(p => p.module) || []);
        } else {
          setSelectedModules([]);
        }
      } catch (error) {
        console.error('Error fetching role:', error);
      } finally {
        setFetching(false);
      }
    };

    fetchCurrentRole();
  }, [user, open]);

  const handleModuleToggle = (moduleId: string) => {
    setSelectedModules(prev =>
      prev.includes(moduleId)
        ? prev.filter(m => m !== moduleId)
        : [...prev, moduleId]
    );
  };

  const handleSave = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Update or insert role
      const { data: existingRole } = await supabase
        .from('user_roles')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (existingRole) {
        await supabase
          .from('user_roles')
          .update({ role })
          .eq('user_id', user.id);
      } else {
        await supabase
          .from('user_roles')
          .insert({ user_id: user.id, role });
      }

      // Handle organizer permissions
      // First, delete all existing permissions
      await supabase
        .from('organizer_permissions')
        .delete()
        .eq('user_id', user.id);

      // If organizer, insert new permissions
      if (role === 'organizer' && selectedModules.length > 0) {
        await supabase
          .from('organizer_permissions')
          .insert(
            selectedModules.map(module => ({
              user_id: user.id,
              module,
            }))
          );
      }

      toast.success('Role updated successfully');
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error('Error updating role:', error);
      toast.error('Failed to update role');
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Assign Role</DialogTitle>
        </DialogHeader>

        {fetching ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-6 py-4">
            <div>
              <p className="text-sm text-muted-foreground mb-4">
                Assigning role for <strong>{user.first_name} {user.last_name}</strong>
              </p>

              <RadioGroup value={role} onValueChange={(value) => setRole(value as AppRole)}>
                <div className="flex items-center space-x-2 p-3 rounded-lg border">
                  <RadioGroupItem value="participant" id="participant" />
                  <Label htmlFor="participant" className="flex-1 cursor-pointer">
                    <span className="font-medium">Participant</span>
                    <p className="text-sm text-muted-foreground">No backend access, mobile app only</p>
                  </Label>
                </div>

                <div className="flex items-center space-x-2 p-3 rounded-lg border">
                  <RadioGroupItem value="organizer" id="organizer" />
                  <Label htmlFor="organizer" className="flex-1 cursor-pointer">
                    <span className="font-medium">Organizer</span>
                    <p className="text-sm text-muted-foreground">Access to assigned programs and modules</p>
                  </Label>
                </div>

                <div className="flex items-center space-x-2 p-3 rounded-lg border">
                  <RadioGroupItem value="admin" id="admin" />
                  <Label htmlFor="admin" className="flex-1 cursor-pointer">
                    <span className="font-medium">Admin</span>
                    <p className="text-sm text-muted-foreground">Full access to everything</p>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {role === 'organizer' && (
              <div className="space-y-3">
                <Label>Backend Module Access</Label>
                <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
                  {ADMIN_MODULES.map((module) => (
                    <div
                      key={module.id}
                      className="flex items-center space-x-2 p-2 rounded border"
                    >
                      <Checkbox
                        id={module.id}
                        checked={selectedModules.includes(module.id)}
                        onCheckedChange={() => handleModuleToggle(module.id)}
                      />
                      <Label htmlFor={module.id} className="text-sm cursor-pointer">
                        {module.label}
                      </Label>
                    </div>
                  ))}
                </div>
                {selectedModules.length === 0 && (
                  <p className="text-sm text-destructive">Select at least one module</p>
                )}
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleSave} 
            disabled={loading || (role === 'organizer' && selectedModules.length === 0)}
          >
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
