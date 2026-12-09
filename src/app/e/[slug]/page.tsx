import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getActiveMember, getEventBySlug, getMemberResponse } from "@/lib/stores";
import { currentMemberId } from "@/lib/member-session";
import { isAcceptingResponses } from "@/lib/respond";
import { EventForm } from "./form";
import { BrandHeader } from "@/components/brand-header";
import { eventPrice } from "@/lib/text";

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
  // Etiquetas: opções de resposta que participam (sem as de "não vou")
  const tags = event.fields.flatMap((f) => (f.options ?? []).filter((o) => !o.declines).map((o) => o.label));

  return (
    <>
      <BrandHeader />
      <main className="mx-auto w-full max-w-xl px-4 pb-16 pt-5">
        <article className="relative isolate overflow-hidden rounded-2xl border border-hm-blue bg-hm-dark text-white shadow-hm-glow">
          {event.cover_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={event.cover_url} alt="" className="absolute inset-0 -z-20 size-full object-cover" />
          )}
          <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-hm-dark via-hm-dark/80 to-hm-dark/30" />
          <div className="flex min-h-72 flex-col justify-end p-5 sm:min-h-80 sm:p-6">
            <h1 className="text-2xl font-semibold leading-tight sm:text-3xl">{event.title}</h1>
            {event.subtitle && <p className="mt-1 text-base text-white/70">{event.subtitle}</p>}
            <dl className="mt-4 grid gap-2 text-[15px]">
              <div className="flex items-center gap-2.5"><dt aria-label="Data" className="text-hm-blue">📅</dt><dd className="font-semibold first-letter:uppercase">{formatDate(event.starts_at)}</dd></div>
              {event.location && <div className="flex items-center gap-2.5"><dt aria-label="Local" className="text-hm-blue">📍</dt><dd className="font-semibold">{event.location}</dd></div>}
              {price && <div className="flex items-center gap-2.5"><dt aria-label="Valor" className="text-hm-blue">💲</dt><dd className="font-semibold">{price}</dd></div>}
            </dl>
            {event.description && <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-white/70">{event.description}</p>}
            {tags.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-2">
                {tags.map((t) => (
                  <li key={t} className="rounded-full border border-hm-blue/70 bg-hm-navy/40 px-3 py-1 text-xs font-medium backdrop-blur-sm">{t}</li>
                ))}
              </ul>
            )}
          </div>
        </article>

        <section className="mt-5">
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
