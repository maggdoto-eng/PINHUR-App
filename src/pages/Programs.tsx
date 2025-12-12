import { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProgramsList } from '@/components/programs/ProgramsList';
import { ProgramDetail } from '@/components/programs/ProgramDetail';
import { SessionDetail } from '@/components/programs/SessionDetail';

export type ProgramView = 'list' | 'detail' | 'session';

export interface ViewState {
  view: ProgramView;
  programId?: string;
  sessionId?: string;
}

export default function Programs() {
  const [viewState, setViewState] = useState<ViewState>({ view: 'list' });

  const handleProgramSelect = (programId: string) => {
    setViewState({ view: 'detail', programId });
  };

  const handleSessionSelect = (sessionId: string, programId: string) => {
    setViewState({ view: 'session', sessionId, programId });
  };

  const handleBack = () => {
    if (viewState.view === 'session') {
      setViewState({ view: 'detail', programId: viewState.programId });
    } else {
      setViewState({ view: 'list' });
    }
  };

  return (
    <AppLayout hideBottomNav={viewState.view !== 'list'}>
      {viewState.view === 'list' && (
        <ProgramsList onProgramSelect={handleProgramSelect} />
      )}
      {viewState.view === 'detail' && viewState.programId && (
        <ProgramDetail 
          programId={viewState.programId} 
          onBack={handleBack}
          onSessionSelect={(sessionId) => handleSessionSelect(sessionId, viewState.programId!)}
        />
      )}
      {viewState.view === 'session' && viewState.sessionId && viewState.programId && (
        <SessionDetail 
          sessionId={viewState.sessionId}
          programId={viewState.programId}
          onBack={handleBack}
        />
      )}
    </AppLayout>
  );
}
