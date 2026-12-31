// 알림 보내기 함수 테스트. 구글 서버는 흉내만 낸다
import { createVerify, generateKeyPairSync } from "node:crypto";
import { beforeEach, expect, test, vi } from "vitest";
import { POST } from "../../api/notify.js";

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const account = { project_id: "p", client_email: "bot@p", private_key: privateKey.export({ type: "pkcs8", format: "pem" }) };
let saved, devices, calls;

beforeEach(() => {
  process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify(account);
  saved = { createTime: new Date().toISOString(), updateTime: "2027-01-01T00:00:00Z", fields: { nickname: { stringValue: "민수" }, menuName: { stringValue: "모히토" }, quantity: { integerValue: "2" }, note: { stringValue: "덜 달게" } } };
  devices = { "phone:1": 200, "old:2": 404 };
  calls = [];
  vi.stubGlobal("fetch", async (url, options = {}) => {
    const method = options.method ?? "GET";
    calls.push({ method, url: String(url), body: options.body });
    if (url.includes("oauth2")) return Response.json({ access_token: "출입증" });
    if (url.includes("messages:send")) return Response.json({}, { status: devices[JSON.parse(options.body).message.token] });
    if (method === "DELETE") return Response.json({});
    if (method === "PATCH") {
      if (saved.fields.notified) return Response.json({}, { status: 400 });
      saved.fields.notified = { booleanValue: true };
      return Response.json({});
    }
    if (url.includes("hostDevices")) return Response.json({ documents: Object.keys(devices).map((d) => ({ name: `projects/p/databases/(default)/documents/hostDevices/${d}` })) });
    return saved ? Response.json(structuredClone(saved)) : Response.json({}, { status: 404 });
  });
});

const ask = async (body) => {
  const res = await POST(new Request("https://x/api/notify", { method: "POST", body: JSON.stringify(body) }));
  return [res.status, (await res.json()).result];
};
const sends = () => calls.filter((c) => c.url.includes("messages:send")).map((c) => JSON.parse(c.body).message);

test("주문 내용을 모든 호스트 기기에 보내고, 사라진 기기는 지운다", async () => {
  expect(await ask({ kind: "order", id: "abc" })).toEqual([200, "1대에 보냄"]);
  expect(sends()[0].data).toEqual({ title: "새 주문", body: "민수 · 모히토 × 2 “덜 달게”", tag: "abc" });
  expect(calls.filter((c) => c.method === "DELETE").map((c) => c.url)).toEqual([expect.stringContaining("old%3A2")]);
  const login = calls.find((c) => c.url.includes("oauth2"));
  const [head, claim, sign] = login.body.get("assertion").split(".");
  expect(createVerify("RSA-SHA256").update(`${head}.${claim}`).verify(publicKey, sign, "base64url")).toBe(true);
});

test("같은 주문을 여러 번 부탁해도 한 번만 보낸다", async () => {
  await Promise.all([1, 2, 3].map(() => ask({ kind: "order", id: "abc" })));
  expect(sends()).toHaveLength(2); // 기기 두 대에 한 번씩
});

test("없는 주문, 오래된 주문, 이상한 요청은 보내지 않는다", async () => {
  expect((await ask({ kind: "order", id: "../host/bar" }))[0]).toBe(400);
  expect((await ask({ kind: "host", id: "bar" }))[0]).toBe(400);
  saved.createTime = "2026-12-31T00:00:00Z";
  await ask({ kind: "order", id: "abc" });
  saved = null;
  expect((await ask({ kind: "order", id: "abc" }))[0]).toBe(404);
  expect(sends()).toEqual([]);
});

test("열쇠를 넣지 않았으면 조용히 거절한다", async () => {
  delete process.env.FIREBASE_SERVICE_ACCOUNT;
  expect((await ask({ kind: "order", id: "abc" }))[0]).toBe(503);
});
