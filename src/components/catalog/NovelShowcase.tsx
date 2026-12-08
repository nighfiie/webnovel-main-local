import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Link } from '@tanstack/react-router';
import { BookOpen, Pause, Play, Sparkles } from 'lucide-react';
import { useShowcaseAutoplay } from '@/hooks/use-showcase-autoplay';
import { Button } from '@/components/ui/button';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, type CarouselApi } from '@/components/ui/carousel';
import { NovelRating } from '@/components/NovelRating';
import { NovelCover } from './NovelCard';
import type { NovelRecord, ChapterRecord } from '@/lib/novels';

type ShowcaseChapter = Pick<ChapterRecord, 'novel_id' | 'number'>;

export function NovelShowcase({ novels, chapters }: { novels: NovelRecord[]; chapters: ShowcaseChapter[] }) {
  const [api, setApi] = useState<CarouselApi>();
  const [selected, setSelected] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [paused, setPaused] = useState(false);
  const ids = novels.filter(n => n.total_chapters > 0).map(n => n.id);
  const { data: firstNumbers } = useQuery({
    queryKey: ['showcase-first-chapters', ids],
    enabled: ids.length > 0,
    queryFn: async () => {
      const entries = await Promise.all(ids.map(async id => {
        const { data } = await supabase.from('chapters').select('number').eq('novel_id', id).order('number').limit(1).maybeSingle();
        return [id, data?.number] as const;
      }));
      return Object.fromEntries(entries.filter(([, n]) => n != null)) as Record<string, number>;
    },
  });
  useShowcaseAutoplay(api, novels.length > 1, paused || hovered || focused);
  useEffect(() => {
    if (!api) return;
    const update = () => setSelected(api.selectedScrollSnap());
    update();
    api.on('select', update);
    api.on('reInit', update);
    return () => { api.off('select', update); api.off('reInit', update); };
  }, [api]);

  return <section className="mt-7 border-b border-catalog-border pb-6" aria-label="Recently added novel showcase">
    <Carousel opts={{ loop: novels.length > 1 }} setApi={setApi} aria-label="Recently added novels"
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm text-catalog-gold"><Sparkles className="size-4" />Recently Added</h2>
        <div className="flex shrink-0 items-center gap-2">
          <span className="mr-2 text-xs tabular-nums text-catalog-muted" aria-live={paused || hovered || focused ? 'polite' : 'off'} aria-atomic="true">{selected + 1} / {novels.length}</span>
          {novels.length > 1 && <Button variant="outline" size="icon" className="size-8 rounded-md" aria-label={paused ? 'Resume automatic slides' : 'Pause automatic slides'} title={paused ? 'Resume automatic slides' : 'Pause automatic slides'} onClick={() => setPaused(value => !value)}>{paused ? <Play className="size-4" /> : <Pause className="size-4" />}</Button>}
          <CarouselPrevious className="static translate-y-0 rounded-md" title="Previous novel" />
          <CarouselNext className="static translate-y-0 rounded-md" title="Next novel" />
        </div>
      </div>
      <CarouselContent>
        {novels.map((novel, index) => {
          const feedFirst = chapters.filter(c => c.novel_id === novel.id).reduce<ShowcaseChapter | undefined>((first, chapter) => !first || chapter.number < first.number ? chapter : first, undefined);
          const firstNumber = firstNumbers?.[novel.id] ?? feedFirst?.number;
          return <CarouselItem key={novel.id} aria-label={`${index + 1} of ${novels.length}: ${novel.title}`} inert={index !== selected}>
            <div className="grid min-h-96 grid-cols-[6rem_minmax(0,1fr)] content-start gap-x-5 gap-y-4 sm:min-h-80 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-x-8">
              <Link to="/novel/$slug" params={{ slug: novel.slug }} className="sm:row-span-4"><NovelCover novel={novel} className="w-full" /></Link>
              <div className="min-w-0">
                <h3 className="line-clamp-3 font-display-font text-2xl sm:line-clamp-2 sm:text-3xl"><Link to="/novel/$slug" params={{ slug: novel.slug }} className="hover:text-catalog-primary">{novel.title}</Link></h3>
                <p className="mt-2 line-clamp-1 text-xs text-catalog-muted">{novel.original_author || novel.category}</p>
                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-catalog-muted"><span className="capitalize">{novel.status}</span>{novel.genres.slice(0, 3).map(genre => <Link key={genre} to="/browse" search={{ genre }} className="hover:text-catalog-primary">{genre}</Link>)}</div>
              </div>
              <p className="col-span-2 line-clamp-4 font-body-font text-sm leading-7 text-catalog-muted sm:col-span-1">{novel.synopsis}</p>
              <div className="col-span-2 flex flex-wrap gap-4 text-xs text-catalog-muted sm:col-span-1"><NovelRating novel={novel} showCount /><span className="flex items-center gap-1"><BookOpen className="size-3" />{novel.total_chapters} chapters</span></div>
              <div className="col-span-2 flex flex-wrap gap-2 sm:col-span-1">{firstNumber != null && <Button asChild><Link to="/novel/$slug/chapter/$number" params={{ slug: novel.slug, number: String(firstNumber) }}>Start reading</Link></Button>}<Button asChild variant="outline"><Link to="/novel/$slug" params={{ slug: novel.slug }}>Details</Link></Button></div>
            </div>
          </CarouselItem>;
        })}
      </CarouselContent>
      {novels.length > 1 && <div className="mt-3 flex justify-center gap-1" aria-label="Choose a showcase novel">
        {novels.map((novel, index) => <Button key={novel.id} variant="ghost" size="icon" className="size-8" aria-label={`Show novel ${index + 1}: ${novel.title}`} aria-pressed={selected === index} title={novel.title} onClick={() => api?.scrollTo(index)}><span className={`size-2 rounded-full ${selected === index ? 'bg-catalog-primary' : 'bg-catalog-muted'}`} /></Button>)}
      </div>}
    </Carousel>
  </section>;
}