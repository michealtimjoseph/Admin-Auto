import { demoWorkspace, type Workspace } from './model';

export function readWorkspace(): Workspace {
  return demoWorkspace();
}

export async function writeWorkspace(_workspace: Workspace) {
  // The browser preview uses temporary sample data.
}
