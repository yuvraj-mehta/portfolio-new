import { BookOpen, BriefcaseBusiness, CodeXml, RadioTower, UsersRound } from "lucide-react";

export function roleAnchor(role: string) {
  return role.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function roleIcon(role: string) {
  switch (role) {
    case "Sanchar Mitra": return RadioTower;
    case "Volunteer Teacher": return BookOpen;
    case "Class Representative": return UsersRound;
    case "Team Leader": return CodeXml;
    default: return BriefcaseBusiness;
  }
}
