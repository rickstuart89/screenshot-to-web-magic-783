import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { saveCustomerFn } from './api.functions';
import { PageHeading } from './shell';
import type { Customer } from '@/lib/ritora/types';

function text(fields: FormData, key: string): string {
  const value = fields.get(key);
  return value === null ? '' : String(value).trim();
}

export function CustomersPage({ customers }: { customers: Customer[] }) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const fields = new FormData(event.currentTarget);
    const payload = {
      ...(editing ? { id: editing.id } : {}),
      name: text(fields, 'name'),
      company_name: text(fields, 'company_name'),
      address: text(fields, 'address'),
      contact_information: text(fields, 'contact_information'),
      notes: text(fields, 'notes'),
    };
    const result = await saveCustomerFn({ data: payload });
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ['ritora'] });
    setShowForm(false);
    setEditing(null);
  }

  return (
    <>
      <PageHeading
        title="Klanten"
        subtitle="Klanten die je aan een rit kunt koppelen."
        action={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setShowForm((value) => !value);
            }}
          >
            <Plus className="mr-2 size-4" />
            Nieuwe klant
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
              <Users />
              {editing ? `Bewerk ${editing.name}` : 'Nieuwe klant'}
            </div>
            <Button variant="ghost" size="sm" onClick={() => { setShowForm(false); setEditing(null); }}>
              Sluiten
            </Button>
          </div>
          <form onSubmit={submit} className="trip-body">
            <div className="form-grid">
              <label className="form-field">
                Naam
                <input name="name" defaultValue={editing?.name ?? ''} required placeholder="Naam van de klant" />
              </label>
              <label className="form-field">
                Bedrijfsnaam
                <input name="company_name" defaultValue={editing?.company_name ?? ''} />
              </label>
              <label className="form-field">
                Adres
                <input name="address" defaultValue={editing?.address ?? ''} />
              </label>
              <label className="form-field">
                Contactgegevens
                <input name="contact_information" defaultValue={editing?.contact_information ?? ''} placeholder="Telefoon, e-mail of ambos" />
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
            <Users />
            {customers.length} klanten
          </div>
        </div>
        {customers.length === 0 ? (
          <div className="empty-state">
            <Users />
            <strong>Nog geen klanten</strong>
            Voeg er een toe om ritten aan een klant te koppelen.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Naam</th>
                  <th>Bedrijf</th>
                  <th>Adres</th>
                  <th>Contact</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.id}>
                    <td>{customer.name}</td>
                    <td>{customer.company_name || '—'}</td>
                    <td>{customer.address || '—'}</td>
                    <td>{customer.contact_information || '—'}</td>
                    <td>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`${customer.name} bewerken`}
                        onClick={() => {
                          setEditing(customer);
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
