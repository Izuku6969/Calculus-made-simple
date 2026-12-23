import React, { useState } from 'react';
import { CHALLENGES, type ModuleId } from '@calculus-studio/curriculum';
import { useStudioStore } from './store/useStudioStore';
import { Navbar } from './components/Navbar';
import { Dashboard } from './components/Dashboard';
import { LabWorkspace } from './components/LabWorkspace';
import { SandboxLab } from './components/SandboxLab';
import { SettingsModal } from './components/SettingsModal';
import type { RouteView } from './types/app';

export const App: React.FC = () => {
  const {
    state,
    setTheme,
    toggleTheme,
    setExplanationMode,
    markChallengeCompleted,
    toggleBookmark,
    recordModuleVisit,
    saveEquation,
    deleteEquation,
    resetProgress,
  } = useStudioStore();

  const [route, setRoute] = useState<RouteView>({ page: 'dashboard' });
  const [settingsOpen, setSettingsOpen] = useState(false);

  const openModule = (moduleId: ModuleId) => {
    recordModuleVisit(moduleId);
    setRoute({ page: 'lab', moduleId });
  };

  const isDark = state.theme === 'dark';

  return (
    <div
      className={`flex h-screen w-screen flex-col overflow-hidden ${
        isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      <Navbar
        route={route}
        onNavigate={(v) => {
          if (v.page === 'lab') recordModuleVisit(v.moduleId);
          setRoute(v);
        }}
        theme={state.theme}
        onToggleTheme={toggleTheme}
        onOpenSettings={() => setSettingsOpen(true)}
        completedCount={state.completedChallenges.length}
        totalChallenges={CHALLENGES.length}
      />

      <main className="min-h-0 flex-1 overflow-hidden">
        {route.page === 'dashboard' && (
          <Dashboard
            theme={state.theme}
            completedChallenges={state.completedChallenges}
            bookmarks={state.bookmarks}
            lastModuleId={state.lastModuleId}
            onOpenModule={openModule}
            onOpenSandbox={() => setRoute({ page: 'sandbox' })}
            onToggleBookmark={toggleBookmark}
          />
        )}

        {route.page === 'lab' && (
          <LabWorkspace
            moduleId={route.moduleId}
            theme={state.theme}
            explanationMode={state.explanationMode}
            completedChallenges={state.completedChallenges}
            onSelectModule={openModule}
            onChangeExplanationMode={setExplanationMode}
            onCompleteChallenge={markChallengeCompleted}
          />
        )}

        {route.page === 'sandbox' && (
          <SandboxLab
            theme={state.theme}
            savedEquations={state.savedEquations}
            onSaveEquation={saveEquation}
            onDeleteEquation={deleteEquation}
          />
        )}
      </main>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        theme={state.theme}
        onSetTheme={setTheme}
        explanationMode={state.explanationMode}
        onSetMode={setExplanationMode}
        onResetProgress={resetProgress}
        completedCount={state.completedChallenges.length}
        savedEqCount={state.savedEquations.length}
      />
    </div>
  );
};

export default App;
