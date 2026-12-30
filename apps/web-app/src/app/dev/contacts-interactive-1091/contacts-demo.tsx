"use client";

import { useMemo, useState } from "react";
import { UsersRound } from "lucide-react";
import { PageHeader, SectionCard } from "@/components/ui/workspace";
import { Button } from "@/components/ui/button";

type Contact = { id: string; first: string; oldNames: string[]; email: string; source: "Jeu" | "Ajout manuel" | "Jeu et ajout manuel"; preference: "Non renseigné" | "Opposition"; plays: number; wins: number; date: string };
const initial: Contact[] = Array.from({ length: 32 }, (_, i) => ({ id: `test-${i}`, first: i === 0 ? "Jean" : i === 1 ? "Alice" : `Client fictif ${i + 1}`, oldNames: i === 0 ? ["Jean-Pierre"] : [], email: `client${i + 1}@example.test`, source: i % 4 === 0 ? "Ajout manuel" : "Jeu", preference: i % 5 === 0 ? "Opposition" : "Non renseigné", plays: i === 0 ? 4 : i % 3 + 1, wins: i === 0 ? 2 : i % 2, date: `2026-04-${String(i % 28 + 1).padStart(2, "0")}` }));
const size = 10;
const cell = "h-11 w-full rounded border border-fog bg-white px-3 font-normal";
const quote = (s: string) => `"${(/^[\s]*[=+@\-\t\r]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`;

export function ContactsDemo() {
  const [contacts, setContacts] = useState(initial);
  const [q, setQ] = useState("");
  const [source, setSource] = useState("all");
  const [preference, setPreference] = useState("all");
  const [sort, setSort] = useState("recent");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [first, setFirst] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const filtered = useMemo(() => contacts.filter(c => `${c.first} ${c.email} ${c.oldNames.join(" ")}`.toLocaleLowerCase("fr").includes(q.toLocaleLowerCase("fr")) && (source === "all" || c.source === source || c.source === "Jeu et ajout manuel") && (preference === "all" || c.preference === preference)).sort((a,b) => sort === "name" ? a.first.localeCompare(b.first,"fr") : sort === "plays" ? b.plays-a.plays : b.date.localeCompare(a.date)), [contacts,q,source,preference,sort]);
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const current = contacts.find(c => c.id === selected);
  function exportCsv() {
    const csv = [["Prénom", "Adresse", "Source", "Préférence", "Participations", "Gains"], ...filtered.map(c => [c.first,c.email,c.source,c.preference,String(c.plays),String(c.wins)])].map(row => row.map(quote).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff",csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href=url; link.download="contacts-fictifs.csv"; link.click(); URL.revokeObjectURL(url);
  }
  function addContact(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address=email.trim();
    if (!address.endsWith("@example.test")) { setError("Utilisez une adresse fictive se terminant par @example.test."); return; }
    setContacts(c => {
      const existing=c.find(row=>row.email===address);
      if (existing) return c.map(row=>row.id===existing.id ? {...row,first:first.trim(),oldNames:[...new Set([...row.oldNames,row.first])],source:row.source==="Jeu"?"Jeu et ajout manuel":row.source,date:"2026-12-29"} : row);
      return [{id: crypto.randomUUID(),first:first.trim(),oldNames:[],email:address,source:"Ajout manuel",preference:"Non renseigné",plays:0,wins:0,date:"2026-12-29"},...c];
    });
    setFirst(""); setEmail(""); setError(""); setQ(""); setSource("all"); setPreference("all"); setPage(1); setAdding(false);
  }
  return <div className="space-y-6 ph-no-capture" data-replay-private>
    <div role="status" className="rounded border border-amber-300 bg-amber-50 p-3 text-sm">Démonstration locale indépendante : utilisez uniquement des données fictives. Les ajouts restent dans cet onglet et disparaissent au rechargement. Aucun accès à Supabase.</div>
    {current ? <><button className="text-sm text-primary underline" onClick={() => setSelected(null)}>← Retour aux contacts</button><PageHeader title={current.first} description="Historique fictif de cette adresse." /><SectionCard><dl className="grid gap-5 sm:grid-cols-2"><div><dt>Adresse e-mail</dt><dd>{current.email}</dd></div><div><dt>Participations liées</dt><dd>{current.plays}</dd></div><div><dt>Préférence marketing</dt><dd>{current.preference}</dd></div><div><dt>Fidélité</dt><dd>Aucune information Fidélité accessible dans cette vue.</dd></div></dl></SectionCard><SectionCard><h2 className="okado-section-title">Historique</h2>{current.plays === 0 ? <p>Aucune participation fictive.</p> : <ol className="divide-y divide-fog">{Array.from({length:current.plays},(_,i)=><li className="space-y-1 py-4 text-sm" key={i}><p>Participation enregistrée · Jeu fictif</p><p>Prénom renseigné : {i === 1 && current.oldNames[0] ? current.oldNames[0] : current.first}</p>{i < current.wins && <p>Gain : Cadeau fictif · retiré</p>}</li>)}</ol>}</SectionCard></> : <>
      <PageHeader title="Contacts" icon={<UsersRound />} description="Retrouvez les échanges et participations de votre établissement." actions={<Button variant="primary" onClick={() => setAdding(true)}>Ajouter un contact</Button>} />
      {adding && <SectionCard><form onSubmit={addContact} className="grid gap-3 sm:grid-cols-2"><h2 className="okado-section-title sm:col-span-2">Ajouter un contact fictif</h2><label>Prénom<input className={cell} value={first} onChange={e=>setFirst(e.target.value)} required maxLength={100} /></label><label>Adresse e-mail<input className={cell} type="email" value={email} onChange={e=>{setEmail(e.target.value);setError("");}} required maxLength={254} /></label>{error && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{error}</p>}<div className="flex gap-2 sm:col-span-2"><Button type="submit">Enregistrer</Button><Button type="button" onClick={()=>{setAdding(false);setError("");}}>Annuler</Button></div></form></SectionCard>}
      <SectionCard className="space-y-5"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="okado-section-title">Tous les contacts</h2><p className="text-sm text-ash">{filtered.length} adresse(s) · {filtered.reduce((n,c)=>n+c.plays,0)} participation(s)</p></div><Button onClick={exportCsv}>Exporter la liste fictive</Button></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><label>Recherche<input className={cell} value={q} placeholder="Adresse ou ancien prénom" onChange={e=>{setQ(e.target.value);setPage(1);}} /></label><label>Source<select className={cell} value={source} onChange={e=>{setSource(e.target.value);setPage(1);}}><option value="all">Toutes les sources</option><option>Jeu</option><option>Ajout manuel</option></select></label><label>Préférences<select className={cell} value={preference} onChange={e=>{setPreference(e.target.value);setPage(1);}}><option value="all">Tous les états</option><option>Non renseigné</option><option>Opposition</option></select></label><label>Trier par<select className={cell} value={sort} onChange={e=>{setSort(e.target.value);setPage(1);}}><option value="recent">Activité récente</option><option value="name">Nom</option><option value="plays">Participations</option></select></label></div>
        <p className="text-xs text-ash">Le regroupement par adresse ne prouve pas l’identité et ne crée aucun consentement.</p>
        {filtered.length === 0 ? <p>Aucun contact ne correspond à votre recherche.</p> : <ul className="divide-y divide-fog">{filtered.slice((page-1)*size,page*size).map(c=><li key={c.id} className="grid gap-2 py-4 text-sm sm:grid-cols-4"><div><button className="font-medium text-primary underline" onClick={()=>setSelected(c.id)}>{c.first}</button><p className="break-all text-ash">{c.email}</p></div><span>{c.plays} participation(s) · {c.wins} gain(s)</span><span>{c.source}</span><span>{c.preference}</span></li>)}</ul>}
        <nav aria-label="Pagination des contacts" className="flex items-center justify-between gap-3"><span>Page {page} sur {pages}</span><div className="flex gap-2"><Button disabled={page<=1} onClick={()=>setPage(p=>p-1)}>Précédent</Button><Button disabled={page>=pages} onClick={()=>setPage(p=>p+1)}>Suivant</Button></div></nav>
      </SectionCard></>}
  </div>;
}
