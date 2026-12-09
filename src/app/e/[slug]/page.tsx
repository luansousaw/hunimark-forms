import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getActiveMember, getEventBySlug, getMemberResponse } from "@/lib/stores";
import { currentMemberId } from "@/lib/member-session";
import { isAcceptingResponses } from "@/lib/respond";
import { EventForm } from "./form";
import { BrandHeader } from "@/components/brand-header";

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

  return (
    <>
      <BrandHeader />
      <main className="mx-auto w-full max-w-xl px-4 pb-16 pt-5">
        <article className="relative overflow-hidden rounded-2xl border border-hm-blue bg-hm-dark text-white shadow-hm-glow">
          {event.cover_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={event.cover_url} alt="" className="aspect-[16/7] w-full object-cover" />
          )}
          <div className="p-5">
            <h1 className="text-xl font-semibold leading-tight sm:text-2xl">{event.title}</h1>
            <dl className="mt-3 grid gap-1.5 text-sm">
              <div className="flex gap-2"><dt aria-label="Data">📅</dt><dd className="font-semibold first-letter:uppercase">{formatDate(event.starts_at)}</dd></div>
              {event.location && <div className="flex gap-2"><dt aria-label="Local">📍</dt><dd>{event.location}</dd></div>}
            </dl>
            {event.description && <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-white/70">{event.description}</p>}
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
