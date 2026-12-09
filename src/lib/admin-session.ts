import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isDemo } from "./demo";
import { ADMIN_COOKIE, ADMIN_SESSION_DAYS, signAdminSession, verifyAdminSession } from "./admin-auth";

export async function isAdmin(): Promise<boolean> {
  if (isDemo()) return true; // demonstração: sem senha, dados de exemplo
  return verifyAdminSession((await cookies()).get(ADMIN_COOKIE)?.value);
}

/** Use no topo de toda página, action e rota do painel. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function startAdminSession() {
  (await cookies()).set(ADMIN_COOKIE, signAdminSession(Date.now()), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ADMIN_SESSION_DAYS * 86400,
  });
}

export async function endAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}
