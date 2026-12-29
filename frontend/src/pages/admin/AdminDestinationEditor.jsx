import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Camera, Check, ImagePlus, Save, Trash2 } from 'lucide-react';
import { ErrorState, PageLoader, Spinner, Toggle } from '../../components/ui';
import { api } from '../../lib/api';
import { usePageMeta } from '../../lib/seo';
import { useToast } from '../../context/AppProviders';
import { AdminHead } from './AdminUI';

const EMPTY = {
  name: '', slug: '', categoryId: '', districtId: '', tagline: '', shortDescription: '', description: '', history: '', culture: '',
  attractions: '', thingsToDo: '', bestTime: '', travelTips: '', safetyInfo: '', entryFee: '', openingHours: '', infoVerified: false,
  budgetLow: 6500, budgetMid: 15000, budgetHigh: 32000, latitude: 7.9, longitude: 80.7, imageUrl: '', gallery: [],
  featured: false, hiddenGem: false, popularity: 50, experiences: '', isPublished: true
};
const toList = (v) => (Array.isArray(v) ? v.join('\n') : '');
const splitLines = (v) => String(v || '').split('\n').map((x) => x.trim()).filter(Boolean);

function Section({ title, hint, children }) {
  return (
    <section className="rounded-3xl border border-forest/8 bg-white p-5 shadow-[0_18px_50px_-40px_rgba(18,55,42,0.4)] sm:p-6 dark:border-white/8 dark:bg-night-soft">
      <h2 className="font-display text-lg font-extrabold">{title}</h2>
      {hint && <p className="mt-0.5 mb-4 text-xs text-charcoal/50 dark:text-ivory/50">{hint}</p>}
      <div className={hint ? '' : 'mt-4'}>{children}</div>
    </section>
  );
}
function Field({ label, hint, error, children, className = '' }) {
  return <label className={`block ${className}`}><span className="label">{label}</span>{children}{hint && <span className="mt-1 block text-[11px] text-charcoal/45 dark:text-ivory/45">{hint}</span>}{error && <span className="mt-1 block text-xs font-semibold text-red-600 dark:text-red-300">{error}</span>}</label>;
}

export default function AdminDestinationEditor() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const { toast } = useToast();
  const [form, setForm] = useState(EMPTY);
  const [meta, setMeta] = useState({ categories: [], provinces: [] });
  const [provinceId, setProvinceId] = useState('');
  const [fields, setFields] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState('');
  const coverRef = useRef(null);
  const galleryRef = useRef(null);
  usePageMeta(isEdit ? 'Edit Destination' : 'Add Destination', 'Admin destination editor.');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true); setError('');
      try {
        const m = await api('/meta');
        if (!active) return;
        setMeta(m);
        if (isEdit) {
          const res = await api(`/admin/destinations/${id}`);
          if (!active) return;
          const d = res.destination;
          setForm({ ...EMPTY, ...d, attractions: toList(d.attractions), thingsToDo: toList(d.thingsToDo), travelTips: toList(d.travelTips), experiences: (d.experiences || []).join(', '), gallery: d.gallery || [] });
          const dist = m.provinces.flatMap((p) => p.districts.map((x) => ({ ...x, provinceId: p.id }))).find((x) => x.id === d.districtId);
          setProvinceId(dist ? String(dist.provinceId) : '');
        } else { setForm(EMPTY); setProvinceId(''); }
      } catch (e) { if (active) setError(e.message || 'Could not load the editor.'); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [id, isEdit]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const setVal = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const districts = provinceId ? (meta.provinces.find((p) => p.id === Number(provinceId))?.districts || []) : meta.provinces.flatMap((p) => p.districts.map((d) => ({ ...d, provinceName: p.name })));

  const uploadFiles = async (files, target) => {
    const list = [...files];
    if (!list.length) return;
    setUploading(target);
    const urls = [];
    for (const file of list) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { toast(`${file.name} is not a JPEG, PNG or WebP image.`, 'error'); continue; }
      if (file.size > 5 * 1024 * 1024) { toast(`${file.name} is larger than 5 MB.`, 'error'); continue; }
      try { const fd = new FormData(); fd.append('file', file); const res = await api('/uploads', { method: 'POST', body: fd }); urls.push(res.image.url); }
      catch (e) { toast(e.message || 'Upload failed.', 'error'); }
    }
    if (target === 'cover' && urls[0]) setForm((f) => ({ ...f, imageUrl: urls[0], gallery: [...new Set([urls[0], ...f.gallery])] }));
    if (target === 'gallery' && urls.length) setForm((f) => ({ ...f, gallery: [...new Set([...f.gallery, ...urls])] }));
    setUploading('');
    if (coverRef.current) coverRef.current.value = '';
    if (galleryRef.current) galleryRef.current.value = '';
  };

  const submit = async (e) => {
    e.preventDefault(); setFields({}); setError(''); setSaving(true);
    const payload = {
      ...form,
      slug: form.slug.trim(),
      categoryId: Number(form.categoryId), districtId: Number(form.districtId),
      budgetLow: Number(form.budgetLow), budgetMid: Number(form.budgetMid), budgetHigh: Number(form.budgetHigh),
      latitude: Number(form.latitude), longitude: Number(form.longitude), popularity: Number(form.popularity),
      attractions: splitLines(form.attractions), thingsToDo: splitLines(form.thingsToDo), travelTips: splitLines(form.travelTips),
      experiences: String(form.experiences).split(',').map((x) => x.trim()).filter(Boolean),
      gallery: form.gallery.filter(Boolean)
    };
    try {
      if (isEdit) await api(`/admin/destinations/${id}`, { method: 'PUT', body: payload });
      else await api('/admin/destinations', { method: 'POST', body: payload });
      toast(isEdit ? 'Destination updated.' : 'Destination created.');
      navigate('/admin/destinations');
    } catch (err) { setError(err.message || 'Could not save the destination.'); setFields(err.fields || {}); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    finally { setSaving(false); }
  };

  if (loading) return <PageLoader label="Loading editor…" />;
  if (error && !meta.categories.length) return <ErrorState title="Editor could not be loaded" message={error} onRetry={() => window.location.reload()} />;

  return (
    <>
      <Link to="/admin/destinations" className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-charcoal/55 hover:text-emerald dark:text-ivory/55 dark:hover:text-gold"><ArrowLeft size={14} /> All destinations</Link>
      <AdminHead eyebrow="Content" title={isEdit ? `Edit ${form.name || 'destination'}` : 'Add a new destination'} description="Fields marked by validation are required. Unverified fees and hours stay blank on the public page — we never guess them." />
      {error && <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-300" role="alert">{error}</div>}
      <form onSubmit={submit} className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <Section title="Basic information">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name *" error={fields.name}><input value={form.name} onChange={set('name')} className="input" placeholder="e.g. Sigiriya" /></Field>
              <Field label="URL slug" hint="Leave blank to generate it from the name."><input value={form.slug} onChange={set('slug')} className="input" placeholder="sigiriya" /></Field>
              <Field label="Category *" error={fields.categoryId}><select value={form.categoryId} onChange={set('categoryId')} className="input cursor-pointer"><option value="">Choose a category</option>{meta.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Province"><select value={provinceId} onChange={(e) => { setProvinceId(e.target.value); setVal('districtId', ''); }} className="input cursor-pointer"><option value="">All provinces</option>{meta.provinces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
                <Field label="District *" error={fields.districtId}><select value={form.districtId} onChange={set('districtId')} className="input cursor-pointer"><option value="">Choose</option>{districts.map((d) => <option key={d.id} value={d.id}>{d.name}{!provinceId && d.provinceName ? ` (${d.provinceName})` : ''}</option>)}</select></Field>
              </div>
            </div>
            <div className="mt-4 grid gap-4">
              <Field label="Tagline" hint="One short line shown under the name. Max 160 characters."><input value={form.tagline} onChange={set('tagline')} maxLength={160} className="input" placeholder="The Lion Rock fortress rising above the jungle" /></Field>
              <Field label="Short description *" error={fields.shortDescription}><textarea value={form.shortDescription} onChange={set('shortDescription')} rows={2} maxLength={400} className="input resize-y" placeholder="A one or two sentence summary used on cards." /></Field>
              <Field label="Full description *" error={fields.description}><textarea value={form.description} onChange={set('description')} rows={5} maxLength={6000} className="input resize-y" placeholder="Tell the story of this place in a few paragraphs." /></Field>
            </div>
          </Section>

          <Section title="History & culture" hint="Optional, but rich context makes a great guide.">
            <div className="grid gap-4">
              <Field label="Historical background"><textarea value={form.history} onChange={set('history')} rows={4} className="input resize-y" /></Field>
              <Field label="Cultural significance"><textarea value={form.culture} onChange={set('culture')} rows={4} className="input resize-y" /></Field>
            </div>
          </Section>

          <Section title="Visiting details" hint="Use one item per line for lists.">
            <div className="mb-4 grid gap-4 sm:grid-cols-2">
              <Field label="Main attractions (one per line)"><textarea value={form.attractions} onChange={set('attractions')} rows={4} className="input resize-y" /></Field>
              <Field label="Things to do (one per line)"><textarea value={form.thingsToDo} onChange={set('thingsToDo')} rows={4} className="input resize-y" /></Field>
              <Field label="Travel tips (one per line)"><textarea value={form.travelTips} onChange={set('travelTips')} rows={4} className="input resize-y" /></Field>
              <Field label="Safety information"><textarea value={form.safetyInfo} onChange={set('safetyInfo')} rows={4} className="input resize-y" /></Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Best time to visit"><input value={form.bestTime} onChange={set('bestTime')} className="input" placeholder="December to April" /></Field>
              <Field label="Travel experiences" hint="Comma-separated, e.g. Nature, Adventure, Family"><input value={form.experiences} onChange={set('experiences')} className="input" /></Field>
              <Field label="Entry fee" hint="Only fill this if you can verify it. Otherwise leave blank."><input value={form.entryFee} onChange={set('entryFee')} className="input" placeholder="Leave blank if unverified" /></Field>
              <Field label="Opening hours" hint="Only fill this if you can verify it. Otherwise leave blank."><input value={form.openingHours} onChange={set('openingHours')} className="input" placeholder="Leave blank if unverified" /></Field>
            </div>
            <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl bg-emerald/[0.05] px-4 py-3 dark:bg-gold/[0.05]">
              <div><p className="text-sm font-bold">Fee and hours verified</p><p className="text-[11px] text-charcoal/50 dark:text-ivory/50">Turn on only when the fee and hours above are confirmed from an official source.</p></div>
              <Toggle checked={!!form.infoVerified} onChange={(v) => setVal('infoVerified', v)} label="Fee and hours verified" />
            </div>
          </Section>
        </div>

        <div className="space-y-5 xl:sticky xl:top-6">
          <Section title="Cover image">
            {form.imageUrl ? <img src={form.imageUrl} alt="Cover preview" className="mb-3 aspect-[4/3] w-full rounded-2xl object-cover" /> : <div className="mb-3 grid aspect-[4/3] place-items-center rounded-2xl border-2 border-dashed border-forest/12 text-charcoal/35 dark:border-white/12 dark:text-ivory/35"><ImagePlus size={26} /></div>}
            <div className="flex flex-wrap gap-2"><button type="button" onClick={() => coverRef.current?.click()} disabled={uploading === 'cover'} className="btn-ghost btn-sm">{uploading === 'cover' ? <Spinner className="h-3.5 w-3.5" /> : <Camera size={13} />} {uploading === 'cover' ? 'Uploading…' : 'Upload cover'}</button><input ref={coverRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => uploadFiles(e.target.files, 'cover')} /></div>
            <Field label="Or paste an image URL" error={fields.imageUrl} className="mt-3"><input value={form.imageUrl} onChange={set('imageUrl')} className="input text-xs" placeholder="/images/… or https://…" /></Field>
          </Section>

          <Section title="Gallery" hint="Add up to 12 photos. The cover is included automatically.">
            <div className="grid grid-cols-3 gap-2">
              {form.gallery.map((src) => <div key={src} className="relative"><img src={src} alt="" className="aspect-square w-full rounded-xl object-cover" /><button type="button" onClick={() => setVal('gallery', form.gallery.filter((x) => x !== src))} aria-label="Remove gallery image" className="absolute -top-1.5 -right-1.5 grid h-6 w-6 place-items-center rounded-full bg-charcoal text-white"><Trash2 size={11} /></button></div>)}
            </div>
            <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => galleryRef.current?.click()} disabled={uploading === 'gallery'} className="btn-ghost btn-sm">{uploading === 'gallery' ? <Spinner className="h-3.5 w-3.5" /> : <ImagePlus size={13} />} {uploading === 'gallery' ? 'Uploading…' : 'Upload photos'}</button><input ref={galleryRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => uploadFiles(e.target.files, 'gallery')} /></div>
          </Section>

          <Section title="Location & budget">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Latitude *" error={fields.latitude}><input type="number" step="0.00001" value={form.latitude} onChange={set('latitude')} className="input" /></Field>
              <Field label="Longitude *" error={fields.longitude}><input type="number" step="0.00001" value={form.longitude} onChange={set('longitude')} className="input" /></Field>
              <Field label="Budget / day (LKR)"><input type="number" min="0" value={form.budgetLow} onChange={set('budgetLow')} className="input" /></Field>
              <Field label="Comfort / day (LKR)"><input type="number" min="0" value={form.budgetMid} onChange={set('budgetMid')} className="input" /></Field>
              <Field label="Premium / day (LKR)"><input type="number" min="0" value={form.budgetHigh} onChange={set('budgetHigh')} className="input" /></Field>
              <Field label="Popularity (0–100)"><input type="number" min="0" max="100" value={form.popularity} onChange={set('popularity')} className="input" /></Field>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-charcoal/45 dark:text-ivory/45">Budgets are planning estimates per person per day, not verified prices.</p>
            <div className="mt-4 space-y-3">
              {[['isPublished', 'Published', 'Visible on the public site'], ['featured', 'Featured', 'Shown in the homepage “Explore the Extraordinary” grid'], ['hiddenGem', 'Hidden gem', 'Shown in the “Beyond the Famous Places” section']].map(([key, label, hint]) => (
                <div key={key} className="flex items-center justify-between gap-3 rounded-2xl bg-forest/[0.03] px-3.5 py-3 dark:bg-white/[0.04]"><div><p className="text-sm font-bold">{label}</p><p className="text-[11px] text-charcoal/50 dark:text-ivory/50">{hint}</p></div><Toggle checked={!!form[key]} onChange={(v) => setVal(key, v)} label={label} /></div>
              ))}
            </div>
          </Section>

          <div className="flex gap-2 xl:sticky xl:bottom-4">
            <button type="submit" disabled={saving || !!uploading} className="btn-primary flex-1 py-3.5 shadow-lg">{saving ? <Spinner className="h-4 w-4" /> : <Save size={17} />} {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create destination'}</button>
            <Link to="/admin/destinations" className="btn-ghost px-5">Cancel</Link>
          </div>
          <p className="flex items-center gap-1.5 text-[11px] text-charcoal/40 dark:text-ivory/40"><Check size={12} /> Uploads accept JPEG, PNG and WebP up to 5 MB.</p>
        </div>
      </form>
    </>
  );
}
