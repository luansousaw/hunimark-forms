import { beforeAll, describe, expect, it } from "vitest";
import { signMemberId, verifyMemberCookie } from "./member-cookie";

beforeAll(() => {
  process.env.MEMBER_COOKIE_SECRET = "test-secret-0123456789abcdef";
});

describe("member cookie", () => {
  it("ida e volta", () => expect(verifyMemberCookie(signMemberId("abc"))).toBe("abc"));
  it("assinatura alterada", () => expect(verifyMemberCookie(signMemberId("abc").replace(/.$/, "x"))).toBeNull());
  it("id trocado", () => expect(verifyMemberCookie("zzz." + signMemberId("abc").split(".")[1])).toBeNull());
  it("vazio", () => expect(verifyMemberCookie(undefined)).toBeNull());
  it("lixo", () => expect(verifyMemberCookie("semponto")).toBeNull());
});
