import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { api, cn } from '../../lib/api';
import { usePageMeta } from '../../lib/seo';
import { useToast } from '../../context/AppProviders';
import { AdminEmpty, AdminError, AdminHead, AdminTableWrap } from './AdminUI';
import { Modal, Spinner } from '../../components/ui';

const TABS = [['categories', 'Categories'], ['provinces', 'Provinces'], ['districts', 'Districts']];
const ICONS = ['waves', 'mountain', 'droplets', 'paw-print', 'landmark', 'compass', 'trees', 'gem'];
const BLANK = { name: '', slug: '', tagline: '', description: '', icon: 'compass', imageUrl: '', sortOrder: 99, provinceId: '' };

export default function AdminTaxonomy() {
  const [tab, setTab] = useState('categories');
  const [meta, setMeta] = useState({ categories: [], provinces: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  usePageMeta('Categories & Places', 'Manage destination categories, provinces and districts.');

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try { setMeta(await api('/meta')); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const openAdd = () => {
    setEditing(null); setFormError('');
    setForm(tab === 'categories' ? { ...BLANK, imageUrl: '/images/destinations/sigiriya.webp' } : { ...BLANK, provinceId: meta.provinces[0]?.id || '' });
    setOpen(true);
  };
  const openEdit = (item) => {
    setEditing(item); setFormError('');
    if (tab === 'categories') setForm({ name: item.name, slug: item.slug, tagline: item.tagline || '', description: item.description || '', icon: item.icon || 'compass', imageUrl: item.imageUrl, sortOrder: item.sortOrder ?? 99, provinceId: '' });
    if (tab === 'provinces') setForm({ ...BLANK, name: item.name, slug: item.slug });
    if (tab === 'districts') setForm({ ...BLANK, name: item.name, slug: item.slug, provinceId: item.provinceId });
    setOpen(true);
  };
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async (e) => {
    e.preventDefault(); setFormError(''); setSaving(true);
    const base = `/admin/${tab}`;
    let payload = {};
    if (tab === 'categories') payload = { name: form.name, slug: form.slug, tagline: form.tagline, description: form.description, icon: form.icon, imageUrl: form.imageUrl, sortOrder: Number(form.sortOrder) || 0 };
    if (tab === 'provinces') payload = { name: form.name, slug: form.slug };
    if (tab === 'districts') payload = { name: form.name, slug: form.slug, provinceId: Number(form.provinceId) };
    try {
      if (editing) await api(`${base}/${editing.id}`, { method: 'PATCH', body: payload });
      else await api(base, { method: 'POST', body: payload });
      toast(`${tab === 'categories' ? 'Category' : tab === 'provinces' ? 'Province' : 'District'} ${editing ? 'updated' : 'added'}.`);
      setOpen(false); await load();
    } catch (err) { setFormError(err.message || 'Could not save.'); }
    finally { setSaving(false); }
  };

  const remove = async (item, label) => {
    if (!window.confirm(`Delete ${label} “${item.name}”? Items that still use it must be moved first.`)) return;
    try { await api(`/admin/${tab}/${item.id}`, { method: 'DELETE' }); toast(`${label} deleted.`); await load(); }
    catch (e) { toast(e.message || 'Could not delete.', 'error'); }
  };

  const districts = meta.provinces.flatMap((p) => p.districts.map((d) => ({ ...d, provinceId: p.id, provinceName: p.name })));
  const actionBtn = 'grid h-8 w-8 place-items-center rounded-full border border-forest/10 transition';

  return (
    <>
      <AdminHead eyebrow="Organisation" title="Categories & places" description="Keep the browsing structure tidy. A category, province or district that still has destinations cannot be deleted." action={<button onClick={openAdd} className="btn-primary"><Plus size={17} /> Add {tab === 'categories' ? 'category' : tab === 'provinces' ? 'province' : 'district'}</button>} />
      <div className="mb-5 flex flex-wrap gap-2">
        {TABS.map(([key, label]) => <button key={key} onClick={() => setTab(key)} className={cn('rounded-full px-4 py-2.5 text-xs font-bold transition', tab === key ? 'bg-forest text-ivory dark:bg-gold dark:text-forest' : 'border border-forest/10 bg-white text-charcoal/60 hover:border-forest/25 dark:border-white/10 dark:bg-night-soft dark:text-ivory/60')}>{label}</button>)}
      </div>
      {loading ? <div className="flex justify-center py-16"><Spinner className="h-6 w-6 text-emerald" /></div> : error ? <AdminError message={error} onRetry={load} /> : (
        <>
          {tab === 'categories' && (meta.categories.length === 0 ? <AdminEmpty title="No categories yet" action={<button onClick={openAdd} className="btn-primary btn-sm">Add category</button>} /> : (
            <AdminTableWrap><table className="w-full min-w-[720px] text-left text-sm">
              <thead><tr className="border-b border-forest/8 bg-forest/[0.025] text-[10px] font-bold tracking-wider text-charcoal/45 uppercase dark:border-white/8 dark:bg-white/[0.03] dark:text-ivory/45"><th className="px-4 py-3">Category</th><th className="px-4 py-3">Tagline</th><th className="px-4 py-3">Icon</th><th className="px-4 py-3">Order</th><th className="px-4 py-3">Places</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
              <tbody>{meta.categories.map((c) => (
                <tr key={c.id} className="border-b border-forest/6 last:border-0 dark:border-white/6">
                  <td className="px-4 py-3"><div className="flex items-center gap-3"><img src={c.imageUrl} alt="" className="h-11 w-14 rounded-xl object-cover" /><div><p className="font-bold">{c.name}</p><p className="text-[11px] text-charcoal/45 dark:text-ivory/45">/{c.slug}</p></div></div></td>
                  <td className="max-w-[220px] px-4 py-3 text-xs text-charcoal/60 dark:text-ivory/60">{c.tagline}</td>
                  <td className="px-4 py-3 text-xs font-semibold">{c.icon}</td><td className="px-4 py-3 text-xs">{c.sortOrder ?? '—'}</td><td className="px-4 py-3 text-xs font-bold">{c.destinationCount}</td>
                  <td className="px-4 py-3"><div className="flex justify-end gap-1.5"><button onClick={() => openEdit(c)} className={`${actionBtn} text-forest hover:border-emerald hover:bg-emerald hover:text-white dark:border-white/10 dark:text-gold`} aria-label={`Edit ${c.name}`}><Pencil size={14} /></button><button onClick={() => remove(c, 'Category')} className={`${actionBtn} text-charcoal/50 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-white/10 dark:text-ivory/50 dark:hover:border-red-500/30 dark:hover:bg-red-500/10`} aria-label={`Delete ${c.name}`}><Trash2 size={14} /></button></div></td>
                </tr>
              ))}</tbody>
            </table></AdminTableWrap>
          ))}
          {tab === 'provinces' && (
            <AdminTableWrap><table className="w-full min-w-[560px] text-left text-sm">
              <thead><tr className="border-b border-forest/8 bg-forest/[0.025] text-[10px] font-bold tracking-wider text-charcoal/45 uppercase dark:border-white/8 dark:bg-white/[0.03] dark:text-ivory/45"><th className="px-4 py-3">Province</th><th className="px-4 py-3">Slug</th><th className="px-4 py-3">Districts</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
              <tbody>{meta.provinces.map((p) => (
                <tr key={p.id} className="border-b border-forest/6 last:border-0 dark:border-white/6"><td className="px-4 py-3 font-bold">{p.name}</td><td className="px-4 py-3 text-xs text-charcoal/50 dark:text-ivory/50">/{p.slug}</td><td className="px-4 py-3 text-xs font-bold">{p.districts.length}</td>
                  <td className="px-4 py-3"><div className="flex justify-end gap-1.5"><button onClick={() => openEdit(p)} className={`${actionBtn} text-forest hover:border-emerald hover:bg-emerald hover:text-white dark:border-white/10 dark:text-gold`} aria-label={`Edit ${p.name}`}><Pencil size={14} /></button><button onClick={() => remove(p, 'Province')} className={`${actionBtn} text-charcoal/50 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-white/10 dark:text-ivory/50`} aria-label={`Delete ${p.name}`}><Trash2 size={14} /></button></div></td>
                </tr>
              ))}</tbody>
            </table></AdminTableWrap>
          )}
          {tab === 'districts' && (
            <AdminTableWrap><table className="w-full min-w-[600px] text-left text-sm">
              <thead><tr className="border-b border-forest/8 bg-forest/[0.025] text-[10px] font-bold tracking-wider text-charcoal/45 uppercase dark:border-white/8 dark:bg-white/[0.03] dark:text-ivory/45"><th className="px-4 py-3">District</th><th className="px-4 py-3">Province</th><th className="px-4 py-3">Slug</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
              <tbody>{districts.map((d) => (
                <tr key={d.id} className="border-b border-forest/6 last:border-0 dark:border-white/6"><td className="px-4 py-3 font-bold">{d.name}</td><td className="px-4 py-3 text-xs font-semibold">{d.provinceName}</td><td className="px-4 py-3 text-xs text-charcoal/50 dark:text-ivory/50">/{d.slug}</td>
                  <td className="px-4 py-3"><div className="flex justify-end gap-1.5"><button onClick={() => openEdit(d)} className={`${actionBtn} text-forest hover:border-emerald hover:bg-emerald hover:text-white dark:border-white/10 dark:text-gold`} aria-label={`Edit ${d.name}`}><Pencil size={14} /></button><button onClick={() => remove(d, 'District')} className={`${actionBtn} text-charcoal/50 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-white/10 dark:text-ivory/50`} aria-label={`Delete ${d.name}`}><Trash2 size={14} /></button></div></td>
                </tr>
              ))}</tbody>
            </table></AdminTableWrap>
          )}
        </>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={`${editing ? 'Edit' : 'Add'} ${tab === 'categories' ? 'category' : tab === 'provinces' ? 'province' : 'district'}`} size="md">
        <form onSubmit={save} className="space-y-4">
          {formError && <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-300" role="alert">{formError}</div>}
          <label className="block"><span className="label">Name</span><input value={form.name} onChange={set('name')} className="input" required /></label>
          {!editing && <label className="block"><span className="label">Slug <span className="normal-case tracking-normal opacity-60">(optional)</span></span><input value={form.slug} onChange={set('slug')} className="input" placeholder="auto-generated from name" /></label>}
          {tab === 'categories' && (
            <>
              <label className="block"><span className="label">Tagline</span><input value={form.tagline} onChange={set('tagline')} className="input" /></label>
              <label className="block"><span className="label">Description</span><textarea value={form.description} onChange={set('description')} rows={2} className="input resize-y" /></label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block"><span className="label">Icon</span><select value={form.icon} onChange={set('icon')} className="input cursor-pointer">{ICONS.map((i) => <option key={i} value={i}>{i}</option>)}</select></label>
                <label className="block"><span className="label">Sort order</span><input type="number" value={form.sortOrder} onChange={set('sortOrder')} className="input" /></label>
              </div>
              <label className="block"><span className="label">Image URL</span><input value={form.imageUrl} onChange={set('imageUrl')} className="input text-xs" /></label>
              {form.imageUrl && <img src={form.imageUrl} alt="Category preview" className="h-28 w-full rounded-2xl object-cover" />}
            </>
          )}
          {tab === 'districts' && <label className="block"><span className="label">Province</span><select value={form.provinceId} onChange={set('provinceId')} className="input cursor-pointer">{meta.provinces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setOpen(false)} className="btn-ghost">Cancel</button><button type="submit" disabled={saving} className="btn-primary">{saving ? <Spinner className="h-4 w-4" /> : <Save size={16} />} {editing ? 'Save changes' : 'Add'}</button></div>
        </form>
      </Modal>
    </>
  );
}
