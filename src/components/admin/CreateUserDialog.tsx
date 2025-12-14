import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import type { AppRole } from '@/hooks/usePermissions';

interface Program {
  id: string;
  name: string;
}

interface CreateUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function CreateUserDialog({ open, onOpenChange, onSuccess }: CreateUserDialogProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [role, setRole] = useState<AppRole>('participant');
  const [selectedPrograms, setSelectedPrograms] = useState<string[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (open) {
      fetchPrograms();
    }
  }, [open]);

  const fetchPrograms = async () => {
    const { data } = await supabase
      .from('programs')
      .select('id, name')
      .order('name');
    setPrograms(data || []);
  };

  const handleProgramToggle = (programId: string) => {
    setSelectedPrograms(prev =>
      prev.includes(programId)
        ? prev.filter(p => p !== programId)
        : [...prev, programId]
    );
  };

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setFirstName('');
    setLastName('');
    setRole('participant');
    setSelectedPrograms([]);
  };

  const handleCreate = async () => {
    if (!email || !password || !firstName || !lastName) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    if (role === 'organizer' && selectedPrograms.length === 0) {
      toast.error('Please select at least one program for the organizer');
      return;
    }

    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await supabase.functions.invoke('create-user', {
        body: {
          email,
          password,
          firstName,
          lastName,
          role,
          programIds: role === 'organizer' ? selectedPrograms : [],
        },
      });

      if (response.error) {
        throw new Error(response.error.message || 'Failed to create user');
      }

      toast.success('User created successfully');
      resetForm();
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error creating user:', error);
      toast.error(error.message || 'Failed to create user');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[85vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>Create New User</DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 min-h-0 pr-4">
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name *</Label>
                <Input
                  id="firstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="John"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name *</Label>
                <Input
                  id="lastName"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Doe"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="john@example.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password *</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              <Label>Role *</Label>
              <RadioGroup value={role} onValueChange={(value) => setRole(value as AppRole)}>
                <div className="flex items-center space-x-2 p-3 rounded-lg border">
                  <RadioGroupItem value="admin" id="new-admin" />
                  <Label htmlFor="new-admin" className="flex-1 cursor-pointer">
                    <span className="font-medium">Admin</span>
                    <p className="text-sm text-muted-foreground">Full access to everything</p>
                  </Label>
                </div>

                <div className="flex items-center space-x-2 p-3 rounded-lg border">
                  <RadioGroupItem value="organizer" id="new-organizer" />
                  <Label htmlFor="new-organizer" className="flex-1 cursor-pointer">
                    <span className="font-medium">Organizer</span>
                    <p className="text-sm text-muted-foreground">Access to assigned programs</p>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {role === 'organizer' && (
              <div className="space-y-3">
                <Label>Assign Programs *</Label>
                <div className="border rounded-lg p-3 max-h-48 overflow-y-auto space-y-2">
                  {programs.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No programs available</p>
                  ) : (
                    programs.map((program) => (
                      <div
                        key={program.id}
                        className="flex items-center space-x-2 p-2 rounded hover:bg-muted/50"
                      >
                        <Checkbox
                          id={`program-${program.id}`}
                          checked={selectedPrograms.includes(program.id)}
                          onCheckedChange={() => handleProgramToggle(program.id)}
                        />
                        <Label
                          htmlFor={`program-${program.id}`}
                          className="text-sm cursor-pointer flex-1"
                        >
                          {program.name}
                        </Label>
                      </div>
                    ))
                  )}
                </div>
                {selectedPrograms.length === 0 && (
                  <p className="text-sm text-destructive">Select at least one program</p>
                )}
              </div>
            )}
          </div>
        </ScrollArea>

        <DialogFooter className="pt-4 border-t flex-shrink-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Create User
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
