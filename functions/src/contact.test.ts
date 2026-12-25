import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createContactHandler, ContactRequest, extractClientIp } from "./contactHandler.js";
import { countUrls } from "./validation.js";

const TEST_SECRETS = {
  turnstileSecret: "1x0000000000000000000000000000000AA",
  resendApiKey: "re_test_mock_key",
  contactTo: "private-inbox@example.com",
  contactFrom: "Contact <noreply@example.com>",
};

function makeRequest(overrides: Partial<ContactRequest> = {}, bodyOverrides: Record<string, unknown> = {}): ContactRequest {
  const now = 1_700_000_000_000;
  return {
    method: "POST",
    headers: { "x-forwarded-for": "203.0.113.10" },
    body: {
      name: "Ada Lovelace",
      email: "ada@example.org",
      message: "Hello! I would love to collaborate on a robotics prototype.",
      turnstileToken: "XXXX.DUMMY.TOKEN.XXXX",
      company_website: "",
      started_at: now - 10_000,
      ...bodyOverrides,
    },
    ...overrides,
  };
}

function makeAllowAllRateLimiter() {
  const counts = new Map<string, number>();
  return async (ip: string) => {
    const next = (counts.get(ip) ?? 0) + 1;
    counts.set(ip, next);
    if (next > 5) {
      return { allowed: false, retryAfterSeconds: 600 };
    }
    return { allowed: true, retryAfterSeconds: 0 };
  };
}

describe("extractClientIp", () => {
  it("prefers fastly-client-ip, then rightmost x-forwarded-for, then req.ip", () => {
    assert.equal(
      extractClientIp(
        makeRequest({
          headers: {
            "fastly-client-ip": "198.51.100.7",
            "x-forwarded-for": "1.2.3.4, 203.0.113.10",
          },
          ip: "10.0.0.1",
        })
      ),
      "198.51.100.7"
    );

    assert.equal(
      extractClientIp(
        makeRequest({
          headers: { "x-forwarded-for": "1.2.3.4, 203.0.113.10" },
          ip: "10.0.0.1",
        })
      ),
      "203.0.113.10"
    );

    assert.equal(
      extractClientIp(makeRequest({ headers: {}, ip: "10.0.0.1" })),
      "10.0.0.1"
    );

    assert.equal(
      extractClientIp(makeRequest({ headers: {}, ip: undefined })),
      "unknown"
    );
  });
});

describe("countUrls", () => {
  it("counts explicit and bare domain URLs without flagging tech names", () => {
    assert.equal(countUrls("Built with Node.js v22.2 and React 19, e.g. hooks."), 0);
    assert.equal(countUrls("See https://example.com and www.github.com/aamir"), 2);
    assert.equal(countUrls("Visit https://a.com, http://b.org, and spam.xyz/deal"), 3);
  });
});

describe("createContactHandler", () => {
  const fixedNow = 1_700_000_000_000;

  it("rejects non-POST methods with 405 and Allow: POST", async () => {
    const handler = createContactHandler({
      getSecrets: () => TEST_SECRETS,
      checkRateLimit: makeAllowAllRateLimiter(),
      nowFn: () => fixedNow,
    });

    for (const method of ["GET", "PUT", "DELETE", "PATCH", "OPTIONS"]) {
      const res = await handler(makeRequest({ method }));
      assert.equal(res.status, 405);
      assert.equal(res.headers?.Allow, "POST");
    }
  });

  it("returns fake 200 and sends nothing when honeypot is populated", async () => {
    let fetchCalls = 0;
    const handler = createContactHandler({
      getSecrets: () => TEST_SECRETS,
      checkRateLimit: makeAllowAllRateLimiter(),
      nowFn: () => fixedNow,
      fetchFn: async () => {
        fetchCalls++;
        return new Response("{}", { status: 200 });
      },
    });

    const res = await handler(makeRequest({}, { company_website: "https://bot.example" }));
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { ok: true });
    assert.equal(fetchCalls, 0);
  });

  it("returns fake 200 and sends nothing when submitted in under 3 seconds", async () => {
    let fetchCalls = 0;
    const handler = createContactHandler({
      getSecrets: () => TEST_SECRETS,
      checkRateLimit: makeAllowAllRateLimiter(),
      nowFn: () => fixedNow,
      fetchFn: async () => {
        fetchCalls++;
        return new Response("{}", { status: 200 });
      },
    });

    const tooFast = await handler(makeRequest({}, { started_at: fixedNow - 1500 }));
    assert.equal(tooFast.status, 200);
    assert.deepEqual(tooFast.body, { ok: true });

    const missingStart = await handler(makeRequest({}, { started_at: undefined }));
    assert.equal(missingStart.status, 200);
    assert.deepEqual(missingStart.body, { ok: true });

    const futureStart = await handler(makeRequest({}, { started_at: fixedNow + 120_000 }));
    assert.equal(futureStart.status, 200);
    assert.deepEqual(futureStart.body, { ok: true });

    assert.equal(fetchCalls, 0);
  });

  it("returns clear 400 validation errors for invalid inputs and >2 URLs", async () => {
    const handler = createContactHandler({
      getSecrets: () => TEST_SECRETS,
      checkRateLimit: makeAllowAllRateLimiter(),
      nowFn: () => fixedNow,
    });

    const res = await handler(
      makeRequest({}, {
        name: "",
        email: "not-an-email",
        message: "Too short",
      })
    );
    assert.equal(res.status, 400);
    const fieldErrors = res.body.fieldErrors as Record<string, string>;
    assert.ok(fieldErrors.name);
    assert.ok(fieldErrors.email);
    assert.ok(fieldErrors.message);

    const longName = await handler(makeRequest({}, { name: "a".repeat(101) }));
    assert.equal(longName.status, 400);

    const spamLinks = await handler(
      makeRequest({}, {
        message: "Check https://one.com and https://two.com and https://three.com please!",
      })
    );
    assert.equal(spamLinks.status, 400);
    assert.match(String((spamLinks.body.fieldErrors as Record<string, string>).message), /2 links/);
  });

  it("rejects failed or missing Turnstile verification with 400 and skips Resend", async () => {
    const calledUrls: string[] = [];
    const handler = createContactHandler({
      getSecrets: () => TEST_SECRETS,
      checkRateLimit: makeAllowAllRateLimiter(),
      nowFn: () => fixedNow,
      fetchFn: async (input) => {
        calledUrls.push(String(input));
        return new Response(JSON.stringify({ success: false }), { status: 200 });
      },
    });

    const missing = await handler(makeRequest({}, { turnstileToken: "" }));
    assert.equal(missing.status, 400);
    assert.equal(calledUrls.length, 0);

    const failed = await handler(makeRequest());
    assert.equal(failed.status, 400);
    assert.equal(calledUrls.length, 1);
    assert.match(calledUrls[0], /challenges\.cloudflare\.com/);
  });

  it("sends a single triage email via Resend with Reply-To and leaks no secrets", async () => {
    const requests: { url: string; body: string }[] = [];
    const handler = createContactHandler({
      getSecrets: () => TEST_SECRETS,
      checkRateLimit: makeAllowAllRateLimiter(),
      nowFn: () => fixedNow,
      fetchFn: async (input, init) => {
        const url = String(input);
        requests.push({ url, body: String(init?.body ?? "") });
        if (url.includes("turnstile")) {
          return new Response(JSON.stringify({ success: true }), { status: 200 });
        }
        return new Response(JSON.stringify({ id: "email_123" }), { status: 200 });
      },
    });

    const res = await handler(
      makeRequest({}, { name: "Grace\r\nHopper", message: "Great work on https://github.com/aamirhatim and the v10 design!" })
    );
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { ok: true });
    assert.ok(!JSON.stringify(res.body).includes(TEST_SECRETS.contactTo));
    assert.equal(requests.length, 2);

    assert.match(requests[0].url, /turnstile\/v0\/siteverify/);
    assert.match(requests[0].body, /remoteip=203\.0\.113\.10/);

    assert.equal(requests[1].url, "https://api.resend.com/emails");
    const emailPayload = JSON.parse(requests[1].body) as Record<string, unknown>;
    assert.equal(emailPayload.from, TEST_SECRETS.contactFrom);
    assert.deepEqual(emailPayload.to, [TEST_SECRETS.contactTo]);
    assert.equal(emailPayload.reply_to, "ada@example.org");
    assert.equal(emailPayload.subject, "[aamirhusain.me] Grace Hopper");
    assert.match(String(emailPayload.text), /Name: Grace Hopper/);
    assert.match(String(emailPayload.text), /Email: ada@example\.org/);
    assert.match(String(emailPayload.text), /Submitted: 2023-11-14T22:13:20\.000Z/);
  });

  it("enforces per-IP rate limiting (5 per 10 min) with 429", async () => {
    const handler = createContactHandler({
      getSecrets: () => TEST_SECRETS,
      checkRateLimit: makeAllowAllRateLimiter(),
      nowFn: () => fixedNow,
      fetchFn: async (input) => {
        if (String(input).includes("turnstile")) {
          return new Response(JSON.stringify({ success: true }), { status: 200 });
        }
        return new Response(JSON.stringify({ id: "email_ok" }), { status: 200 });
      },
    });

    for (let i = 0; i < 5; i++) {
      const ok = await handler(makeRequest());
      assert.equal(ok.status, 200);
    }

    const blocked = await handler(makeRequest());
    assert.equal(blocked.status, 429);
    assert.equal(blocked.headers?.["Retry-After"], "600");
  });

  it("returns generic 502 error without internal details when Resend fails", async () => {
    const logs: string[] = [];
    const handler = createContactHandler({
      getSecrets: () => TEST_SECRETS,
      checkRateLimit: makeAllowAllRateLimiter(),
      nowFn: () => fixedNow,
      logError: (msg) => logs.push(msg),
      fetchFn: async (input) => {
        if (String(input).includes("turnstile")) {
          return new Response(JSON.stringify({ success: true }), { status: 200 });
        }
        return new Response("secret internal failure private-inbox@example.com", { status: 500 });
      },
    });

    const res = await handler(makeRequest());
    assert.equal(res.status, 502);
    assert.ok(!JSON.stringify(res.body).includes("private-inbox@example.com"));
    assert.ok(!JSON.stringify(res.body).includes("secret internal"));
    assert.ok(logs.some((line) => line.includes("500")));
  });

  it("rejects non-object payloads with 400", async () => {
    const handler = createContactHandler({
      getSecrets: () => TEST_SECRETS,
      checkRateLimit: makeAllowAllRateLimiter(),
      nowFn: () => fixedNow,
    });

    for (const badBody of [null, "raw string", ["array"]]) {
      const res = await handler({
        method: "POST",
        headers: { "x-forwarded-for": "203.0.113.10" },
        body: badBody,
      });
      assert.equal(res.status, 400);
    }
  });

  it("rejects empty, malformed, swapped, or CRLF CONTACT_TO/CONTACT_FROM secrets safely", async () => {
    const badConfigs = [
      { ...TEST_SECRETS, resendApiKey: "   " },
      { ...TEST_SECRETS, contactTo: "Name <private@example.com>" },
      { ...TEST_SECRETS, contactFrom: "not-an-email" },
      { ...TEST_SECRETS, contactTo: "a@b.com\r\nBcc: evil@example.com" },
    ];

    for (const secrets of badConfigs) {
      const logs: string[] = [];
      const handler = createContactHandler({
        getSecrets: () => secrets,
        checkRateLimit: makeAllowAllRateLimiter(),
        nowFn: () => fixedNow,
        logError: (msg) => logs.push(msg),
      });

      const res = await handler(makeRequest());
      assert.equal(res.status, 500);
      assert.ok(!JSON.stringify(res.body).includes("private@example.com"));
      assert.ok(!JSON.stringify(res.body).includes("evil@example.com"));
      assert.ok(logs.length > 0);
    }
  });

  it("returns generic 400 when Turnstile fetch throws", async () => {
    const logs: string[] = [];
    const handler = createContactHandler({
      getSecrets: () => TEST_SECRETS,
      checkRateLimit: makeAllowAllRateLimiter(),
      nowFn: () => fixedNow,
      logError: (msg) => logs.push(msg),
      fetchFn: async () => {
        throw new Error("network timeout");
      },
    });

    const res = await handler(makeRequest());
    assert.equal(res.status, 400);
    assert.ok(!JSON.stringify(res.body).includes("network timeout"));
    assert.ok(logs.some((line) => line.includes("Turnstile")));
  });
});
