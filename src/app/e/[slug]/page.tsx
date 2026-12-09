import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getActiveMember, getEventBySlug, getMemberResponse } from "@/lib/stores";
import { currentMemberId } from "@/lib/member-session";
import { isAcceptingResponses } from "@/lib/respond";
import { EventForm } from "./form";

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
    <main className="mx-auto min-h-dvh w-full max-w-xl pb-16">
      {event.cover_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={event.cover_url} alt="" className="aspect-[16/7] w-full object-cover sm:mt-4 sm:rounded-2xl" />
      )}
      <header className="px-5 pt-6">
        <p className="text-xs font-semibold tracking-[0.2em] text-hm-blue-soft uppercase">Hunimark</p>
        <h1 className="mt-1 text-2xl font-bold leading-tight sm:text-3xl">{event.title}</h1>
        <dl className="mt-4 grid gap-1 text-sm text-slate-300">
          <div className="flex gap-2"><dt aria-label="Data">📅</dt><dd>{formatDate(event.starts_at)}</dd></div>
          {event.location && <div className="flex gap-2"><dt aria-label="Local">📍</dt><dd>{event.location}</dd></div>}
        </dl>
        {event.description && <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-300">{event.description}</p>}
      </header>

      <section className="mt-6 px-5">
        {isAcceptingResponses(event) ? (
          <EventForm
            slug={event.slug}
            fields={event.fields}
            member={member ? { name: member.name } : null}
            existing={existing}
          />
        ) : (
          <div className="rounded-2xl border border-hm-line bg-hm-card p-5 text-center text-slate-300">
            As confirmações para este evento foram encerradas.
          </div>
        )}
      </section>
    </main>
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
