import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { FolderOpen, Pencil, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { saveProjectFn } from './api.functions';
import { PageHeading } from './shell';
import type { Customer, Project } from '@/lib/ritora/types';

function text(fields: FormData, key: string): string {
  const value = fields.get(key);
  return value === null ? '' : String(value).trim();
}

export function ProjectsPage({ projects, customers }: { projects: Project[]; customers: Customer[] }) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const fields = new FormData(event.currentTarget);
    const customerId = text(fields, 'customer_id');
    const payload = {
      ...(editing ? { id: editing.id } : {}),
      name: text(fields, 'name'),
      project_number: text(fields, 'project_number'),
      address: text(fields, 'address'),
      customer_id: customerId || null,
    };
    const result = await saveProjectFn({ data: payload });
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ['ritora'] });
    setShowForm(false);
    setEditing(null);
  }

  const customerName = (id: string | null) => customers.find((customer) => customer.id === id)?.name ?? '—';

  return (
    <>
      <PageHeading
        title="Projects"
        subtitle="Projects you can link to a trip."
        action={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setShowForm((value) => !value);
            }}
          >
            <Plus className="mr-2 size-4" />
            New project
          </Button>
        }
      />

      {error && (
        <div className="conflict-note" role="alert">
          {error}
        </div>
      )}

      {showForm && (
        <section className="panel activity-panel">
          <div className="panel-header">
            <div className="panel-heading">
              <FolderOpen />
              {editing ? `Edit ${editing.name}` : 'New project'}
            </div>
            <Button variant="ghost" size="sm" onClick={() => { setShowForm(false); setEditing(null); }}>
              Close
            </Button>
          </div>
          <form onSubmit={submit} className="trip-body">
            <div className="form-grid">
              <label className="form-field">
                Name
                <input name="name" defaultValue={editing?.name ?? ''} required placeholder="For example Northside depot" />
              </label>
              <label className="form-field">
                Customer
                <select name="customer_id" defaultValue={editing?.customer_id ?? ''}>
                  <option value="">No customer</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="form-field">
                Project number
                <input name="project_number" defaultValue={editing?.project_number ?? ''} />
              </label>
              <label className="form-field">
                Address
                <input name="address" defaultValue={editing?.address ?? ''} />
              </label>
            </div>
            <div className="form-submit">
              <Button disabled={busy} type="submit">
                {busy ? 'Saving…' : 'Save'}
              </Button>
            </div>
          </form>
        </section>
      )}

      <section className="panel activity-panel">
        <div className="panel-header">
          <div className="panel-heading">
            <FolderOpen />
            {projects.length} projects
          </div>
        </div>
        {projects.length === 0 ? (
          <div className="empty-state">
            <FolderOpen />
            <strong>No projects yet</strong>
            Add one to link trips to a project.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Customer</th>
                  <th>Project number</th>
                  <th>Address</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr key={project.id}>
                    <td>{project.name}</td>
                    <td>{customerName(project.customer_id)}</td>
                    <td>{project.project_number || '—'}</td>
                    <td>{project.address || '—'}</td>
                    <td>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${project.name}`}
                        onClick={() => {
                          setEditing(project);
                          setShowForm(true);
                        }}
                      >
                        <Pencil className="size-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
