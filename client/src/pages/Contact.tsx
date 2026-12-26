import { Panorama } from "@/components/Planet";
import { submitInquiry, type ContactResult } from "@/services/contact";
import { getApiBaseUrl } from "@/services/apiConfig";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ProfileLinks } from "@/components/ProfileLinks";
import { Check, Copy, ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { FaGithub, FaInstagram, FaLinkedin, FaXTwitter } from "react-icons/fa6";
import { usePortfolio } from "@/contexts/PortfolioContext";

export default function Contact() {
  const {
    portfolio: { personalInfo: person, socialLinks, careerPreferences },
  } = usePortfolio();
  const [copyState, setCopyState] = useState<"idle" | "copied" | "manual">("idle");
  const [drafted, setDrafted] = useState(false);

  const [formspreeEnabled, setFormspreeEnabled] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | ContactResult>("idle");
  const url = getApiBaseUrl() + "/api/contact";
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4000);
    fetch(url, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setFormspreeEnabled(data?.enabled === true))
      .catch(() => {})
      .finally(() => window.clearTimeout(timer));
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [url]);

  async function compose(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const value = (key: string) => String(fields.get(key) ?? "").trim();
    const name = value("name");
    const email = value("email");
    const subject = value("subject");
    const message = value("message");
    const action = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
    if (action === "draft" || action === "gmail") {
      const body = message + "\n\n" + name + "\n" + email;
      const title = subject || "Portfolio enquiry from " + name;
      if (action === "gmail") {
        const params = new URLSearchParams({ view: "cm", fs: "1", to: person.email, su: title, body });
        window.open("https://mail.google.com/mail/?" + params, "_blank", "noopener,noreferrer");
        return;
      }
      setDrafted(true);
      window.location.href =
        "mailto:" +
        person.email +
        "?subject=" +
        encodeURIComponent(title) +
        "&body=" +
        encodeURIComponent(body);
      return;
    }
    if (status === "sending" || status === "accepted") return;
    setDrafted(false);
    setStatus("sending");
    const result = await submitInquiry(
      { name, email, subject, message, website: value("website") },
      formspreeEnabled ? url : undefined,
    );
    if (result === "accepted") form.reset();
    setStatus(result);
  }

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(person.email);
      setCopyState("copied");
    } catch {
      setCopyState("manual");
    }
  }

  return (
    <div className="wrap page contact">
      <section>
        <div className="page-title">
          <h1>Get in touch</h1>
          <Panorama scene="rings" />
        </div>
        <p className="lead">I’m open to internships and full-time software engineering roles.</p>
        <p className="stats-note">
          {person.availability} · {careerPreferences.workModePreferences.join(" / ")}
          {careerPreferences.openToRelocation && " · Open to relocation"}
        </p>
        <div className="contact-list">
          <div>
            <a href={`mailto:${person.email}`}>
              <Mail size={19} aria-hidden />
              {person.email}
            </a>
            <button
              className="icon-action"
              aria-label="Copy email address"
              onClick={copyEmail}
              title="Copy email address"
            >
              {copyState === "copied" ? <Check size={18} /> : <Copy size={17} />}
            </button>
          </div>
          {copyState !== "idle" && (
            <p role="status">
              {copyState === "copied"
                ? "Email address copied."
                : "Select the email address above to copy it manually."}
            </p>
          )}
          <a href={`tel:${person.phone.replace(/[^\d+]/g, "")}`}>
            <Phone size={19} aria-hidden />
            {person.phone}
          </a>
          <span>
            <MapPin size={19} aria-hidden />
            {person.currentLocation} · {person.timezone}
          </span>
        </div>
        <div className="connect">
          <a href={socialLinks.github} aria-label="GitHub">
            <FaGithub size={21} />
          </a>
          <a href={socialLinks.linkedin} aria-label="LinkedIn">
            <FaLinkedin size={21} />
          </a>
          <a href={socialLinks.twitter} aria-label="X">
            <FaXTwitter size={21} />
          </a>
          <a href={socialLinks.instagram} aria-label="Instagram">
            <FaInstagram size={21} />
          </a>
        </div>
        <details className="more-details">
          <summary>Résumé and profile links</summary>
          <nav className="contact-shortcuts" aria-label="Quick links">
            <a href={person.resume} target="_blank" rel="noreferrer">
              View résumé <ExternalLink size={14} aria-hidden />
            </a>
            <Link to="/projects">Projects</Link>
            <ProfileLinks />
          </nav>
        </details>
      </section>
      <form
        onSubmit={compose}
        onChange={(event) => {
          const field = event.target;
          if (field instanceof HTMLTextAreaElement) {
            field.setCustomValidity(
              field.value.trim().length < 10
                ? "Please enter at least 10 characters, excluding surrounding spaces."
                : "",
            );
          }
          setDrafted(false);
          if (status !== "sending") setStatus("idle");
        }}
        className="contact-form"
      >
        <h2>Send a message</h2>
        <p>Send directly via {formspreeEnabled ? "Formspree" : "FormSubmit"} or use your email app.</p>
        <input
          type="text"
          name="website"
          hidden
          tabIndex={-1}
          aria-label="Leave this blank"
          autoComplete="off"
        />
        <label>
          Name
          <input
            readOnly={status === "sending"}
            name="name"
            autoComplete="name"
            required
            maxLength={80}
            pattern=".*\S.*"
          />
        </label>
        <label>
          Email
          <input
            readOnly={status === "sending"}
            name="email"
            type="email"
            pattern=".+@.+\..+"
            autoComplete="email"
            required
            maxLength={200}
          />
        </label>
        <label>
          Subject <span>(optional)</span>
          <input readOnly={status === "sending"} name="subject" maxLength={120} />
        </label>
        <label>
          Message
          <textarea
            readOnly={status === "sending"}
            name="message"
            rows={4}
            required
            minLength={10}
            maxLength={1200}
          />
        </label>
        <div className="contact-actions">
          <button
            type="submit"
            className="action"
            value="send"
            disabled={status === "sending" || status === "accepted"}
          >
            {status === "sending" ? "Sending…" : "Send message"}
          </button>
          <button
            type="submit"
            value="draft"
            disabled={status === "sending" || status === "accepted"}
            className="text-link"
          >
            Open email app <ExternalLink size={16} aria-hidden />
          </button>
        </div>
        {(drafted || status === "activation" || status === "limited" || status === "failed") && (
          <button type="submit" value="gmail" className="text-link">
            Compose in Gmail <ExternalLink size={16} aria-hidden />
          </button>
        )}
        {status === "accepted" && <p role="status">Thanks! Your message was accepted for delivery.</p>}
        {status === "activation" && (
          <p role="alert">
            This form is awaiting inbox activation. Please use your email app to send this draft.
          </p>
        )}
        {(status === "limited" || status === "failed") && (
          <p role="alert">
            We couldn’t confirm delivery.{" "}
            {status === "limited"
              ? "Please wait before retrying, or use your email app."
              : "Your draft is here if you want to use your email app."}
          </p>
        )}
        {drafted && <p role="status">If your email app didn’t open, use Gmail or copy my address.</p>}
      </form>
    </div>
  );
}
