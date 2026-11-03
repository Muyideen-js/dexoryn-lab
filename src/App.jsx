import { useEffect } from "react";
import Nav from "./components/Nav";
import Hero from "./components/Hero";
import { Rails, Stats, Ticker } from "./components/Strip";
import Forge from "./components/Forge";
import Curve from "./components/Curve";
import Radar from "./components/Radar";
import Kit from "./components/Kit";
import Planner from "./components/Planner";
import { Compare, Security, Steps } from "./components/Why";
import { Leaderboard, Roadmap, Token } from "./components/Token";
import { Community, Faq, Footer, Toast } from "./components/Closing";
import { installPointerFx } from "./lib/fx";

export default function App() {
  useEffect(() => installPointerFx(), []);

  return (
    <>
      <div className="grain" aria-hidden="true" />
      <div className="spotlight" aria-hidden="true" />
      <Nav />
      <main id="top">
        <Hero />
        <Ticker />
        <Stats />
        <Rails />
        <Forge />
        <Curve />
        <Radar />
        <Kit />
        <Planner />
        <Compare />
        <Steps />
        <Security />
        <Token />
        <Leaderboard />
        <Roadmap />
        <Faq />
        <Community />
      </main>
      <Footer />
      <Toast />
    </>
  );
}
