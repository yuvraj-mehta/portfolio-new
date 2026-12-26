import { motion, useMotion, modes } from "@/scene/motion";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Check, SunMedium } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

export default function ThemeSwitcher() {
  const { theme, themes, setTheme } = useTheme();
  const active = useMotion();
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className="icon-action" aria-label="Change theme" title="Change theme and motion">
        <SunMedium aria-hidden size={22} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="pop-menu theme-menu" sideOffset={14} align="end" collisionPadding={12}>
          <Menu.Label>Theme</Menu.Label>
          <Menu.RadioGroup value={theme}>
            {themes.map(option => (
              <Menu.RadioItem key={option.id} value={option.id} aria-label={option.name} onSelect={() => setTheme(option.id)}>
                <span className="swatch" data-theme={option.id} aria-hidden><i /><i /></span>
                <span>{option.name}<small>{option.description}</small></span>
                <Menu.ItemIndicator><Check size={16} /></Menu.ItemIndicator>
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
          <Menu.Separator />
          <Menu.Label>Motion</Menu.Label>
          {(Object.keys(modes) as (keyof typeof modes)[]).map(id =>
            <Menu.Item key={id} onSelect={() => motion.set(id)}>
              {modes[id]}{active === id && <Check size={16} aria-label="Active" />}
            </Menu.Item>
          )}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
