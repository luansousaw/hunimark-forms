import { z } from "zod";

export const OptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  price_cents: z.number().int().nonnegative().optional(),
  declines: z.boolean().optional(),
});

export const FieldSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9_]+$/, "id do campo: minúsculas, números e _"),
    type: z.enum(["text", "textarea", "single", "multi", "number"]),
    label: z.string().min(1),
    required: z.boolean(),
    options: z.array(OptionSchema).optional(),
  })
  .refine((f) => !["single", "multi"].includes(f.type) || (f.options?.length ?? 0) > 0, {
    message: "campos single/multi precisam de options",
    path: ["options"],
  });

export const EventSpecSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "slug: minúsculas, números e hífens"),
  title: z.string().min(1),
  subtitle: z.string().default(""),
  price_label: z.string().default(""),
  description: z.string().default(""),
  starts_at: z.string().refine((s) => !Number.isNaN(Date.parse(s)), "data inválida"),
  location: z.string().default(""),
  cover: z.string().optional(),
  status: z.enum(["draft", "open", "closed"]),
  closes_at: z
    .string()
    .refine((s) => !Number.isNaN(Date.parse(s)), "data inválida")
    .optional(),
  fields: z
    .array(FieldSchema)
    .min(1)
    .refine((fs) => new Set(fs.map((f) => f.id)).size === fs.length, "ids de campo repetidos"),
});

export type Option = z.infer<typeof OptionSchema>;
export type Field = z.infer<typeof FieldSchema>;
export type EventSpec = z.infer<typeof EventSpecSchema>;

/** Opções que existiam em `old` e sumiram em `next`, como "campo:opção". Usado para não deixar respostas órfãs. */
export function removedOptionIds(old: Field[], next: Field[]): string[] {
  const keep = new Set(next.flatMap((f) => (f.options ?? []).map((o) => `${f.id}:${o.id}`)));
  return old.flatMap((f) => (f.options ?? []).map((o) => `${f.id}:${o.id}`)).filter((k) => !keep.has(k));
}
