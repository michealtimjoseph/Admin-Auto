import Storage from 'expo-sqlite/kv-store';

import { emptyWorkspace, type Workspace } from './model';

const key = 'ivory.workspace.v1';

export function readWorkspace(): Workspace {
  const saved = Storage.getItemSync(key);
  return saved ? JSON.parse(saved) : emptyWorkspace;
}

export async function writeWorkspace(workspace: Workspace) {
  await Storage.setItem(key, JSON.stringify(workspace));
}
