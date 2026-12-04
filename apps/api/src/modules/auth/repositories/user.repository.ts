import type { AuthUser } from "@toolway/shared";
import { db } from "@/db/connection";

export const countUsers = () =>
  db.query<{ total: number }, []>(`SELECT COUNT(*) AS total FROM "user"`).get()?.total ?? 0;

/** Return the better-auth user row for `id`, or `null` if not found. */
export const findUser = (id: string): AuthUser | null =>
  db.query<AuthUser, [string]>(`SELECT id, email, name, image FROM "user" WHERE id = ?`).get(id) ?? null;
