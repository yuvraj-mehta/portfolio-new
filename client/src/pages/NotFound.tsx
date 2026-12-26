import { Panorama } from "@/components/Planet";
import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="wrap page empty">
      <Panorama scene="eclipse" />
      <h1>Page not found</h1>
      <p>That destination is unavailable. Browse the <Link className="text-link" to="/projects">project collection</Link> or start again.</p>
      <Link className="action" to="/">Back to home</Link>
    </div>
  );
}
