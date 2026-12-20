import express from "express";
import cookieParser from "cookie-parser";
import { PreInterviewBody, SignupBody, LoginBody } from "./types";
import { scrapeGithub } from "./scrapers/github";
import cors from "cors";
import { prisma } from "./db";
import { initSideband } from "./sideband";
import { calculateResult } from "./result";
import {
    COOKIE_NAME,
    cookieOptions,
    DUMMY_HASH,
    hashPassword,
    requireAuth,
    signToken,
    verifyPassword,
} from "./auth";

const app = express();
app.use(express.json());
// One or more frontend addresses, separated by commas
const origins = (process.env.FRONTEND_URL ?? "").split(",").map((url) => url.trim()).filter(Boolean);
app.use(cors({ origin: origins, credentials: true }));
app.use(cookieParser());
app.use(express.text({ type: ["application/sdp", "text/plain"] }));

app.post("/api/v1/auth/signup", async (req, res) => {
    const { success, data } = SignupBody.safeParse(req.body);

    if (!success) {
        res.status(400).json({ message: "Incorrect body" });
        return;
    }

    const email = data.email.trim().toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
        res.status(409).json({ message: "An account with this email already exists" });
        return;
    }

    const passwordHash = await hashPassword(data.password);
    const user = await prisma.user.create({
        data: { email, passwordHash },
    });

    const token = signToken({ sub: user.id, email: user.email });
    res.cookie(COOKIE_NAME, token, cookieOptions);
    res.json({ id: user.id, email: user.email });
});

app.post("/api/v1/auth/login", async (req, res) => {
    const { success, data } = LoginBody.safeParse(req.body);

    if (!success) {
        res.status(400).json({ message: "Incorrect body" });
        return;
    }

    const email = data.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });

    // Always run a verify, even with no user, so timing doesn't reveal whether the account exists.
    const passwordValid = await verifyPassword(data.password, user?.passwordHash ?? DUMMY_HASH);

    if (!user || !passwordValid) {
        res.status(401).json({ message: "Invalid email or password" });
        return;
    }

    const token = signToken({ sub: user.id, email: user.email });
    res.cookie(COOKIE_NAME, token, cookieOptions);
    res.json({ id: user.id, email: user.email });
});

app.post("/api/v1/auth/logout", (_req, res) => {
    res.clearCookie(COOKIE_NAME, cookieOptions);
    res.json({ message: "Logged out" });
});

app.get("/api/v1/auth/me", requireAuth, async (req, res) => {
    const user = await prisma.user.findUnique({
        where: { id: req.userId },
        select: { id: true, email: true, createdAt: true },
    });

    if (!user) {
        res.status(401).json({ message: "Unauthorized" });
        return;
    }

    res.json(user);
});

app.post("/api/v1/pre-interview", requireAuth, async (req, res) => {
    const { success, data } = PreInterviewBody.safeParse(req.body) ;

    if (!success) {
        res.status(411).json({
            message: "Incorrect body"
        });
        return
    }

    // TODO: URL can be very malformed, probably use an SLM here?
    const githubUrl = data.github.endsWith("/") ? data.github.slice(0, -1) : data.github;

    const githubUsername = githubUrl.split("/").pop()!;

    let githubData;
    try {
        githubData = await scrapeGithub(githubUsername);
    } catch (error) {
        console.error("scrapeGithub failed:", error);
        res.status(502).json({
            message: "Couldn't fetch that GitHub profile right now. Please try again."
        });
        return;
    }

    const interview = await prisma.interview.create({
        data: {
            githubMetadata: JSON.stringify(githubData),
            status: "Pre",
            userId: req.userId!
        }
    })

    res.json({ id: interview.id });
})

app.post("/api/v1/session/:interviewId", requireAuth, async (req, res) => {
    const owned = await prisma.interview.findFirst({
        where: { id: req.params.interviewId, userId: req.userId },
    });

    if (!owned) {
        res.status(404).json({ message: "Interview not found" });
        return;
    }

    const sessionConfig = JSON.stringify({
        type: "realtime",
        model: "gpt-realtime",
        audio: { output: { voice: "marin" } },
    });

    const fd = new FormData();
    fd.set("sdp", req.body);
    fd.set("session", sessionConfig);
  
    try {
      const sdpResponse = await fetch("https://api.openai.com/v1/realtime/calls", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_KEY}`,
          "OpenAI-Safety-Identifier": "hashed-user-id",
        },
        body: fd,
      });

      const location = sdpResponse.headers.get("Location");
      const callId = location?.split("/").pop()!;
      console.log(callId);
      // Send back the SDP we received from the OpenAI REST API
      const sdp = await sdpResponse.text();
      res.send(sdp);

      initSideband(callId, req.params.interviewId);
    } catch (error) {
      console.error("Token generation error:", error);
      res.status(500).json({ error: "Failed to generate token" });
    }

});

app.post("/api/v1/session/user/response/:interviewId", requireAuth, async (req, res) => {
  const owned = await prisma.interview.findFirst({
    where: { id: req.params.interviewId, userId: req.userId },
  });

  if (!owned) {
    res.status(404).json({ message: "Interview not found" });
    return;
  }

  const { message } = req.body;
  await prisma.message.create({
    data: {
        interviewId: req.params.interviewId!,
        type: "User",
        message: message
    }
  });

  res.json({message: "Message saved"});
})

app.get("/api/v1/result/:interviewId", requireAuth, async (req, res) => {
  const interview = await prisma.interview.findFirst({
    where: {
      id: req.params.interviewId,
      userId: req.userId
    },
    include: {
      conversations: true
    }
  })

  if (!interview) {
    res.status(404).json({
      message: "Interview not found"
    })
    return
  }

  res.json({
    score: interview?.score,
    feedback: interview?.feedback,
    transcript: interview?.conversations.map(c => ({
      type: c.type,
      content: c.message,
      createdAt: c.createdAt
    })),
    status: interview.status
  })

  // TODO: Should add some sort of a lock here.
  if (interview.status != "Done") {
    const result = await calculateResult(interview.conversations)

    await prisma.interview.update({
      where: {
        id: req.params.interviewId
      },
      data: {
        status: "Done",
        feedback: result.feedback,
        score: result.score
      }
    })
  }
})

app.listen(3001);
