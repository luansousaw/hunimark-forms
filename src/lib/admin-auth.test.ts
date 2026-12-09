import { beforeAll, describe, expect, it } from "vitest";
import { checkAdminPassword, signAdminSession, verifyAdminSession } from "./admin-auth";

beforeAll(() => {
  process.env.MEMBER_COOKIE_SECRET = "test-secret-0123456789abcdef";
  process.env.ADMIN_PASSWORD = "senha-forte-123";
});

describe("admin auth", () => {
  it("senha certa e errada", () => {
    expect(checkAdminPassword("senha-forte-123")).toBe(true);
    expect(checkAdminPassword("senha")).toBe(false);
    expect(checkAdminPassword("")).toBe(false);
  });
  it("sessão válida", () => expect(verifyAdminSession(signAdminSession(Date.now()))).toBe(true));
  it("sessão expirada (31 dias)", () => expect(verifyAdminSession(signAdminSession(Date.now() - 31 * 86400e3))).toBe(false));
  it("sessão adulterada", () => expect(verifyAdminSession(signAdminSession(Date.now()).replace(/.$/, "x"))).toBe(false));
  it("cookie de membro não vale como admin", () => expect(verifyAdminSession(undefined)).toBe(false));
  it("sem ADMIN_PASSWORD configurada ninguém entra", () => {
    const prev = process.env.ADMIN_PASSWORD;
    delete process.env.ADMIN_PASSWORD;
    expect(checkAdminPassword("")).toBe(false);
    process.env.ADMIN_PASSWORD = prev;
  });
});
