import { z } from "zod";

const actorIdSchema = z.string().uuid();

export function readOptionalActorId(headers: Headers): string | null {
  const rawActorId = headers.get("x-user-id");
  if (!rawActorId) {
    return null;
  }

  const parsedActorId = actorIdSchema.safeParse(rawActorId);
  return parsedActorId.success ? parsedActorId.data : null;
}