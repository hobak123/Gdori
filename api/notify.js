// 새 주문이나 입장 요청이 실제로 저장됐는지 확인하고 호스트 기기에 알림을 보내는 버셀 함수
import { createSign } from "node:crypto";

const FRESH = 5 * 60 * 1000; // 방금 생긴 것만 알린다
const reply = (status, result) => Response.json({ result }, { status });
const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");

let pass = { token: "", until: 0 };

// 서비스 계정 열쇠로 한 시간짜리 출입증을 받는다
async function login(account) {
  const now = Math.floor(Date.now() / 1000);
  if (pass.until > now + 60) return pass.token;
  const claim = {
    iss: account.client_email,
    scope: "https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  };
  const body = `${encode({ alg: "RS256", typ: "JWT" })}.${encode(claim)}`;
  const assertion = `${body}.${createSign("RSA-SHA256").update(body).sign(account.private_key, "base64url")}`;
  const res = await fetch(claim.aud, { method: "POST", body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }) });
  if (!res.ok) throw new Error(`로그인 실패 ${res.status}`);
  pass = { token: (await res.json()).access_token, until: now + 3600 };
  return pass.token;
}

function message(kind, fields) {
  const text = (name) => fields[name]?.stringValue ?? "";
  if (kind === "guest") return { title: "입장 요청", body: `${text("name")}님이 입장하려고 해요` };
  const note = text("note") && ` “${text("note")}”`;
  return { title: "새 주문", body: `${text("nickname")} · ${text("menuName")} × ${fields.quantity?.integerValue ?? 1}${note}` };
}

export async function POST(request) {
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) return reply(503, "열쇠 없음");
  const { kind, id } = await request.json().catch(() => ({}));
  if (!["order", "guest"].includes(kind) || !/^[\w-]{1,128}$/.test(id ?? "")) return reply(400, "잘못된 요청");
  try {
    const account = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    const headers = { authorization: `Bearer ${await login(account)}`, "content-type": "application/json" };
    const docs = `https://firestore.googleapis.com/v1/projects/${account.project_id}/databases/(default)/documents`;
    const path = `${docs}/${kind === "order" ? "orders" : "guests"}/${id}`;

    const found = await fetch(path, { headers });
    if (!found.ok) return reply(404, "없음");
    const saved = await found.json();
    if (saved.fields.notified || Date.now() - Date.parse(saved.createTime) > FRESH) return reply(200, "이미 알림");
    // 표시를 남기는 데 성공한 요청 하나만 알림을 보낸다
    const mark = await fetch(`${path}?updateMask.fieldPaths=notified&currentDocument.updateTime=${encodeURIComponent(saved.updateTime)}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ fields: { notified: { booleanValue: true } } }),
    });
    if (!mark.ok) return reply(200, "이미 알림");

    const list = await fetch(`${docs}/hostDevices?pageSize=20`, { headers });
    if (!list.ok) throw new Error(`기기 목록 실패 ${list.status}`);
    const devices = (await list.json()).documents ?? [];
    const data = { ...message(kind, saved.fields), tag: id };
    const sent = await Promise.all(devices.map(async ({ name }) => {
      const token = name.slice(name.lastIndexOf("/") + 1);
      const res = await fetch(`https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`, {
        method: "POST",
        headers,
        body: JSON.stringify({ message: { token, data, webpush: { headers: { Urgency: "high", TTL: "600" } } } }),
      });
      if (res.status === 404) await fetch(`${docs}/hostDevices/${encodeURIComponent(token)}`, { method: "DELETE", headers }); // 앱을 지운 기기
      else if (!res.ok) console.error("알림 실패", res.status, await res.text());
      return res.ok;
    }));
    return reply(200, `${sent.filter(Boolean).length}대에 보냄`);
  } catch (error) {
    console.error(error);
    return reply(500, "실패");
  }
}
