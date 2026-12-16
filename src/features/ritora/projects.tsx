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
      ...(editing ? { id: editing.id, expected_version: editing.expected_version } : {}),
      name: text(fields, 'name'),
      number: text(fields, 'number'),
      location: text(fields, 'location'),
      notes: text(fields, 'notes'),
      ...(customerId ? { customer_id: customerId } : { customer_id: null }),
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
        title="Projecten"
        subtitle="Projecten die je aan een rit kunt koppelen."
        action={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setShowForm((value) => !value);
            }}
          >
            <Plus className="mr-2 size-4" />
            Nieuw project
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
              {editing ? `Bewerk ${editing.name}` : 'Nieuw project'}
            </div>
            <Button variant="ghost" size="sm" onClick={() => { setShowForm(false); setEditing(null); }}>
              Sluiten
            </Button>
          </div>
          <form onSubmit={submit} className="trip-body">
            <div className="form-grid">
              <label className="form-field">
                Naam
                <input name="name" defaultValue={editing?.name ?? ''} required placeholder="Bijvoorbeeld Werk aan de Wage" />
              </label>
              <label className="form-field">
                Klant
                <select name="customer_id" defaultValue={editing?.customer_id ?? ''}>
                  <option value="">Geen klant</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="form-field">
                Projectnummer
                <input name="number" defaultValue={editing?.number ?? ''} />
              </label>
              <label className="form-field">
                Locatie
                <input name="location" defaultValue={editing?.location ?? ''} />
              </label>
              <label className="form-field full">
                Notities
                <textarea name="notes" defaultValue={editing?.notes ?? ''} />
              </label>
            </div>
            <div className="form-submit">
              <Button disabled={busy} type="submit">
                {busy ? 'Opslaan…' : 'Opslaan'}
              </Button>
            </div>
          </form>
        </section>
      )}

      <section className="panel activity-panel">
        <div className="panel-header">
          <div className="panel-heading">
            <FolderOpen />
            {projects.length} projecten
          </div>
        </div>
        {projects.length === 0 ? (
          <div className="empty-state">
            <FolderOpen />
            <strong>Nog geen projecten</strong>
            Voeg er een toe om ritten aan een project te koppelen.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Naam</th>
                  <th>Klant</th>
                  <th>Nummer</th>
                  <th>Locatie</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr key={project.id}>
                    <td>{project.name}</td>
                    <td>{customerName(project.customer_id)}</td>
                    <td>{project.number || '—'}</td>
                    <td>{project.location || '—'}</td>
                    <td>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`${project.name} bewerken`}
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
