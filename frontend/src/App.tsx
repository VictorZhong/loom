import { TopBar } from './components/TopBar';
import { GraphCanvas } from './components/GraphCanvas';
import { DetailDrawer } from './components/DetailDrawer';
import { NodeDialog } from './components/dialogs/NodeDialog';
import { PathDialog } from './components/dialogs/PathDialog';
import { EdgeDialog } from './components/dialogs/EdgeDialog';
import { ProjectDialog } from './components/dialogs/ProjectDialog';

export default function App() {
  return (
    <div className="h-full w-full flex flex-col">
      <TopBar />
      <div className="flex-1 relative min-h-0">
        <GraphCanvas />
        <DetailDrawer />
      </div>
      <ProjectDialog />
      <NodeDialog />
      <PathDialog />
      <EdgeDialog />
    </div>
  );
}
