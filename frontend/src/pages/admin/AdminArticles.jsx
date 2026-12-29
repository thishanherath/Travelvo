import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, Eye, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { api, formatDate } from '../../lib/api';
import { usePageMeta } from '../../lib/seo';
import { useToast } from '../../context/AppProviders';
import { AdminEmpty, AdminError, AdminHead, AdminTableWrap, StatusPill } from './AdminUI';
import { Modal, Spinner, Toggle } from '../../components/ui';

const BLANK = { title: '', slug: '', excerpt: '', content: '', imageUrl: '/images/destinations/kandy.webp', authorName: 'LankaExplore Editorial', category: 'Guides', readTime: 5, published: true };

export default function AdminArticles() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [fields, setFields] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);
  const { toast } = useToast();
  usePageMeta('Manage Travel Articles', 'Create, edit and publish LankaExplore travel stories.');

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try { const res = await api('/admin/articles'); setItems(res.items); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const openEditor = (article = null) => {
    setEditing(article); setForm(article ? { ...article } : BLANK); setFields({}); setFormError(''); setOpen(true);
  };
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const uploadCover = async (file) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) { toast('Choose a JPEG, PNG or WebP image up to 5 MB.', 'error'); return; }
    setUploading(true);
    try { const fd = new FormData(); fd.append('file', file); const res = await api('/uploads', { method: 'POST', body: fd }); setForm((f) => ({ ...f, imageUrl: res.image.url })); }
    catch (e) { toast(e.message || 'Upload failed.', 'error'); }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = ''; }
  };

  const save = async (e) => {
    e.preventDefault(); setFields({}); setFormError(''); setSaving(true);
    const payload = { ...form, readTime: Number(form.readTime) || 5, published: !!form.published };
    try {
      if (editing) await api(`/admin/articles/${editing.id}`, { method: 'PUT', body: payload });
      else await api('/admin/articles', { method: 'POST', body: payload });
      toast(editing ? 'Article updated.' : 'Article published.');
      setOpen(false); await load();
    } catch (err) { setFormError(err.message || 'Could not save the article.'); setFields(err.fields || {}); }
    finally { setSaving(false); }
  };

  const remove = async (a) => {
    if (!window.confirm(`Delete “${a.title}”? This cannot be undone.`)) return;
    try { await api(`/admin/articles/${a.id}`, { method: 'DELETE' }); setItems((l) => l.filter((x) => x.id !== a.id)); toast('Article deleted.'); }
    catch (e) { toast(e.message || 'Could not delete the article.', 'error'); }
  };

  return (
    <>
      <AdminHead eyebrow="Content" title="Travel articles" description="Write and edit the stories shown on the Travel Stories page." action={<button onClick={() => openEditor(null)} className="btn-primary"><Plus size={17} /> New article</button>} />
      {loading ? <div className="flex justify-center py-16"><Spinner className="h-6 w-6 text-emerald" /></div> : error ? <AdminError message={error} onRetry={load} /> : items.length === 0 ? <AdminEmpty title="No articles yet" description="Write your first travel story." action={<button onClick={() => openEditor(null)} className="btn-primary btn-sm"><Plus size={15} /> New article</button>} /> : (
        <AdminTableWrap>
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead><tr className="border-b border-forest/8 bg-forest/[0.025] text-[10px] font-bold tracking-wider text-charcoal/45 uppercase dark:border-white/8 dark:bg-white/[0.03] dark:text-ivory/45"><th className="px-4 py-3">Story</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Read time</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Date</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id} className="border-b border-forest/6 last:border-0 dark:border-white/6">
                  <td className="px-4 py-3"><div className="flex items-center gap-3"><img src={a.imageUrl} alt="" className="h-12 w-16 shrink-0 rounded-xl object-cover" /><div className="min-w-0"><p className="max-w-[320px] truncate font-bold">{a.title}</p><p className="max-w-[300px] truncate text-[11px] text-charcoal/45 dark:text-ivory/45">/{a.slug}</p></div></div></td>
                  <td className="px-4 py-3 text-xs font-semibold">{a.category}</td>
                  <td className="px-4 py-3 text-xs">{a.readTime} min</td>
                  <td className="px-4 py-3"><StatusPill status={a.published ? 'published' : 'draft'} /></td>
                  <td className="px-4 py-3 text-[11px] text-charcoal/50 dark:text-ivory/50">{formatDate(a.createdAt)}</td>
                  <td className="px-4 py-3"><div className="flex justify-end gap-1.5">
                    <Link to={`/stories/${a.slug}`} className="grid h-8 w-8 place-items-center rounded-full border border-forest/10 text-charcoal/50 hover:text-forest dark:border-white/10 dark:text-ivory/50" aria-label={`View ${a.title}`}><Eye size={14} /></Link>
                    <button onClick={() => openEditor(a)} className="grid h-8 w-8 place-items-center rounded-full border border-forest/10 text-forest hover:border-emerald hover:bg-emerald hover:text-white dark:border-white/10 dark:text-gold" aria-label={`Edit ${a.title}`}><Pencil size={14} /></button>
                    <button onClick={() => remove(a)} className="grid h-8 w-8 place-items-center rounded-full border border-forest/10 text-charcoal/50 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-white/10 dark:text-ivory/50 dark:hover:border-red-500/30 dark:hover:bg-red-500/10 dark:hover:text-red-300" aria-label={`Delete ${a.title}`}><Trash2 size={14} /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </AdminTableWrap>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit article' : 'New travel article'} size="lg">
        <form onSubmit={save} className="space-y-4">
          {formError && <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-300" role="alert">{formError}</div>}
          <label className="block"><span className="label">Title</span><input value={form.title} onChange={set('title')} className="input" />{fields.title && <span className="mt-1 block text-xs font-semibold text-red-600 dark:text-red-300">{fields.title}</span>}</label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="label">Slug <span className="normal-case tracking-normal opacity-60">(optional)</span></span><input value={form.slug} onChange={set('slug')} className="input" placeholder="auto-generated from title" /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block"><span className="label">Category</span><input value={form.category} onChange={set('category')} list="article-cats" className="input" /><datalist id="article-cats">{['Guides', 'Culture', 'Beaches', 'Nature', 'Journeys', 'Wildlife', 'Food'].map((c) => <option key={c} value={c} />)}</datalist></label>
              <label className="block"><span className="label">Read time (min)</span><input type="number" min="1" max="60" value={form.readTime} onChange={set('readTime')} className="input" /></label>
            </div>
          </div>
          <label className="block"><span className="label">Excerpt</span><textarea value={form.excerpt} onChange={set('excerpt')} rows={2} className="input resize-y" placeholder="A short teaser shown on cards." />{fields.excerpt && <span className="mt-1 block text-xs font-semibold text-red-600 dark:text-red-300">{fields.excerpt}</span>}</label>
          <div>
            <span className="label">Cover image</span>
            <div className="flex flex-col gap-3 sm:flex-row">
              {form.imageUrl && <img src={form.imageUrl} alt="Cover preview" className="h-24 w-full rounded-2xl object-cover sm:w-40" />}
              <div className="flex-1 space-y-2">
                <input value={form.imageUrl} onChange={set('imageUrl')} className="input text-xs" placeholder="/images/… or https://…" aria-label="Cover image URL" />
                <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="btn-ghost btn-sm">{uploading ? <Spinner className="h-3.5 w-3.5" /> : <Camera size={13} />} {uploading ? 'Uploading…' : 'Upload cover'}</button>
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => uploadCover(e.target.files?.[0])} />
              </div>
            </div>
            {fields.imageUrl && <span className="mt-1 block text-xs font-semibold text-red-600 dark:text-red-300">{fields.imageUrl}</span>}
          </div>
          <label className="block"><span className="label">Story</span><textarea value={form.content} onChange={set('content')} rows={12} className="input resize-y font-medium leading-relaxed" placeholder="Write your story. Separate paragraphs with a blank line." />{fields.content && <span className="mt-1 block text-xs font-semibold text-red-600 dark:text-red-300">{fields.content}</span>}</label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className="label">Author name</span><input value={form.authorName} onChange={set('authorName')} className="input" /></label>
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-forest/[0.03] px-4 py-3 dark:bg-white/[0.04]"><div><p className="text-sm font-bold">Published</p><p className="text-[11px] text-charcoal/50 dark:text-ivory/50">Visible on Travel Stories</p></div><Toggle checked={!!form.published} onChange={(v) => setForm((f) => ({ ...f, published: v }))} label="Published" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost">Cancel</button>
            <button type="submit" disabled={saving || uploading} className="btn-primary">{saving ? <Spinner className="h-4 w-4" /> : <Save size={16} />} {saving ? 'Saving…' : editing ? 'Save article' : 'Publish article'}</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
