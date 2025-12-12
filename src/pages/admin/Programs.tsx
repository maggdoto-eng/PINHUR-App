import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { ProgramsListView } from '@/components/admin/programs/ProgramsListView';
import { ProgramEditor } from '@/components/admin/programs/ProgramEditor';

export type AdminProgramView = 'list' | 'editor';

export default function Programs() {
  const [view, setView] = useState<AdminProgramView>('list');
  const [selectedProgramId, setSelectedProgramId] = useState<string | null>(null);

  const handleEditProgram = (programId: string) => {
    setSelectedProgramId(programId);
    setView('editor');
  };

  const handleCreateProgram = () => {
    setSelectedProgramId(null);
    setView('editor');
  };

  const handleBack = () => {
    setSelectedProgramId(null);
    setView('list');
  };

  return (
    <AdminLayout title="Programs" moduleId="programs">
      {view === 'list' ? (
        <ProgramsListView 
          onEditProgram={handleEditProgram}
          onCreateProgram={handleCreateProgram}
        />
      ) : (
        <ProgramEditor 
          programId={selectedProgramId}
          onBack={handleBack}
        />
      )}
    </AdminLayout>
  );
}
