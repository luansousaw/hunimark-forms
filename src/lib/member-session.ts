import "server-only";
import { cookies } from "next/headers";
import { MEMBER_COOKIE, MEMBER_COOKIE_MAX_AGE, signMemberId, verifyMemberCookie } from "./member-cookie";

export async function currentMemberId(): Promise<string | null> {
  return verifyMemberCookie((await cookies()).get(MEMBER_COOKIE)?.value);
}

export async function setMemberCookie(id: string) {
  (await cookies()).set(MEMBER_COOKIE, signMemberId(id), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MEMBER_COOKIE_MAX_AGE,
  });
}

export async function clearMemberCookie() {
  (await cookies()).delete(MEMBER_COOKIE);
}
