import { motion } from "motion/react";
import { useEffect, useRef } from "react";

/**
 * "Need help?" for the kid and "If something serious comes up" for the grown-up, in one sheet that
 * opens over whatever is on screen, so a card in play is still there when it closes.
 * The wording follows published guidance from NSPCC, Childhelp, NCTSN and the 988 Lifeline.
 * Phone numbers were checked against each organisation's own site in December 2026.
 */
export function HelpSheet({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <motion.div
        ref={ref}
        tabIndex={-1}
        className="sheet help"
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-title"
        onClick={(e) => e.stopPropagation()}
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 260, damping: 30 }}
      >
        <section className="help-kid" aria-labelledby="help-title">
          <h2 id="help-title" className="sheet-title">
            Need help?
          </h2>
          <p>
            If something is wrong and you can’t tell the grown-up you are with, you can talk to someone else. It is free,
            and you won’t be in trouble.
          </p>
          <ul className="help-lines">
            <li>
              <b>In the US:</b> call or text <a href="tel:988">988</a>, or call <a href="tel:18004224453">1-800-422-4453</a>.
            </li>
            <li>
              <b>In the UK:</b> call Childline on <a href="tel:08001111">0800 1111</a>.
            </li>
            <li>
              <b>Anywhere else:</b> tell another grown-up you trust, like a teacher.
            </li>
          </ul>
        </section>

        <section aria-labelledby="serious-title">
          <h2 id="serious-title" className="sheet-title">
            For the grown-up: if something serious comes up
          </h2>
          <p>
            Most of the time these cards lead to funny stories and small surprises. Once in a while a child uses a quiet
            moment to say something big: that someone is hurting them, that they are being bullied, that they are hurting
            themselves, or that they have thought about dying. If that happens, the game is over and this is what matters.
          </p>

          <h3>In the moment</h3>
          <ul>
            <li>Stay calm. Your face matters as much as your words. If you need a breath, take one.</li>
            <li>Listen. Let them use their own words and go at their own speed.</li>
            <li>Say “I’m glad you told me,” “I believe you,” and “This is not your fault.”</li>
            <li>
              Don’t ask lots of questions, and don’t ask “why.” Finding out exactly what happened is a job for people
              trained to do it.
            </li>
            <li>
              Don’t promise to keep it secret. Say “I can’t keep this just between us, because my job is to keep you
              safe. I’m going to talk to someone who can help, and I’ll tell you what happens.”
            </li>
            <li>Don’t confront the person they named.</li>
            <li>
              If they stop talking, let them, and say they can come back to it any time. Children sometimes take things
              back later. That is common, and it doesn’t mean it wasn’t true.
            </li>
          </ul>

          <h3>If they talk about wanting to die or hurting themselves</h3>
          <ul>
            <li>
              Take it seriously every time. It is okay to ask directly, “Are you thinking about killing yourself?”
              Crisis lines advise asking, and studies have not found that asking puts the idea in someone’s head.
            </li>
            <li>Listen without arguing or telling them they shouldn’t feel that way.</li>
            <li>Stay with them, and put medicines, weapons and anything else dangerous out of reach.</li>
            <li>Call or text a crisis line now, or emergency services if they are in danger right now.</li>
          </ul>

          <h3>Afterwards</h3>
          <ul>
            <li>Write down what they said, in their words, while you remember it.</li>
            <li>Call a helpline to talk through what to do next. You don’t need proof to ask for advice.</li>
            <li>Look after yourself too. Hearing this is hard, and you may need someone to talk to.</li>
          </ul>

          <h3>Who to call</h3>
          <ul className="help-lines">
            <li>
              <b>United States:</b> in immediate danger, <a href="tel:911">911</a>. Childhelp National Child Abuse
              Hotline, <a href="tel:18004224453">1-800-422-4453</a>. 988 Suicide &amp; Crisis Lifeline, call or text{" "}
              <a href="tel:988">988</a>.
            </li>
            <li>
              <b>United Kingdom:</b> in immediate danger, <a href="tel:999">999</a>. NSPCC Helpline for adults worried
              about a child, <a href="tel:08088005000">0808 800 5000</a>. Childline for children and young people,{" "}
              <a href="tel:08001111">0800 1111</a>.
            </li>
            <li>
              <b>Elsewhere:</b> call your local emergency number, or find a child helpline for your country at{" "}
              <a href="https://childhelplineinternational.org/members/helplines/" target="_blank" rel="noreferrer">
                Child Helpline International
              </a>
              .
            </li>
          </ul>
          <p>
            If the person hurting them is someone in your home, or you, these helplines talk with adults in exactly that
            situation.
          </p>

          <p className="sheet-small">
            This follows published advice from the{" "}
            <a href="https://learning.nspcc.org.uk/child-abuse-and-neglect/recognising-and-responding-to-abuse" target="_blank" rel="noreferrer">
              NSPCC
            </a>
            ,{" "}
            <a href="https://childhelp.org/what-to-do-if-a-child-tells-you-theyre-being-abused-a-step-by-step-guide/" target="_blank" rel="noreferrer">
              Childhelp
            </a>
            ,{" "}
            <a href="https://www.nctsn.org/sites/default/files/resources//what_if_your_child_discloses_sexual_abuse.pdf" target="_blank" rel="noreferrer">
              the National Child Traumatic Stress Network
            </a>{" "}
            and the{" "}
            <a href="https://988lifeline.org/help-someone-else/" target="_blank" rel="noreferrer">
              988 Lifeline
            </a>
            . It is general guidance, not professional advice. Pass the Acorn is a set of conversation cards, and it
            can’t see or hear what you say to each other.
          </p>
        </section>

        <div className="sheet-foot">
          <button className="btn btn-acorn" onClick={onClose}>
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
}
