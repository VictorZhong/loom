import { useEffect, useState } from 'react';
import { useUI } from '../../store/ui';
import {
  useCreateProject,
  useDeleteProject,
  useProjects,
  useUpdateProject,
} from '../../api/client';
import { Button, Dialog, FormRow, inputCls } from '../ui/Dialog';

export function ProjectDialog() {
  const dialog = useUI((s) => s.dialog);
  const close = useUI((s) => s.closeDialog);
  const setProjectId = useUI((s) => s.setProjectId);
  const currentProjectId = useUI((s) => s.projectId);
  const isCreate = dialog.kind === 'project-create';
  const isEdit = dialog.kind === 'project-edit';
  const editingId = isEdit ? dialog.projectId : null;

  const { data: projects } = useProjects();
  const existing = isEdit ? projects?.find((p) => p.id === editingId) : undefined;
  const create = useCreateProject();
  const update = useUpdateProject();
  const del = useDeleteProject();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (isCreate) {
      setName('');
      setDescription('');
    } else if (isEdit && existing) {
      setName(existing.name);
      setDescription(existing.description ?? '');
    }
  }, [isCreate, isEdit, existing]);

  if (!isCreate && !isEdit) return null;

  const save = async () => {
    if (isCreate) {
      const created = await create.mutateAsync({ name, description: description || null });
      setProjectId(created.id);
    } else if (editingId != null) {
      await update.mutateAsync({ id: editingId, body: { name, description: description || null } });
    }
    close();
  };

  return (
    <Dialog
      open
      title={isCreate ? 'New Project' : 'Edit Project'}
      onClose={close}
      footer={
        <>
          {isEdit && editingId != null && (
            <Button
              variant="danger"
              onClick={async () => {
                if (
                  confirm(
                    `Delete project "${existing?.name}"? This cascades to ALL nodes, paths, and edges in this project.`,
                  )
                ) {
                  await del.mutateAsync(editingId);
                  if (currentProjectId === editingId) setProjectId(null);
                  close();
                }
              }}
              className="mr-auto"
            >
              Delete
            </Button>
          )}
          <Button onClick={close}>Cancel</Button>
          <Button variant="primary" onClick={save} disabled={!name.trim()}>
            Save
          </Button>
        </>
      }
    >
      <FormRow label="Name">
        <input
          className={inputCls}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="commerce-platform"
        />
      </FormRow>
      <FormRow label="Description">
        <textarea
          className={inputCls}
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </FormRow>
    </Dialog>
  );
}
