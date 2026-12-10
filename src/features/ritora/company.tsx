import { useState, type FormEvent } from 'react';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { Building2, Users, Smartphone, FileDown, QrCode, Check, X, Unplug, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Shell, PageHeading } from '@/features/driver/shell';
import { can, roleLabel, type TenantRole } from '@/lib/ritora/rules';
import { companyQuery } from './queries';
import { renameTenant, addMember, setMemberRole, lookupPairingCode, decidePairingCode, revokeDeviceFn, requestExportFn, exportLinkFn } from './company.functions';

const roles: TenantRole[] = ['OWNER', 'EDITOR', 'VIEWER'];
const when = (s: string | null) => s ? new Intl.DateTimeFormat('nl-NL', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Amsterdam' }).format(new Date(s)) : '—';
const fail = (e: unknown) => toast.error(e instanceof Error ? e.message : 'Er ging iets mis.');

export function CompanyPage({ email, initialCode = '' }: { email: string; initialCode?: string }) {
  const { data } = useSuspenseQuery(companyQuery);
  const qc = useQueryClient(); const refresh = () => qc.invalidateQueries({ queryKey: ['company'] });
  const isOwner = can(data.role, 'manage');
  const rename = useServerFn(renameTenant), add = useServerFn(addMember), setRole = useServerFn(setMemberRole), lookup = useServerFn(lookupPairingCode), decide = useServerFn(decidePairingCode), revoke = useServerFn(revokeDeviceFn), requestExport = useServerFn(requestExportFn), link = useServerFn(exportLinkFn);
  const [code, setCode] = useState(initialCode); const [pairing, setPairing] = useState<Awaited<ReturnType<typeof lookup>> | null>(null); const [pairVehicle, setPairVehicle] = useState(data.vehicles[0]?.id ?? ''); const [busy, setBusy] = useState(false);
  async function run(fn: () => Promise<unknown>, ok: string) { setBusy(true); try { await fn(); await refresh(); toast.success(ok); } catch (e) { fail(e); } finally { setBusy(false); } }
  async function check(e?: FormEvent) { e?.preventDefault(); setBusy(true); try { setPairing(await lookup({ data: { code } })); } catch (err) { setPairing(null); fail(err); } finally { setBusy(false); } }
  const today = new Date().toISOString().slice(0, 10); const monthStart = today.slice(0, 8) + '01';
  return <Shell title="Bedrijf" email={email}>
    <PageHeading title={data.tenant.name} subtitle={`Je rol: ${roleLabel[data.role]}. Leden, gekoppelde auto's en exports van deze administratie.`} />
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="panel p-5"><div className="panel-heading mb-4"><Building2 />Bedrijfsgegevens</div>
        <form className="flex gap-2" onSubmit={e => { e.preventDefault(); const name = String(new FormData(e.currentTarget).get('name') ?? ''); void run(() => rename({ data: { name } }), 'Naam opgeslagen'); }}>
          <input className="native-select flex-1" name="name" aria-label="Bedrijfsnaam" defaultValue={data.tenant.name} disabled={!isOwner} required />
          {isOwner && <Button type="submit" disabled={busy}>Opslaan</Button>}
        </form>
      </section>
      <section className="panel p-5"><div className="panel-heading mb-4"><QrCode />Auto koppelen</div>
        {isOwner ? <>
          <form className="flex gap-2" onSubmit={check}><input className="native-select flex-1" aria-label="Koppelcode" placeholder="Code uit de auto, bijv. ABCD-EF12" value={code} onChange={e => setCode(e.target.value)} /><Button type="submit" disabled={busy || code.trim().length < 6}>Controleren</Button></form>
          {pairing && <div className="mt-4 rounded-md border border-border p-4 text-sm">
            <div className="font-semibold">{pairing.device_name}</div>
            <div className="text-muted-foreground text-xs mt-1">{pairing.platform} · installatie …{pairing.install_id_suffix} · verloopt {when(pairing.expires_at)}</div>
            <div className="text-xs mt-3">Wordt gekoppeld aan <strong>{data.tenant.name}</strong></div>
            <label className="form-field mt-3">Voertuig<select value={pairVehicle} onChange={e => setPairVehicle(e.target.value)}><option value="">Geen vast voertuig</option>{data.vehicles.map(v => <option key={v.id} value={v.id}>{v.name} · {v.registration}</option>)}</select></label>
            <div className="flex gap-2 mt-4"><Button disabled={busy} onClick={() => run(async () => { await decide({ data: { code, approve: true, vehicle_id: pairVehicle || null } }); setPairing(null); setCode(''); }, 'Goedgekeurd. Bevestig de koppeling nu in de geparkeerde auto.')}><Check />Goedkeuren</Button><Button variant="outline" disabled={busy} onClick={() => run(async () => { await decide({ data: { code, approve: false, vehicle_id: null } }); setPairing(null); setCode(''); }, 'Koppeling geweigerd')}><X />Weigeren</Button></div>
          </div>}
          <p className="text-[11px] text-muted-foreground mt-3">Kies in de auto "Apparaat koppelen" en scan de QR-code of typ de code hier. Codes zijn 5 minuten geldig en één keer bruikbaar.</p>
        </> : <p className="text-sm text-muted-foreground">Alleen een eigenaar kan auto's koppelen.</p>}
      </section>
    </div>
    <section className="panel p-5 mt-4"><div className="panel-heading mb-4"><Users />Leden</div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>E-mail</th><th>Rol</th><th>Lid sinds</th><th /></tr></thead><tbody>{data.members.map(m => <tr key={m.id}><td>{m.email}{m.user_id === data.userId && <small>Jij</small>}</td><td>{isOwner ? <select className="native-select max-w-40" aria-label={`Rol van ${m.email}`} value={m.role} onChange={e => run(() => setRole({ data: { member_id: m.id, role: e.target.value as TenantRole } }), 'Rol bijgewerkt')}>{roles.map(r => <option key={r} value={r}>{roleLabel[r]}</option>)}</select> : roleLabel[m.role]}</td><td>{when(m.created_at)}</td><td>{isOwner && m.user_id !== data.userId && <Button variant="ghost" size="sm" onClick={() => run(() => setRole({ data: { member_id: m.id, role: null } }), 'Lid verwijderd')}>Verwijderen</Button>}</td></tr>)}</tbody></table></div>
      {isOwner && <form className="flex flex-wrap gap-2 mt-4" onSubmit={e => { e.preventDefault(); const fd = new FormData(e.currentTarget); const form = e.currentTarget; void run(async () => { await add({ data: { email: String(fd.get('email') ?? ''), role: String(fd.get('role')) as TenantRole } }); form.reset(); }, 'Lid toegevoegd'); }}><input className="native-select flex-1 min-w-56" name="email" type="email" required placeholder="E-mailadres van bestaand account" aria-label="E-mailadres nieuw lid" /><select className="native-select max-w-40" name="role" aria-label="Rol nieuw lid" defaultValue="EDITOR">{roles.map(r => <option key={r} value={r}>{roleLabel[r]}</option>)}</select><Button type="submit" disabled={busy}>Toevoegen</Button></form>}
    </section>
    <section className="panel p-5 mt-4"><div className="panel-heading mb-4"><Smartphone />Gekoppelde apparaten</div>
      {data.devices.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Apparaat</th><th>Voertuig</th><th>Status</th><th>Laatst gezien</th><th /></tr></thead><tbody>{data.devices.map(d => <tr key={d.id}><td>{d.name}<small>{d.platform} · {d.credential_prefix}</small></td><td>{data.vehicles.find(v => v.id === d.vehicle_id)?.name ?? '—'}</td><td><span className={`tag ${d.status === 'active' ? 'tag-green' : ''}`}>{d.status === 'active' ? 'Actief' : 'Ingetrokken'}</span></td><td>{when(d.last_seen_at)}</td><td>{isOwner && d.status === 'active' && <Button variant="ghost" size="sm" onClick={() => run(() => revoke({ data: { device_id: d.id } }), 'Apparaat ontkoppeld')}><Unplug />Ontkoppelen</Button>}</td></tr>)}</tbody></table></div> : <p className="text-sm text-muted-foreground">Nog geen auto gekoppeld.</p>}
    </section>
    <section className="panel p-5 mt-4"><div className="panel-heading mb-4"><FileDown />Export aanvragen</div>
      <form className="form-grid" onSubmit={e => { e.preventDefault(); const fd = new FormData(e.currentTarget); const vehicle_ids = fd.getAll('vehicle_ids').map(String); if (!vehicle_ids.length) { toast.error('Kies minstens één voertuig.'); return; } void run(() => requestExport({ data: { format: String(fd.get('format')) as 'pdf' | 'csv', period_from: String(fd.get('from')), period_to: String(fd.get('to')), vehicle_ids, recipient_email: String(fd.get('recipient')) } }), 'Export klaar om te downloaden'); }}>
        <label className="form-field">Van<input type="date" name="from" required defaultValue={monthStart} /></label>
        <label className="form-field">Tot en met<input type="date" name="to" required defaultValue={today} /></label>
        <label className="form-field">Formaat<select name="format" defaultValue="pdf"><option value="pdf">PDF</option><option value="csv">CSV</option></select></label>
        <label className="form-field">Ontvanger<input type="email" name="recipient" required defaultValue={email} /></label>
        <fieldset className="form-field full"><legend className="mb-2">Voertuigen</legend><div className="flex flex-wrap gap-4">{data.vehicles.map(v => <label key={v.id} className="flex items-center gap-2 text-sm whitespace-nowrap"><input type="checkbox" className="size-4 shrink-0" name="vehicle_ids" value={v.id} defaultChecked />{v.name} · {v.registration}</label>)}</div></fieldset>
        <div className="form-field full"><Button type="submit" disabled={busy || !data.vehicles.length}><FileDown />Export maken</Button><p className="text-[11px] text-muted-foreground mt-2">Het rapport toont ontbrekende gegevens en de bron van elke afstand. Een export garandeert geen fiscale compliance. De ontvanger krijgt een e-mail met een downloadlink die 24 uur geldig is.</p></div>
      </form>
      {data.exports.length > 0 && <div className="table-wrap mt-4"><table className="data-table"><thead><tr><th>Aangevraagd</th><th>Periode</th><th>Formaat</th><th>Ontvanger</th><th>Status</th><th /></tr></thead><tbody>{data.exports.map(j => <tr key={j.id}><td>{when(j.created_at)}<small>{j.requested_by_device ? 'via auto' : data.members.find(m => m.user_id === j.requested_by)?.email ?? ''}</small></td><td>{j.period_from} t/m {j.period_to}<small>{j.vehicle_ids.length} voertuig(en)</small></td><td>{j.format.toUpperCase()}</td><td>{j.recipient_email}<small>{j.email_status === 'sent' ? 'E-mail verstuurd' : j.email_status === 'suppressed' ? 'Ontvanger geblokkeerd' : j.email_status === 'failed' ? 'E-mail mislukt' : 'E-mail nog niet verstuurd'}</small></td><td><span className={`tag ${j.status === 'ready' ? 'tag-green' : ''}`}>{j.status === 'ready' ? 'Klaar' : j.status === 'failed' ? 'Mislukt' : 'Bezig'}</span></td><td>{j.status === 'ready' && <Button variant="ghost" size="sm" onClick={async () => { try { const r = await link({ data: { id: j.id } }); if (r.url) window.open(r.url, '_blank', 'noopener'); } catch (e) { fail(e); } }}><Download />Downloaden</Button>}</td></tr>)}</tbody></table></div>}
    </section>
  </Shell>;
}
