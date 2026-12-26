import { Panorama } from "@/components/Planet";
import { ArrowRight, GraduationCap, Heart, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import Interests from "@/components/Interests";
import SocialLinks from "@/components/SocialLinks";
import SectionHeading from "@/components/SectionHeading";
import { usePortfolio } from "@/contexts/PortfolioContext";

export default function About() {
  const { portfolio: { personalInfo: person, achievements, education, currentFocus } } = usePortfolio();
  return (
    <div className="wrap page reading">
      <div className="about-intro">
        <div>
          <div className="page-title">
            <h1>About me</h1>
            <Panorama scene="lunar" />
          </div>
          <p>{person.bio.full}</p>
          <p id="robotics">{person.bio.robotics}</p>
          <p>Currently learning · {currentFocus.learning}</p>
          <div className="actions">
            <Link className="action" to="/contact">Get in touch <ArrowRight size={17} aria-hidden /></Link>
            <Link className="text-link" to="/experience">My experience <ArrowRight size={17} aria-hidden /></Link>
          </div>
          <SocialLinks />
        </div>
        <img src={person.profileImage} width={720} height={840} alt={person.name} />
      </div>
      <section className="about-block">
        <SectionHeading to="/education" link="All education"><GraduationCap aria-hidden />Education</SectionHeading>
        <h3>{education[0].degree}</h3>
        <p>{education[0].institution} · {education[0].duration}</p>
      </section>
      <section className="about-block">
        <SectionHeading><Heart aria-hidden />Interests</SectionHeading>
        <Interests />
      </section>
      <section className="about-block" id="awards">
        <SectionHeading><Trophy aria-hidden />Beyond the classroom</SectionHeading>
        <div className="awards">
          {achievements.awards.map(item => <div key={item.title}><h3>{item.title}</h3><p>{item.description}</p></div>)}
        </div>
      </section>
    </div>
  );
}
