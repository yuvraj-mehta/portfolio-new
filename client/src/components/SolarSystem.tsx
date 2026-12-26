import * as Dialog from "@radix-ui/react-dialog";
import { Orbit, X } from "lucide-react";
import { useState } from "react";

const worlds = [
  ["Mercury", "#c3b6a7", "Rocky planet", "Closest to the Sun"],
  ["Venus", "#ebc889", "Rocky planet", "Wrapped in dense clouds"],
  ["Earth", "#71bedd", "Rocky planet", "Our home"],
  ["Mars", "#f39367", "Rocky planet", "Red with iron oxides"],
  ["Jupiter", "#e9b587", "Gas giant", "Home of the Great Red Spot"],
  ["Saturn", "#f8dbac", "Gas giant", "Encircled by rings of ice and rock"],
  ["Uranus", "#97e8ea", "Ice giant", "Spins on its side"],
  ["Neptune", "#718cfa", "Ice giant", "Outermost planet"],
];

export default function SolarSystem() {
  const [index, select] = useState(5);
  const [name, color, type, detail] = worlds[index];
  return (
    <Dialog.Root>
      <Dialog.Trigger
        className="solar-trigger"
        aria-label="Explore solar system"
        title="Explore solar system"
      >
        <Orbit size={21} />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="solar-overlay" />
        <Dialog.Content className="solar">
          <Dialog.Close aria-label="Close solar system" className="icon-action">
            <X />
          </Dialog.Close>
          <Dialog.Title>Solar system</Dialog.Title>
          <Dialog.Description>Choose a planet in order from the Sun.</Dialog.Description>
          <div
            className="solar-model"
            style={{ "--surface": color } as React.CSSProperties}
            data-world={name}
            aria-hidden
          />
          <div aria-live="polite">
            <strong>{name}</strong> · {type}
            <p>{detail}</p>
          </div>
          <div className="solar-strip">
            {worlds.map(([planet, tint], i) => (
              <button
                key={planet}
                aria-label={planet}
                title={planet}
                aria-pressed={index === i}
                onClick={() => select(i)}
              >
                <i style={{ backgroundColor: tint }} />
              </button>
            ))}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
