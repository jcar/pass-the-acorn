import { useEffect } from "react";
import { ACCENT, HOUSE_RULES, KINDS, PLACES } from "../data";
import { Depth } from "./Acorn";
import { Art } from "./Art";

type Source = { label: string; url: string };
type Why = { title: string; body: string; sources: Source[] };

/** Each design choice and the research behind it. Wording is deliberately no stronger than the studies. */
const WHY: Why[] = [
  {
    title: "Every card has follow-ups",
    body: "In one study of young children, how much back-and-forth conversation they had with adults was linked to language-related brain activity more than how many words they heard. In trials where parents learned to ask open follow-up questions, kids went on to tell fuller, richer stories about their own lives.",
    sources: [
      { label: "Romeo et al., Psychological Science, 2018", url: "https://doi.org/10.1177/0956797617742725" },
      { label: "Peterson, Jesso & McCabe, Journal of Child Language, 1999", url: "https://doi.org/10.1017/s0305000998003651" },
      { label: "Reese & Newcombe, Child Development, 2007", url: "https://doi.org/10.1111/j.1467-8624.2007.01058.x" },
    ],
  },
  {
    title: "You answer too, and it gets deeper as you go",
    body: "In a recent experiment, pairs of 9- to 13-year-olds who took turns answering questions that got a little more personal each time felt closer afterward. That study paired kids with kids, but the idea is an old one: we tend to feel closer to people who open up to us, and to people we've opened up to. Cards start light and lean deeper the longer you play.",
    sources: [
      { label: "Swerbenski et al., Social Development, 2024", url: "https://doi.org/10.1111/sode.12708" },
      { label: "Collins & Miller, Psychological Bulletin, 1994", url: "https://doi.org/10.1037/0033-2909.116.3.457" },
    ],
  },
  {
    title: "The kid asks you, too",
    body: "At Badger's Burrow, the kid interviews you about your childhood and your family. Children who know more family stories tend to feel better about themselves. Researchers think the telling is part of why, though the studies can't prove it.",
    sources: [{ label: "Duke, Lazarus & Fivush, Psychotherapy, 2008", url: "https://doi.org/10.1037/0033-3204.45.2.268" }],
  },
  {
    title: "A whole place for feelings",
    body: "Children whose parents help them name and talk through feelings tend to manage their emotions better. In a randomized trial, a parent program built on this idea reduced behavior problems in 4- and 5-year-olds.",
    sources: [
      { label: "Gottman, Katz & Hooven, Journal of Family Psychology, 1996", url: "https://doi.org/10.1037/0893-3200.10.3.243" },
      { label: "Havighurst et al., Journal of Child Psychology and Psychiatry, 2010", url: "https://doi.org/10.1111/j.1469-7610.2010.02303.x" },
    ],
  },
  {
    title: "The kid picks, anyone can pass, and no cards about grades or behavior",
    body: "Research with teenagers finds parents learn the most from what kids choose to tell them, not from what parents ask, and that kids tell more when they feel close and respected.",
    sources: [
      { label: "Kerr & Stattin, Developmental Psychology, 2000", url: "https://doi.org/10.1037/0012-1649.36.3.366" },
      { label: "Soenens et al., Developmental Psychology, 2006", url: "https://doi.org/10.1037/0012-1649.42.2.305" },
    ],
  },
];

export function AboutScreen({ onBack, onPlay, onHelp }: { onBack: () => void; onPlay: () => void; onHelp: () => void }) {
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <div className="about">
      <div className="about-top">
        <button className="back about-back" onClick={onBack} aria-label="Back to the map">
          <span aria-hidden="true">←</span> Map
        </button>
      </div>

      <header className="about-head">
        <h1 className="about-title">
          <span className="misreg" data-text="About Pass the Acorn">
            About Pass the Acorn
          </span>
        </h1>
        <p className="about-sub">Why it exists, and how to play.</p>
      </header>

      <article className="note" aria-label="A note from the maker">
        <p>
          I made this for my own kids, who are just starting elementary school. “How was school?” got me “good.” “What
          was your favorite part?” got me “nothing.”
        </p>
        <p>
          One night at bedtime I set the book aside and started asking my daughter questions instead. Once it stopped
          feeling like an interview and turned into a real back-and-forth, she started telling me things I hadn’t asked
          about. It was the best talk we’d had in a long time, better than any night of reading.
        </p>
        <p>
          Pass the Acorn is my way of sharing that with other families: questions for kids to answer, questions for them
          to ask you, and small tips to help grown-ups keep the conversation going. Talking like this is how we got
          closer.
        </p>
        <p className="note-sig">— Jason</p>
      </article>

      <section className="about-section" aria-labelledby="how">
        <h2 id="how" className="about-h2">
          How to play
        </h2>
        <ol className="steps">
          <li>
            <b>Say who’s at the table.</b> Give each kid an age, and a name and an animal if you like. Each kid’s cards won’t repeat.
            More kids and grown-ups can join, up to six of you. It’s saved on this device only.
          </li>
          <li>
            <b>Pick a place in the wood.</b> Each of the thirteen places holds a different kind of question. Not sure? Tap{" "}
            <i>Surprise me</i>.
          </li>
          <li>
            <b>The kid picks a card.</b> With more than one kid, they take turns. Three are dealt face down. The acorns on the back show how deep it goes:{" "}
            <Depth depth={1} size={15} /> is light, <Depth depth={3} size={15} /> is deep.
          </li>
          <li>
            <b>Whoever has the acorn answers.</b> Then tap <i>Pass the acorn</i> and the other person answers. Usually
            the kid goes first, sometimes you do. Some cards turn the question round for the second person, and a few
            are for one of you only. At Badger’s Burrow the kid asks and you answer. With three or more, the acorn goes
            round the table, or tap someone to pass it to them, and anyone can pass it on without answering.
          </li>
          <li>
            <b>Keep it going.</b> Under the card are follow-up questions for whoever is asking. When the kid asks, there
            are pictures of simple questions to point at, too. Then ask your own question about what they said.
          </li>
          <li>
            <b>Anyone can pass.</b> Nobody has to answer a card. Tap <i>None of these</i> for three new ones, or{" "}
            <i>Pass on this one</i> once it’s turned over.
          </li>
          <li>
            <b>Put the phone down.</b> Tap <i>Lay it on the table</i> for a big card with nothing to press, and{" "}
            <i>Turn it around</i> so the person across from you can read it.
          </li>
          <li>
            <b>Stop while it’s good.</b> After a few cards, Hazel offers to put the acorn away. One more is always
            fine.
          </li>
        </ol>
        <h3 className="about-h3">Cards with a label</h3>
        <p className="about-lede">Most cards are a question. Some have a label that tells you to do something else.</p>
        <dl className="kinds">
          {Object.values(KINDS).map((k) => (
            <div key={k.label}>
              <dt>{k.label}</dt>
              <dd>{k.how}</dd>
            </div>
          ))}
        </dl>
        <p className="about-aside">A few cards is plenty. Try it at dinner, on a walk, or at bedtime instead of a book.</p>
      </section>

      <section className="about-section" aria-labelledby="places">
        <h2 id="places" className="about-h2">
          The thirteen places
        </h2>
        <ul className="place-list">
          {PLACES.map((p) => (
            <li key={p.id} style={{ "--accent": ACCENT[p.id] } as React.CSSProperties}>
              <Art id={`badge-${p.id}`} sizes="64px" className="place-list-badge" />
              <div>
                <p className="place-list-name">
                  {p.place} <span>{p.name}</span>
                </p>
                <p className="place-list-blurb">{p.blurb}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="about-section" aria-labelledby="grownup">
        <h2 id="grownup" className="about-h2">
          For the grown-up
        </h2>
        <ul className="rules">
          {HOUSE_RULES.map((r) => (
            <li key={r.title}>
              <b>{r.title}.</b> {r.body}
            </li>
          ))}
        </ul>
        <p className="about-aside">
          <button className="about-link" onClick={onHelp}>
            If something serious comes up: what to say, and who to call
          </button>
        </p>
        <p className="about-aside">Each place also opens with a short tip the first time you visit.</p>
      </section>

      <section className="about-section" aria-labelledby="why">
        <h2 id="why" className="about-h2">
          Why it works
        </h2>
        <p className="about-lede">
          Pass the Acorn is built on research about how families talk. Nobody has tested this app itself, so here is what
          the studies found and what we did with it.
        </p>
        <div className="why-list">
          {WHY.map((w) => (
            <div key={w.title} className="why">
              <h3>{w.title}</h3>
              <p>{w.body}</p>
              <ul className="sources" aria-label="Sources">
                {w.sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noreferrer">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <footer className="about-foot">
        <button className="btn btn-acorn" onClick={onPlay}>
          Pick a place
        </button>
        <p>Free, with no ads and no accounts. Nothing you add leaves this device.</p>
        <p>
          <a href="https://github.com/jcar/pass-the-acorn" target="_blank" rel="noreferrer">
            Open source on GitHub
          </a>
          . Code is MIT licensed. Cards and art are CC BY-NC-SA 4.0.
        </p>
      </footer>
    </div>
  );
}
