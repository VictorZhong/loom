import { useEffect, useState } from 'react';
import { useUI } from '../../store/ui';
import {
  useCreatePath,
  useDeletePath,
  useNodes,
  usePaths,
  useUpdatePath,
} from '../../api/client';
import type { Environment, Path } from '../../types';
import { Button, Dialog, FormRow, inputCls } from '../ui/Dialog';

interface Draft {
  nodeId: number | null;
  environment: Environment;
  path: string;
  method: string;
  description: string;
}

const METHODS = ['', 'GET', 'POST', 'PUT', 'DELETE', 'PATCH'];

export function PathDialog() {
  const dialog = useUI((s) => s.dialog);
  const close = useUI((s) => s.closeDialog);
  const currentEnv = useUI((s) => s.env);
  const isCreate = dialog.kind === 'path-create';
  const isEdit = dialog.kind === 'path-edit';
  const editingId = isEdit ? dialog.pathId : null;
  const presetNodeId = isCreate ? dialog.nodeId ?? null : null;

  const projectId = useUI((s) => s.projectId);
  const { data: nodes } = useNodes(projectId);
  const { data: allPaths } = usePaths(projectId, currentEnv);
  const existing: Path | undefined = isEdit && allPaths
    ? allPaths.find((p) => p.id === editingId)
    : undefined;

  const create = useCreatePath();
  const update = useUpdatePath();
  const del = useDeletePath();

  const [draft, setDraft] = useState<Draft>({
    nodeId: presetNodeId,
    environment: currentEnv,
    path: '',
    method: '',
    description: '',
  });

  useEffect(() => {
    if (isCreate) {
      setDraft({
        nodeId: presetNodeId,
        environment: currentEnv,
        path: '',
        method: '',
        description: '',
      });
    } else if (isEdit && existing) {
      setDraft({
        nodeId: existing.nodeId,
        environment: existing.environment,
        path: existing.path,
        method: existing.method ?? '',
        description: existing.description ?? '',
      });
    }
  }, [isCreate, isEdit, existing, presetNodeId, currentEnv]);

  if (!isCreate && !isEdit) return null;

  const save = async () => {
    const body: Partial<Path> = {
      nodeId: draft.nodeId!,
      environment: draft.environment,
      path: draft.path,
      method: draft.method || null,
      description: draft.description || null,
    };
    if (isCreate) await create.mutateAsync(body);
    else if (editingId != null) await update.mutateAsync({ id: editingId, body });
    close();
  };

  return (
    <Dialog
      open
      title={isCreate ? 'New Path' : 'Edit Path'}
      onClose={close}
      footer={
        <>
          {isEdit && editingId != null && (
            <Button
              variant="danger"
              onClick={async () => {
                if (confirm('Delete this path? Connected edges will also be removed.')) {
                  await del.mutateAsync(editingId);
                  close();
                }
              }}
              className="mr-auto"
            >
              Delete
            </Button>
          )}
          <Button onClick={close}>Cancel</Button>
          <Button
            variant="primary"
            onClick={save}
            disabled={!draft.nodeId || !draft.path || !draft.environment}
          >
            Save
          </Button>
        </>
      }
    >
      <FormRow label="Node">
        <select
          className={inputCls}
          value={draft.nodeId ?? ''}
          onChange={(e) => setDraft({ ...draft, nodeId: Number(e.target.value) || null })}
        >
          <option value="">— select —</option>
          {(nodes ?? []).map((n) => (
            <option key={n.id} value={n.id}>
              {n.name} ({n.type})
            </option>
          ))}
        </select>
      </FormRow>
      <FormRow label="Environment">
        <select
          className={inputCls}
          value={draft.environment}
          onChange={(e) => setDraft({ ...draft, environment: e.target.value as Environment })}
        >
          <option value="preprod">preprod</option>
          <option value="prod">prod</option>
        </select>
      </FormRow>
      <FormRow label="Path">
        <input
          className={inputCls}
          placeholder="/v1/orders"
          value={draft.path}
          onChange={(e) => setDraft({ ...draft, path: e.target.value })}
        />
      </FormRow>
      <FormRow label="Method">
        <select
          className={inputCls}
          value={draft.method}
          onChange={(e) => setDraft({ ...draft, method: e.target.value })}
        >
          {METHODS.map((m) => (
            <option key={m || 'none'} value={m}>
              {m || '(none)'}
            </option>
          ))}
        </select>
      </FormRow>
      <FormRow label="Description">
        <textarea
          className={inputCls}
          rows={2}
          value={draft.description}
          onChange={(e) => setDraft({ ...draft, description: e.target.value })}
        />
      </FormRow>
    </Dialog>
  );
}
