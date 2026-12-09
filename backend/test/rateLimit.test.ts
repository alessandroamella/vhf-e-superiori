import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { loginLimiter } from "../src/api/middlewares/rateLimit";

describe("loginLimiter", () => {
  it("returns 429 on the 11th attempt", async () => {
    const app = express();
    app.use(express.json());
    app.post("/login", loginLimiter, (_req, res) => {
      res.json({ ok: true });
    });

    for (let i = 0; i < 10; i++) {
      const res = await request(app)
        .post("/login")
        .set("cf-connecting-ip", "1.2.3.4")
        .send({ callsign: "IU1ABC" });
      expect(res.status).toBe(200);
    }
    const blocked = await request(app)
      .post("/login")
      .set("cf-connecting-ip", "1.2.3.4")
      .send({ callsign: "iu1abc" });
    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({ err: "TOO_MANY_REQUESTS" });

    const other = await request(app)
      .post("/login")
      .set("cf-connecting-ip", "5.6.7.8")
      .send({ callsign: "IU1ABC" });
    expect(other.status).toBe(200);
  });
});
