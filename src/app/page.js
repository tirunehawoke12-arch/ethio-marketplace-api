import Link from 'next/link';
import { sget } from '@/lib/server';
import { ProductCard, ShopCard, JobCard, WorkerCard } from '@/components/Cards';
import PagesStrip from '@/components/PagesStrip';
import { ExpandGroup } from '@/components/Expand';
import { Section, Empty } from '@/components/ui';
import { T } from '@/lib/i18n';
import HeroSearch from '@/components/HeroSearch';
export const dynamic = 'force-dynamic';

const TRUST = [['🔐', 'tr1', 'tr1d'], ['🏬', 'tr2', 'tr2d'], ['📲', 'tr3', 'tr3d'], ['🇪🇹', 'tr4', 'tr4d']];
const ICON = { 'ሆቴል እና ማረፊያ': '🏨', 'ሱቅ': '🏪' };
const BROWSE = [
  ['/market', '🛍️', 'ዕቃዎች', 'የተለያዩ ምርቶችን ይፈልጉ'],
  ['/shops', '🏪', 'ሱቆች', 'ከአገር ውስጥ ሻጮች ጋር ይገናኙ'],
  ['/shops?kind=' + encodeURIComponent('ሆቴል እና ማረፊያ'), '🏨', 'ሆቴሎች', 'ማረፊያ እና የቆይታ አማራጮች'],
  ['/jobs?t=workers', '🧑‍🔧', 'ሙያተኞች', 'የሚያስፈልግዎትን አገልግሎት ያግኙ'],
  ['/jobs', '💼', 'ሥራዎች', 'የሥራ እድሎችን ይመልከቱ'],
  ['/employers', '🏢', 'አሰሪዎች', 'አሰሪዎችን እና ድርጅቶችን ያግኙ'],
  ['/sites', '🌐', 'የግል ገጾች', 'የንግድ እና የግል ገጾችን ያስሱ'],
  ['/study', '🎓', 'መማሪያ', 'የትምህርት መሳሪያዎችን ይጠቀሙ'],
];

export default async function Home() {
  const [h, cfg, jobs, workers] = await Promise.all([
    sget('/api/market/home'), sget('/api/market/config'), sget('/api/people/jobs'), sget('/api/people/workers')
  ]);
  return (
    <div className="space-y-5">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-brand p-5 text-white shadow-lift sm:p-9 lg:p-11">
        <div aria-hidden="true" className="absolute -right-16 -top-16 h-72 w-72 rounded-full border-[36px] border-white/10" />
        <div aria-hidden="true" className="absolute -bottom-20 right-24 h-56 w-56 rounded-full bg-gold/15 blur-2xl" />
        <div className="relative grid items-center gap-8 lg:grid-cols-[1.25fr_.75fr]">
          <div>
            <p className="inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-extrabold tracking-wide"><T k="hero_badge" /></p>
            <h1 className="mt-4 max-w-2xl text-3xl font-black leading-[1.2] sm:text-5xl"><T k="hero_title" /></h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-white/85 sm:text-base"><T k="hero_sub" /></p>
            <HeroSearch />
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/market" className="btn bg-gold text-ink shadow-soft hover:brightness-95">🛍️ ገበያውን ያስሱ</Link>
              <Link href="/me/shop" className="btn border border-white/30 bg-white/10 text-white hover:bg-white/20">🏪 ሱቅ ይክፈቱ</Link>
              <Link href="/me/sites/new" className="btn border border-white/30 bg-white/10 text-white hover:bg-white/20">🌐 ገጽ ይፍጠሩ</Link>
            </div>
          </div>
          <div className="hidden lg:grid grid-cols-2 gap-3" aria-label="የገበያ ምድቦች">
            <Link href="/market" className="rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur transition hover:-translate-y-1 hover:bg-white/15"><span className="text-5xl">🛍️</span><b className="mt-3 block text-lg">ዕቃዎች</b><span className="text-sm text-white/75">ገዛ · ሽያጭ</span></Link>
            <Link href="/shops" className="rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur transition hover:-translate-y-1 hover:bg-white/15"><span className="text-5xl">🏪</span><b className="mt-3 block text-lg">ሱቆች</b><span className="text-sm text-white/75">የአካባቢ ንግዶች</span></Link>
            <Link href="/jobs" className="rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur transition hover:-translate-y-1 hover:bg-white/15"><span className="text-5xl">💼</span><b className="mt-3 block text-lg">ሥራ</b><span className="text-sm text-white/75">ሥራ ፈልግ · አስታውቅ</span></Link>
            <Link href="/jobs?t=workers" className="rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur transition hover:-translate-y-1 hover:bg-white/15"><span className="text-5xl">🧰</span><b className="mt-3 block text-lg">አገልግሎት</b><span className="text-sm text-white/75">ሙያተኞችን ያግኙ</span></Link>
          </div>
        </div>
      </section>
      <section aria-label="የመድረኩ ጥቅሞች" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {TRUST.map(([i, t, d]) => <div key={t} className="card !rounded-2xl !p-3 sm:!p-4"><span className="text-2xl sm:text-3xl">{i}</span><p className="mt-2 text-sm font-extrabold"><T k={t} /></p><p className="muted !text-xs leading-5"><T k={d} /></p></div>)}
      </section>
      <section className="grid gap-3 sm:grid-cols-2">
        <Link href="/ai" className="card flex items-center gap-3 !bg-brand-light transition hover:-translate-y-0.5 hover:shadow-lift dark:!bg-brand/15"><span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-brand/10 text-3xl">🤖</span><span className="min-w-0 flex-1"><b className="block">AI ረዳት</b><span className="muted">ጥያቄ ይጠይቁ፣ ሰነድ ያብራሩ ወይም ይተርጉሙ</span></span><span className="text-xl font-black text-brand">›</span></Link>
        <Link href="/study" className="card flex items-center gap-3 transition hover:-translate-y-0.5 hover:shadow-lift"><span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gold/15 text-3xl">🎓</span><span className="min-w-0 flex-1"><b className="block">የተማሪዎች መማሪያ</b><span className="muted">PDF፣ PPT፣ ማስታወሻ እና የመማር መሳሪያዎች</span></span><span className="text-xl font-black text-brand">›</span></Link>
      </section>
      <section>
        <div className="mb-3 flex items-end justify-between gap-2"><div><p className="muted">በአንድ ቦታ</p><h2 className="text-xl font-black sm:text-2xl">ምን ይፈልጋሉ?</h2></div><Link href="/search" className="text-sm font-bold text-brand">ሁሉንም ፈልግ ›</Link></div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{BROWSE.map(([href, icon, title, desc]) => <Link key={href} href={href} className="card group !rounded-2xl !p-3 transition hover:-translate-y-1 hover:border-brand/40 hover:shadow-lift sm:!p-4"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-light text-2xl dark:bg-brand/20">{icon}</span><b className="mt-3 block">{title}</b><span className="muted mt-1 block text-xs leading-5">{desc}</span><span className="mt-2 block text-sm font-black text-brand">ይመልከቱ ›</span></Link>)}</div>
      </section>
      {h.cats?.length > 0 && <section><div className="mb-2 flex items-center justify-between"><h2 className="font-extrabold">የዕቃ ምድቦች</h2><Link href="/market" className="text-sm font-bold text-brand">ሁሉም ›</Link></div><div className="flex gap-2 overflow-x-auto pb-1">{h.cats.map(c => <Link key={c.c} href={`/market?cat=${encodeURIComponent(c.c)}`} className="chip">{c.c} <span className="text-mute">({c.n})</span></Link>)}</div></section>}
      {(cfg.kinds || []).length > 0 && <div className="flex gap-2 overflow-x-auto pb-1">{cfg.kinds.map(k => <Link key={k} href={`/shops?kind=${encodeURIComponent(k)}`} className="chip !bg-brand-light !text-brand dark:!bg-brand/20">{ICON[k] || '🏷️'} {k}</Link>)}</div>}
      <Section title={<T k="sec_new_products" />} right={<Link href="/market" className="text-sm font-bold text-brand"><T k="see_all" /></Link>}>
        {h.latest?.length ? <ExpandGroup className="grid grid-cols-2 items-start gap-3 md:grid-cols-4">{h.latest.map(p => <ProductCard key={p.id} p={p} />)}</ExpandGroup> : <Empty><p className="text-3xl">🌱</p><p className="mt-1 font-bold">ገበያው አዲስ ነው</p><p className="muted">የመጀመሪያው ሻጭ ይሁኑ — ሱቅ ይክፈቱ እና ዕቃዎችዎን ይዘርዝሩ።</p><Link href="/me/shop" className="btn-primary mt-3">🏪 ሱቅ ክፈት</Link></Empty>}
      </Section>
      <PagesStrip title="🌐 አዳዲስ የተመዘገቡ ገጾች" hideEmpty={false} />
      {h.shops?.length > 0 && <Section title={<T k="sec_shops" />} right={<Link href="/shops" className="text-sm font-bold text-brand"><T k="all_more" /></Link>}><ExpandGroup className="grid items-start gap-3 md:grid-cols-2">{h.shops.map(s => <ShopCard key={s.id} s={s} />)}</ExpandGroup></Section>}
      {workers.items?.length > 0 && <Section title={<T k="sec_workers" />} right={<Link href="/jobs?t=workers" className="text-sm font-bold text-brand"><T k="all_more" /></Link>}><ExpandGroup className="grid items-start gap-3 md:grid-cols-2">{workers.items.slice(0, 4).map(w => <WorkerCard key={w.id} w={w} />)}</ExpandGroup></Section>}
      <Section title={<T k="sec_jobs" />} right={<Link href="/jobs" className="text-sm font-bold text-brand"><T k="all_more" /></Link>}>
        {jobs.items?.length ? <ExpandGroup className="grid items-start gap-3 md:grid-cols-2">{jobs.items.slice(0, 4).map(j => <JobCard key={j.id} j={j} />)}</ExpandGroup> : <Empty>ክፍት ሥራ እስካሁን የለም — <Link className="font-bold text-brand" href="/me/employer">አሰሪ ገጽ ይክፈቱ</Link></Empty>}
      </Section>
      <section className="rounded-3xl border border-brand/15 bg-gradient-to-br from-brand-light to-white p-5 dark:from-brand/15 dark:to-[#111b16] sm:p-7"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-xl font-black">የራስዎን ንግድ በዲጂታል ያስጀምሩ</h2><p className="muted mt-1 max-w-xl">ሱቅ፣ አገልግሎት፣ ሥራ ወይም የግል ገጽ ይፍጠሩ፤ በመላው ኢትዮጵያ ሰዎች እንዲያገኙዎ ያድርጉ።</p></div><div className="flex flex-wrap gap-2"><Link href="/register" className="btn-primary">መጀመሪያ ይመዝገቡ</Link><Link href="/about" className="btn-ghost">ስለ መድረኩ</Link></div></div></section>
    </div>
  );
}