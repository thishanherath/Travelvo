import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, Clock, Share2 } from 'lucide-react';
import { EmptyState, ErrorState, PageLoader } from '../components/ui';
import { api, formatDate } from '../lib/api';
import { usePageMeta } from '../lib/seo';
import { useToast } from '../context/AppProviders';

export default function Stories() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  usePageMeta('Travel Stories', 'Travel inspiration, field notes and slow itineraries from across Sri Lanka.');
  const load = () => { setLoading(true); setError(null); api('/articles').then((d) => setItems(d.items)).catch((e) => setError(e.message)).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, []);
  const [lead, ...rest] = items;
  return (
    <>
      <section className="relative overflow-hidden bg-sand/70 pt-28 pb-12 sm:pt-36 sm:pb-16 dark:bg-white/[0.025]">
        <div className="pointer-events-none absolute -top-24 right-[8%] h-80 w-80 rounded-full bg-gold/20 blur-[100px]" />
        <div className="page-x relative">
          <p className="eyebrow">Travel inspiration</p>
          <h1 className="mt-4 max-w-3xl font-display text-[clamp(2.4rem,5.4vw,4.6rem)] leading-[0.98] font-extrabold tracking-[-0.045em]">Stories from the <span className="text-emerald dark:text-gold">road.</span></h1>
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-charcoal/62 dark:text-ivory/62">Field notes, practical guides and slow journeys — written to help you see a little more of the island than you planned.</p>
        </div>
      </section>
      <section className="bg-ivory pb-20 sm:pb-28 dark:bg-night">
        <div className="page-x">
          {loading ? <PageLoader label="Opening the journal…" /> : error ? <ErrorState title="Stories could not be loaded" message={error} onRetry={load} /> : items.length === 0 ? <EmptyState title="No stories published yet" description="Our editors are writing the first field notes. Check back soon." /> : (
            <>
              {lead && (
                <Link to={`/stories/${lead.slug}`} className="group relative isolate block aspect-[16/10] overflow-hidden rounded-[2.2rem] bg-forest shadow-lift sm:aspect-[16/7]">
                  <img src={lead.imageUrl} alt={lead.title} className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.3s] group-hover:scale-105" />
                  <span className="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest-deep/35 to-transparent" />
                  <div className="absolute inset-x-6 bottom-6 sm:inset-x-10 sm:bottom-10">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-gold px-3 py-1 text-[10px] font-bold tracking-wider text-forest uppercase">{lead.category}</span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-[10px] font-bold text-white backdrop-blur-md"><Clock size={11} /> {lead.readTime} min read</span>
                      <span className="text-[11px] font-semibold text-white/65">{formatDate(lead.createdAt)}</span>
                    </div>
                    <h2 className="mt-4 max-w-3xl font-display text-[clamp(1.9rem,4vw,3.5rem)] leading-[1.03] font-extrabold tracking-[-0.035em] text-white">{lead.title}</h2>
                    <p className="mt-3 hidden max-w-2xl text-sm leading-relaxed text-white/70 sm:line-clamp-2">{lead.excerpt}</p>
                    <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-gold-light transition-all group-hover:gap-3.5">Read the story <ArrowRight size={16} /></span>
                  </div>
                </Link>
              )}
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((a) => (
                  <Link key={a.slug} to={`/stories/${a.slug}`} className="group flex flex-col overflow-hidden rounded-[1.75rem] border border-forest/7 bg-white shadow-soft transition-all duration-500 hover:-translate-y-1.5 hover:shadow-lift dark:border-white/8 dark:bg-night-soft">
                    <div className="relative aspect-[16/10] overflow-hidden">
                      <img src={a.imageUrl} alt={a.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-[1.2s] group-hover:scale-108" />
                      <span className="absolute top-4 left-4 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-bold tracking-wider text-forest uppercase backdrop-blur">{a.category}</span>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="flex items-center gap-2 text-[11px] font-semibold text-charcoal/45 dark:text-ivory/45"><Clock size={12} /> {a.readTime} min read · {formatDate(a.createdAt)}</p>
                      <h3 className="mt-2 font-display text-[22px] leading-[1.15] font-extrabold transition-colors group-hover:text-emerald dark:group-hover:text-gold">{a.title}</h3>
                      <p className="mt-2.5 line-clamp-3 flex-1 text-sm leading-relaxed text-charcoal/60 dark:text-ivory/60">{a.excerpt}</p>
                      <span className="link-underline mt-4">Read story <ArrowUpRight size={14} /></span>
                    </div>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}

export function ArticleDetail() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { toast } = useToast();
  usePageMeta(data?.article.title || 'Travel Story', data?.article.excerpt || 'A travel story from LankaExplore.', data?.article.imageUrl);

  const load = () => { setLoading(true); setError(null); api(`/articles/${encodeURIComponent(slug)}`).then(setData).catch((e) => setError(e)).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return <div className="pt-24"><PageLoader label="Opening the story…" /></div>;
  if (error || !data?.article) return <div className="page-x pt-36 pb-24"><ErrorState title="Story not found" message="This story may have been moved or unpublished." onRetry={load} /><div className="mt-6 text-center"><Link to="/stories" className="btn-primary"><ArrowLeft size={16} /> All stories</Link></div></div>;
  const { article: a, related } = data;
  const share = async () => {
    try { if (navigator.share) await navigator.share({ title: a.title, text: a.excerpt, url: window.location.href }); else { await navigator.clipboard.writeText(window.location.href); toast('Story link copied.'); } }
    catch (e) { if (e.name !== 'AbortError') toast('Could not share this story.', 'error'); }
  };

  return (
    <>
      <article className="bg-ivory pt-28 sm:pt-36 dark:bg-night">
        <div className="page-x">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-semibold text-charcoal/45 dark:text-ivory/45"><Link to="/" className="hover:text-emerald dark:hover:text-gold">Home</Link><span>/</span><Link to="/stories" className="hover:text-emerald dark:hover:text-gold">Travel Stories</Link><span>/</span><span className="truncate text-charcoal/70 dark:text-ivory/70">{a.category}</span></nav>
          <div className="mx-auto mt-8 max-w-4xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald/10 px-4 py-1.5 text-[11px] font-bold tracking-[0.16em] text-emerald uppercase dark:bg-gold/10 dark:text-gold">{a.category}</span>
            <h1 className="mt-5 font-display text-[clamp(2.3rem,5.4vw,4.6rem)] leading-[1.0] font-extrabold tracking-[-0.045em]">{a.title}</h1>
            <p className="mx-auto mt-5 max-w-2xl text-[16px] leading-relaxed text-charcoal/62 dark:text-ivory/62">{a.excerpt}</p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-semibold text-charcoal/50 dark:text-ivory/50">
              <span>By {a.authorName}</span><span className="opacity-35">·</span><span>{formatDate(a.createdAt)}</span><span className="opacity-35">·</span><span className="inline-flex items-center gap-1"><Clock size={12} /> {a.readTime} min read</span>
            </div>
          </div>
          <div className="relative mx-auto mt-9 aspect-[16/9] max-w-5xl overflow-hidden rounded-[2rem] bg-forest shadow-lift sm:aspect-[16/8]">
            <img src={a.imageUrl} alt={a.title} fetchPriority="high" className="h-full w-full object-cover" />
          </div>
        </div>
        <div className="page-x mt-10 pb-16 sm:mt-12 sm:pb-20">
          <div className="mx-auto max-w-2xl">
            <div className="prose-editorial">
              {a.content.split(/\n\s*\n/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
            </div>
            <div className="mt-9 flex flex-wrap items-center justify-between gap-4 border-t border-forest/10 pt-6 dark:border-white/10">
              <Link to="/stories" className="link-underline"><ArrowLeft size={15} /> Back to all stories</Link>
              <button onClick={share} className="btn-ghost btn-sm"><Share2 size={14} /> Share this story</button>
            </div>
          </div>
        </div>
      </article>
      {related.length > 0 && (
        <section className="bg-sand/60 py-16 sm:py-20 dark:bg-white/[0.025]">
          <div className="page-x">
            <p className="eyebrow">Keep reading</p>
            <h2 className="mt-3 font-display text-[clamp(1.8rem,3.4vw,2.8rem)] font-extrabold tracking-[-0.035em]">More stories from the island</h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-3">
              {related.map((r) => (
                <Link key={r.slug} to={`/stories/${r.slug}`} className="group overflow-hidden rounded-[1.6rem] border border-forest/7 bg-white shadow-soft transition hover:-translate-y-1 dark:border-white/8 dark:bg-night-soft">
                  <div className="aspect-[16/10] overflow-hidden"><img src={r.imageUrl} alt={r.title} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" /></div>
                  <div className="p-5"><p className="text-[10px] font-bold tracking-wider text-emerald uppercase dark:text-gold-light">{r.category} · {r.readTime} min</p><h3 className="mt-1.5 font-display text-lg leading-snug font-extrabold group-hover:text-emerald dark:group-hover:text-gold">{r.title}</h3></div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
