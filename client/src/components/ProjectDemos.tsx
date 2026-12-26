import { useRef, useState, type PointerEvent } from "react";
import { position, shadowRadius } from "@/scene/flightPath";

function Heater() {
  const [moved, setMoved] = useState(0);
  // Illustrative hourly demand for 48 homes. Shift a 2 kW load from 18:00 to 21:00.
  const loads = [8, 12, 18 - 2 * moved, 12, 10, 6 + 2 * moved, 6];
  return (
    <>
      <div className="bars">
        {loads.map((load, i) => (
          <div key={i}>
            <b>{load}</b>
            <span
              style={{
                height: load * 7,
                background: load === Math.max(...loads) ? "var(--brand)" : undefined,
              }}
            />
            <small>{16 + i}h</small>
          </div>
        ))}
      </div>
      <output>
        Peak {Math.max(...loads)} kW · {moved} of 48 homes shifted
      </output>
      <button onClick={() => setMoved(moved + 1)} disabled={moved === 6}>
        Accept shift
      </button>
      <button onClick={() => setMoved(moved - 1)} disabled={!moved}>
        Keep original time
      </button>
      <p>
        Simulated hourly demand. Move one 2 kW heater from 18:00 to 21:00. Too many shifts create a new peak.
      </p>
    </>
  );
}

function Board() {
  const [lines, setLines] = useState<string[]>([]);
  const active = useRef<number>();
  function draw(e: PointerEvent<SVGSVGElement>) {
    const start = e.type === "pointerdown";
    if (start) {
      e.currentTarget.setPointerCapture(e.pointerId);
      active.current = e.pointerId;
    }
    if (active.current !== e.pointerId) return;
    const r = e.currentTarget.getBoundingClientRect();
    const point =
      Math.round((300 * (e.clientX - r.left)) / r.width) +
      "," +
      Math.round((180 * (e.clientY - r.top)) / r.height);
    setLines((prev) =>
      start ? [...prev.slice(-99), point] : [...prev.slice(0, -1), prev[prev.length - 1] + " " + point],
    );
  }
  const marks = lines.map((line, i) => (
    <polyline
      key={i}
      points={line}
      stroke="currentColor"
      strokeWidth="3"
      strokeLinejoin="round"
      fill="none"
    />
  ));
  return (
    <>
      <div className="boards">
        <figure>
          <svg
            viewBox="0 0 300 180"
            onPointerDown={draw}
            onPointerMove={draw}
            onLostPointerCapture={() => (active.current = undefined)}
            aria-label="Draw a stroke here"
          >
            {marks}
          </svg>
          <figcaption>Your board</figcaption>
        </figure>
        <figure>
          <svg viewBox="0 0 300 180" aria-label="Mirrored strokes">
            {marks}
          </svg>
          <figcaption>Participant view</figcaption>
        </figure>
      </div>
      <output>{lines.length} strokes shared locally</output>
      <button onClick={() => setLines([...lines, "36,132 115,55 216,98 261,24"])}>Add example stroke</button>
      <button disabled={!lines.length} onClick={() => setLines([])}>
        Clear both
      </button>
      <p>Draw on the first board. Both views share coordinates in this tab.</p>
    </>
  );
}

function Loan() {
  const [state, setState] = useState(0);
  const [late, setLate] = useState(0);
  const fine = (Math.ceil(late / 60) * 0.1).toFixed(2);
  return (
    <>
      <h3>Computer Networks · Copy 07</h3>
      <output>
        {["Available", "Borrowed", "Returned"][state]} · Fine ${fine}
      </output>
      <button
        onClick={() => {
          if (state === 2) setLate(0);
          setState((state + 1) % 3);
        }}
      >
        {["Borrow", "Return", "Shelve"][state]}
      </button>
      <label>
        Minutes past due · {late}
        <input
          type="range"
          disabled={state !== 1}
          value={late}
          min="0"
          max="360"
          onChange={(e) => setLate(+e.target.value)}
        />
      </label>
      <p>
        Borrow the copy, then adjust the delay. The return records the charge at 10 cents per started hour.
      </p>
    </>
  );
}

function Satellite() {
  const [split, setSplit] = useState(45);
  return (
    <>
      <div className="satellite">
        <img src="/art/optical.webp" alt="Optical sample rendered from visible bands" />
        <img
          src="/art/sar.webp"
          style={{ clipPath: "inset(0 " + (100 - split) + "% 0 0)" }}
          alt="Radar sample rendered in false color"
        />
        <i style={{ left: split + "%" }} />
      </div>
      <output>
        Radar {split}% · Optical {100 - split}%
      </output>
      <button onClick={() => setSplit(split === 100 ? 0 : 100)}>
        {split === 100 ? "Show optical" : "Show radar"}
      </button>
      <label>
        Compare bands
        <input type="range" value={split} onChange={(e) => setSplit(+e.target.value)} />
      </label>
      <p>
        Two input samples from the project repository. The slider changes the view without running a
        similarity search.
      </p>
    </>
  );
}

function Inventory() {
  const [allocated, setAllocated] = useState(0);
  const [damaged, setDamaged] = useState(0);
  const [role, setRole] = useState("Staff");
  const available = 24 - allocated - damaged;
  return (
    <>
      <div className="units" aria-hidden>
        {Array.from({ length: 24 }, (_, i) => (
          <span
            key={i}
            style={{
              background:
                i < available
                  ? "var(--green)"
                  : i < available + allocated
                    ? "var(--brand)"
                    : "var(--muted-text)",
            }}
          />
        ))}
      </div>
      <output>
        {available} available · {allocated} allocated · {damaged} damaged
      </output>
      {role === "Staff" ? (
        <>
          <button disabled={!available} onClick={() => setAllocated(allocated + 1)}>
            Allocate
          </button>
          <button disabled={!allocated} onClick={() => setAllocated(allocated - 1)}>
            Return
          </button>
          <button
            disabled={!allocated}
            onClick={() => {
              setAllocated(allocated - 1);
              setDamaged(damaged + 1);
            }}
          >
            Return damaged
          </button>
        </>
      ) : (
        <p>
          Allocation rate {Math.round((allocated / 24) * 100)}% · {damaged} units need inspection. Manager
          view is read-only.
        </p>
      )}
      <label>
        Dashboard{" "}
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          <option>Staff</option>
          <option>Manager</option>
        </select>
      </label>
    </>
  );
}

function Gravity() {
  const [t, setTime] = useState(30);
  const flight = { width: 600, height: 260, top: 0, duration: 1240, direction: 1, start: 0 };
  const { x, y } = position(t / 100, flight);
  const radius = shadowRadius(flight);
  return (
    <>
      <svg
        className="gravity-preview"
        viewBox="0 0 600 260"
        aria-label="Six interface elements falling toward a moving black hole"
      >
        {[70, 150, 242, 345, 434, 535].map((cx, i) => {
          const cy = i % 2 === 0 ? 45 : 215;
          const along = cx / 600;
          const p = Math.max(0, Math.min(1, (t / 100 - 0.19 * along - 0.023) / (0.334 + 0.115 * along)));
          const fall = (p * p) / (2 - p);
          const dx = x - cx,
            dy = y - cy;
          const rot = (Math.atan2(dy, dx) * 180) / Math.PI;
          return (
            <g
              key={i}
              opacity={1 - fall ** 4}
              transform={`translate(${cx + dx * fall} ${cy + dy * fall}) rotate(${rot}) scale(${1 + Math.sin(fall * Math.PI)} ${1 - fall}) rotate(${-rot})`}
            >
              <rect x="-35" y="-16" width="70" height="32" rx="6" fill="var(--brand)" />
              <path d="M-26 -4h51M-26 4h30" stroke="var(--on-brand)" strokeWidth="3" />
            </g>
          );
        })}
        <image
          x={x - radius * 5.8}
          y={y - radius * 2.9}
          width={radius * 11.6}
          height={radius * 5.8}
          href="/art/wormhole.webp"
        />
      </svg>
      <output>
        Crossing {t}% · {Math.round(t * 12.4)} ms
      </output>
      <button onClick={() => setTime(t >= 60 ? 10 : t + 10)}>Step forward</button>
      <label>
        Flight position
        <input type="range" value={t} onChange={(e) => setTime(+e.target.value)} />
      </label>
      <p>A simplified view of the moving shadow, radial stretch and capture.</p>
    </>
  );
}

function Cleanup() {
  const [stage, setStage] = useState(0);
  const [site, setSite] = useState("Riverside");
  return (
    <>
      <label>
        Sample location{" "}
        <select value={site} disabled={stage !== 0} onChange={(e) => setSite(e.target.value)}>
          <option>Riverside</option>
          <option>Campus lawn</option>
        </select>
      </label>
      <ol className="report-steps">
        {["Identify waste", "Report issue", "Find cleanup", "Join volunteers"].map((s, i) => (
          <li key={s} aria-current={stage === i ? "step" : undefined}>
            {s}
          </li>
        ))}
      </ol>
      <output>
        {site} ·{" "}
        {
          [
            "Plastic waste",
            "Report recorded locally",
            "Saturday cleanup available",
            "Added to the sample volunteer list",
          ][stage]
        }
      </output>
      <button onClick={() => setStage((stage + 1) % 4)}>
        {["Report issue", "Find cleanup", "Join cleanup", "Start again"][stage]}
      </button>
    </>
  );
}

function Notes() {
  const [notes, setNotes] = useState<{ text: string; color: string }[]>([]);
  const [text, setText] = useState("Test the mobile layout");
  const [color, setColor] = useState("Amber");
  const colors: Record<string, string> = { Amber: "#ffde99", Mint: "#98efd0", Rose: "#ffbbce" };
  return (
    <>
      <label>
        Note
        <input maxLength={100} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <label>
        Color{" "}
        <select value={color} onChange={(e) => setColor(e.target.value)}>
          {Object.keys(colors).map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <button
        disabled={!text.trim() || notes.length >= 12}
        onClick={() => {
          setNotes([...notes, { text: text.trim(), color }]);
          setText("");
        }}
      >
        Add note
      </button>
      <output>{notes.length} of 12 temporary notes</output>
      <div className="notes">
        {notes.map((n, i) => (
          <div key={i} style={{ background: colors[n.color] }}>
            <small>{n.color}</small>
            {n.text}
            <button aria-label={"Delete " + n.text} onClick={() => setNotes(notes.filter((_, j) => j !== i))}>
              ×
            </button>
          </div>
        ))}
      </div>
    </>
  );
}

const demos: Record<string, () => JSX.Element> = {
  "watt-when": Heater,
  syncspace: Board,
  bookhive: Loan,
  vasundhra: Satellite,
  smartstock: Inventory,
  "portfolio-website": Gravity,
  ecoguardian: Cleanup,
  stickify: Notes,
};
export default function ProjectDemos({ id }: { id: string }) {
  const Example = demos[id];
  return Example ? <Example /> : <p>This project has no interactive example yet.</p>;
}
