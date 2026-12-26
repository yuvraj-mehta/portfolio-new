import { Router } from "express";
import { createRateLimiter } from "../middlewares/rateLimiter.middleware.js";

const router = Router();
const enabled = () => /^[a-z0-9]{6,32}$/i.test(process.env.CONTACT_FORM_ID || "");
router.get("/", (_, res) => res.json({ enabled: enabled() }));

router.post("/", createRateLimiter(5), async (req, res) => {
  const fail = code => res.status(code).json({ success: false });
  if (!enabled()) return fail(503);
  const {name, email, message, subject = "", website} = req.body || {};
  const valid = (value, min, max) => typeof value === "string" && value.trim().length >= min && value.length <= max;
  if (website || !valid(name,1,80) || !valid(email,3,200) || !valid(message,10,1200) ||
      !valid(subject,0,120) || /[\r\n]/.test(name+subject) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return fail(400);
  }
  try {
    const response = await fetch("https://formspree.io/f/" + process.env.CONTACT_FORM_ID, {
      method:"POST", redirect:"error", signal:AbortSignal.timeout(8000),
      headers:{"Content-Type":"application/json",Accept:"application/json"},
      body:JSON.stringify({name:name.trim(), email, message:message.trim(), subject:subject || "Portfolio inquiry"})
    });
    if (!response.ok || (await response.json()).ok !== true) return fail(response.status === 429 ? 429 : 502);
    res.status(202).json({success:true});
  } catch {
    return fail(502);
  }
});

export default router;
