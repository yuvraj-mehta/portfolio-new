import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { ReactNode } from "react";

export default function SectionHeading({ children, to, link }: {
  children: ReactNode;
  to?: string;
  link?: string;
}) {
  return (
    <div className="section-heading">
      <h2>{children}</h2>
      {to && <Link className="text-link" to={to}>{link} <ArrowRight size={17} aria-hidden /></Link>}
    </div>
  );
}
