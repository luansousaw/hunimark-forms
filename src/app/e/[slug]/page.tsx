import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getActiveMember, getEventBySlug, getMemberResponse } from "@/lib/stores";
import { currentMemberId } from "@/lib/member-session";
import { isAcceptingResponses } from "@/lib/respond";
import { EventForm } from "./form";
import { BrandHeader } from "@/components/brand-header";
import { eventPrice } from "@/lib/text";
import { CalendarIcon, DollarIcon, PinIcon } from "@/components/icons";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ t?: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getEventBySlug((await params).slug);
  if (!event || event.status === "draft") return { title: "Hunimark" };
  const description = `${formatDate(event.starts_at)} · ${event.location}`;
  return {
    title: `${event.title} · Hunimark`,
    description,
    openGraph: { title: event.title, description, images: event.cover_url ? [event.cover_url] : [] },
  };
}

export default async function EventPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { t } = await searchParams;
  if (t) redirect(`/api/token?slug=${encodeURIComponent(slug)}&t=${encodeURIComponent(t)}`);

  const event = await getEventBySlug(slug);
  if (!event || event.status === "draft") notFound();

  const cookieId = await currentMemberId();
  const member = cookieId ? await getActiveMember(cookieId) : null;
  const existing = member ? await getMemberResponse(event.id, member.id) : null;

  const price = eventPrice(event.price_label, event.fields);

  return (
    <>
      <BrandHeader />
      <main className="mx-auto w-full max-w-xl px-4 pb-16 pt-5 md:max-w-3xl">
        <article className="relative isolate overflow-hidden rounded-2xl border border-hm-blue bg-hm-dark text-white shadow-hm-glow">
          {event.cover_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={event.cover_url} alt="" className="absolute inset-0 -z-20 size-full object-cover md:object-right" />
          )}
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-transparent from-40% via-hm-dark/90 via-58% to-hm-dark to-68% md:bg-gradient-to-r md:from-hm-dark md:from-30% md:via-hm-dark/85 md:via-50% md:to-transparent md:to-80%" />
          <div className="flex aspect-square flex-col justify-end p-5 sm:p-6 md:aspect-[16/6] md:max-w-[62%] md:justify-center md:p-8">
            <h1 className="text-xl font-semibold leading-tight sm:text-2xl md:text-3xl">{event.title}</h1>
            <span aria-hidden className="mt-2 block h-0.5 w-10 rounded-full bg-hm-blue" />
            {event.subtitle && <p className="mt-1 text-base text-white/70">{event.subtitle}</p>}
            <dl className="mt-3 grid gap-1.5 text-[15px]">
              <div className="flex items-center gap-2.5"><dt aria-label="Data" className="text-hm-blue"><CalendarIcon /></dt><dd className="font-semibold first-letter:uppercase">{formatDate(event.starts_at)}</dd></div>
              {event.location && <div className="flex items-center gap-2.5"><dt aria-label="Local" className="text-hm-blue"><PinIcon /></dt><dd className="font-semibold">{event.location}</dd></div>}
              {price && <div className="flex items-center gap-2.5"><dt aria-label="Valor" className="text-hm-blue"><DollarIcon /></dt><dd className="font-semibold">{price}</dd></div>}
            </dl>
          </div>
        </article>
        {event.description && <p className="mt-4 whitespace-pre-line px-1 text-sm leading-relaxed text-hm-muted md:mx-auto md:max-w-xl">{event.description}</p>}

        <section className="mt-5 md:mx-auto md:max-w-xl">
          {isAcceptingResponses(event) ? (
            <EventForm
              slug={event.slug}
              fields={event.fields}
              member={member ? { name: member.name } : null}
              existing={existing}
            />
          ) : (
            <div className="rounded-2xl border border-hm-line bg-hm-card p-5 text-center text-hm-muted">
              As confirmações para este evento foram encerradas.
            </div>
          )}
        </section>
      </main>
    </>
  );
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(iso));
}
