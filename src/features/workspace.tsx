import { createContext, type ReactNode, useContext, useRef, useState } from 'react';

import { type Vehicle, type Workspace } from './model';
import { readWorkspace, writeWorkspace } from './storage';

type Update = (current: Workspace) => Workspace;
const WorkspaceContext = createContext<{ data: Workspace; activeVehicles: Vehicle[]; update: (modify: Update) => Promise<void> } | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(readWorkspace);
  const current = useRef(data);
  const pending = useRef(Promise.resolve());

  function update(modify: Update) {
    const write = pending.current.then(async () => {
      const next = modify(current.current);
      await writeWorkspace(next);
      current.current = next;
      setData(next);
    });
    pending.current = write.catch(() => {});
    return write;
  }

  const activeVehicles = data.vehicles.filter(vehicle => !vehicle.archived);
  return <WorkspaceContext.Provider value={{ data, activeVehicles, update }}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error('Workspace provider is missing.');
  return value;
}
