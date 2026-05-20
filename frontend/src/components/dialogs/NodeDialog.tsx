import { useEffect, useState } from 'react';
import { useUI } from '../../store/ui';
import { useCreateNode, useDeleteNode, useNode, useUpdateNode } from '../../api/client';
import type { ColorKey, Node } from '../../types';
import { Button, Dialog, FormRow, inputCls } from '../ui/Dialog';
import { ColorSwatch } from '../ui/ColorSwatch';

interface CreateBody extends Partial<Node> {
  projectId?: number;
}

interface Draft {
  name: string;
  type: string;
  color: ColorKey;
  owner: string;
  supportContact: string;
  gitRepo: string;
  description: string;
}

const empty: Draft = {
  name: '', type: 'api', color: 'slate',
  owner: '', supportContact: '', gitRepo: '', description: '',
};

export function NodeDialog() {
  const dialog = useUI((s) => s.dialog);
  const close = useUI((s) => s.closeDialog);
  const projectId = useUI((s) => s.projectId);
  const isCreate = dialog.kind === 'node-create';
  const isEdit = dialog.kind === 'node-edit';
  const editingId = isEdit ? dialog.nodeId : null;

  const { data: existing } = useNode(editingId);
  const create = useCreateNode();
  const update = useUpdateNode();
  const del = useDeleteNode();

  const [draft, setDraft] = useState<Draft>(empty);

  useEffect(() => {
    if (isCreate) setDraft(empty);
    if (isEdit && existing) {
      const n: Node = existing.node;
      setDraft({
        name: n.name, type: n.type, color: n.color,
        owner: n.owner ?? '', supportContact: n.supportContact ?? '',
        gitRepo: n.gitRepo ?? '', description: n.description ?? '',
      });
    }
  }, [isCreate, isEdit, existing]);

  if (!isCreate && !isEdit) return null;

  const save = async () => {
    if (isCreate) {
      if (projectId == null) return;
      const body: CreateBody = {
        projectId,
        name: draft.name,
        type: draft.type,
        color: draft.color,
        owner: draft.owner || null,
        supportContact: draft.supportContact || null,
        gitRepo: draft.gitRepo || null,
        description: draft.description || null,
      };
      await create.mutateAsync(body as Partial<Node>);
    } else if (editingId != null) {
      const body: Partial<Node> = {
        name: draft.name,
        type: draft.type,
        color: draft.color,
        owner: draft.owner || null,
        supportContact: draft.supportContact || null,
        gitRepo: draft.gitRepo || null,
        description: draft.description || null,
      };
      await update.mutateAsync({ id: editingId, body });
    }
    close();
  };

  return (
    <Dialog
      open
      title={isCreate ? 'New Node' : 'Edit Node'}
      onClose={close}
      footer={
        <>
          {isEdit && editingId != null && (
            <Button
              variant="danger"
              onClick={async () => {
                if (confirm('Delete this node? This will cascade to its paths and edges.')) {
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
          <Button variant="primary" onClick={save} disabled={!draft.name || !draft.type}>
            Save
          </Button>
        </>
      }
    >
      <FormRow label="Name">
        <input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
      </FormRow>
      <FormRow label="Type">
        <select className={inputCls} value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value })}>
          <option value="api">api</option>
          <option value="gateway">gateway</option>
        </select>
      </FormRow>
      <FormRow label="Color">
        <ColorSwatch value={draft.color} onChange={(color) => setDraft({ ...draft, color })} />
      </FormRow>
      <FormRow label="Owner">
        <input className={inputCls} value={draft.owner} onChange={(e) => setDraft({ ...draft, owner: e.target.value })} />
      </FormRow>
      <FormRow label="Support Contact">
        <input className={inputCls} value={draft.supportContact} onChange={(e) => setDraft({ ...draft, supportContact: e.target.value })} />
      </FormRow>
      <FormRow label="Git Repo">
        <input className={inputCls} value={draft.gitRepo} onChange={(e) => setDraft({ ...draft, gitRepo: e.target.value })} />
      </FormRow>
      <FormRow label="Description">
        <textarea
          className={inputCls}
          rows={3}
          value={draft.description}
          onChange={(e) => setDraft({ ...draft, description: e.target.value })}
        />
      </FormRow>
    </Dialog>
  );
}
