import { useEffect, useMemo, useState } from 'react';
import { useUI } from '../../store/ui';
import {
  useCreateEdge,
  useDeleteEdge,
  useEdges,
  useNodes,
  usePaths,
  useTags,
  useUpdateEdge,
} from '../../api/client';
import type { Edge, Environment, Path } from '../../types';
import { Button, Dialog, FormRow, inputCls } from '../ui/Dialog';
import { TagInput } from '../ui/TagInput';

interface Draft {
  environment: Environment;
  fromPathId: number | null;
  toPathId: number | null;
  configFile: string;
  tags: string[];
  notes: string;
}

export function EdgeDialog() {
  const dialog = useUI((s) => s.dialog);
  const close = useUI((s) => s.closeDialog);
  const currentEnv = useUI((s) => s.env);
  const isCreate = dialog.kind === 'edge-create';
  const isEdit = dialog.kind === 'edge-edit';
  const editingId = isEdit ? dialog.edgeId : null;

  const projectId = useUI((s) => s.projectId);
  const [env, setEnv] = useState<Environment>(currentEnv);
  const { data: nodes } = useNodes(projectId);
  const { data: paths } = usePaths(projectId, env);
  const { data: tags } = useTags(projectId, env);
  const { data: allEdges } = useEdges(currentEnv);
  const existing: Edge | undefined =
    isEdit && allEdges ? allEdges.find((e) => e.id === editingId) : undefined;

  const create = useCreateEdge();
  const update = useUpdateEdge();
  const del = useDeleteEdge();

  const [draft, setDraft] = useState<Draft>({
    environment: currentEnv,
    fromPathId: null,
    toPathId: null,
    configFile: '',
    tags: [],
    notes: '',
  });

  useEffect(() => {
    if (isCreate) {
      setDraft({
        environment: currentEnv,
        fromPathId: null,
        toPathId: null,
        configFile: '',
        tags: [],
        notes: '',
      });
      setEnv(currentEnv);
    } else if (isEdit && existing) {
      setDraft({
        environment: existing.environment,
        fromPathId: existing.fromPathId,
        toPathId: existing.toPathId,
        configFile: existing.configFile ?? '',
        tags: existing.tags ?? [],
        notes: existing.notes ?? '',
      });
      setEnv(existing.environment);
    }
  }, [isCreate, isEdit, existing, currentEnv]);

  const nodeName = useMemo(() => {
    const m = new Map<number, string>();
    for (const n of nodes ?? []) m.set(n.id, n.name);
    return m;
  }, [nodes]);

  const pathLabel = (p: Path) =>
    `${nodeName.get(p.nodeId) ?? '?'} · ${p.method ?? ''} ${p.path}`;

  if (!isCreate && !isEdit) return null;

  const save = async () => {
    if (isCreate) {
      await create.mutateAsync({
        environment: env,
        fromPathId: draft.fromPathId!,
        toPathId: draft.toPathId!,
        configFile: draft.configFile || null,
        tags: draft.tags,
        notes: draft.notes || null,
      });
    } else if (editingId != null) {
      await update.mutateAsync({
        id: editingId,
        body: {
          configFile: draft.configFile || null,
          tags: draft.tags,
          notes: draft.notes || null,
        },
      });
    }
    close();
  };

  return (
    <Dialog
      open
      title={isCreate ? 'New Edge' : 'Edit Edge'}
      onClose={close}
      footer={
        <>
          {isEdit && editingId != null && (
            <Button
              variant="danger"
              onClick={async () => {
                if (confirm('Delete this edge?')) {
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
            disabled={isCreate && (!draft.fromPathId || !draft.toPathId)}
          >
            Save
          </Button>
        </>
      }
    >
      {isCreate && (
        <>
          <FormRow label="Environment">
            <select
              className={inputCls}
              value={env}
              onChange={(e) => {
                setEnv(e.target.value as Environment);
                setDraft({ ...draft, fromPathId: null, toPathId: null });
              }}
            >
              <option value="preprod">preprod</option>
              <option value="prod">prod</option>
            </select>
          </FormRow>
          <FormRow label="From Path">
            <select
              className={inputCls}
              value={draft.fromPathId ?? ''}
              onChange={(e) =>
                setDraft({ ...draft, fromPathId: Number(e.target.value) || null })
              }
            >
              <option value="">— select —</option>
              {(paths ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {pathLabel(p)}
                </option>
              ))}
            </select>
          </FormRow>
          <FormRow label="To Path">
            <select
              className={inputCls}
              value={draft.toPathId ?? ''}
              onChange={(e) =>
                setDraft({ ...draft, toPathId: Number(e.target.value) || null })
              }
            >
              <option value="">— select —</option>
              {(paths ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {pathLabel(p)}
                </option>
              ))}
            </select>
          </FormRow>
        </>
      )}
      <FormRow label="Config File (in calling API's repo)">
        <input
          className={inputCls}
          placeholder="src/clients/PaymentClient.java"
          value={draft.configFile}
          onChange={(e) => setDraft({ ...draft, configFile: e.target.value })}
        />
      </FormRow>
      <FormRow label="Tags">
        <TagInput
          value={draft.tags}
          onChange={(t) => setDraft({ ...draft, tags: t })}
          suggestions={tags ?? []}
        />
      </FormRow>
      <FormRow label="Notes">
        <textarea
          className={inputCls}
          rows={3}
          value={draft.notes}
          onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
        />
      </FormRow>
    </Dialog>
  );
}
