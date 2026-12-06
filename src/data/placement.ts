import type { CEFR, MCQuestion } from "@/types";

export interface PlacementQuestion extends MCQuestion {
  level: CEFR;
  tag: string; // grammar lesson id (or "vocab")
}

/** Optional placement test: 8 A1, 10 A2, 6 B1 items. Each item links to a lesson for gap reporting. */
export const PLACEMENT: PlacementQuestion[] = [
  { level: "A1", tag: "a1-articles", q: "___ studenti sono in biblioteca.", options: ["I", "Gli", "Le", "Lo"], answer: 1, explanation: "«studenti» empieza por s + consonante → gli." },
  { level: "A1", tag: "a1-gender-number", q: "Il plurale di «la città» è…", options: ["le citte", "le città", "le cittàs", "i città"], answer: 1, explanation: "Las palabras acentuadas son invariables." },
  { level: "A1", tag: "a1-present", q: "Tu ___ l'italiano molto bene.", options: ["capi", "capisci", "capisce", "capite"], answer: 1, explanation: "capire es un verbo en -isc-: capisci." },
  { level: "A1", tag: "a1-essere-avere", q: "Mia sorella ___ venticinque anni.", options: ["è", "ha", "sta", "fa"], answer: 1, explanation: "La edad se expresa con avere." },
  { level: "A1", tag: "a1-prepositions", q: "Abito ___ Milano da due anni.", options: ["in", "a", "da", "di"], answer: 1, explanation: "Con ciudades se usa «a»." },
  { level: "A1", tag: "a1-adjectives", q: "___ padre lavora in banca.", options: ["Il mio", "Mio", "La mia", "Mia"], answer: 1, explanation: "Familiar en singular sin artículo: mio padre." },
  { level: "A1", tag: "a1-pronouns", q: "Vieni al cinema con ___?", options: ["io", "me", "mi", "mio"], answer: 1, explanation: "Tras preposición: me." },
  { level: "A1", tag: "a1-sentence", q: "Non ho ___ fame.", options: ["niente", "nessuna", "mai", "più"], answer: 1, explanation: "«nessuna» concuerda con «fame» (femenino)." },
  { level: "A2", tag: "a2-passato-prossimo", q: "Ieri Laura ___ al cinema.", options: ["ha andato", "è andata", "è andato", "andava"], answer: 1, explanation: "andare → essere; femenino: andata." },
  { level: "A2", tag: "a2-imperfetto", q: "Da bambino ___ sempre con mio nonno.", options: ["ho giocato", "giocavo", "gioco", "giocherò"], answer: 1, explanation: "Hábito en el pasado → imperfetto." },
  { level: "A2", tag: "a2-pp-vs-imperfetto", q: "Mentre ___, è suonato il telefono.", options: ["ho cucinato", "cucinavo", "cucino", "cucinerò"], answer: 1, explanation: "Acción en curso interrumpida → imperfetto." },
  { level: "A2", tag: "a2-reflexive", q: "Stamattina noi ___ tardi.", options: ["abbiamo svegliato", "ci siamo svegliati", "siamo svegliati", "ci abbiamo svegliato"], answer: 1, explanation: "Reflexivo → essere + concordancia." },
  { level: "A2", tag: "a2-modals", q: "Mio figlio ha quattro anni e ___ già nuotare.", options: ["può", "sa", "deve", "vuole"], answer: 1, explanation: "Habilidad aprendida → sapere." },
  { level: "A2", tag: "a2-direct-pronouns", q: "Le chiavi? Le ho ___ sul tavolo.", options: ["lasciato", "lasciata", "lasciate", "lasciati"], answer: 2, explanation: "Concordancia con «le»: lasciate." },
  { level: "A2", tag: "a2-indirect-pronouns", q: "A Marco ___ piacciono i film italiani.", options: ["le", "gli", "lo", "li"], answer: 1, explanation: "A él → gli." },
  { level: "A2", tag: "a2-articulated-prepositions", q: "Il libro è ___ zaino.", options: ["nel", "nello", "nella", "negli"], answer: 1, explanation: "in + lo = nello." },
  { level: "A2", tag: "a2-comparatives", q: "Roma è più grande ___ Firenze.", options: ["che", "di", "come", "del"], answer: 1, explanation: "Delante de nombre propio → di." },
  { level: "A2", tag: "a2-future", q: "L'anno prossimo ___ in Giappone.", options: ["andrò", "anderò", "vado andato", "andavo"], answer: 0, explanation: "Futuro irregular: andrò." },
  { level: "B1", tag: "b1-conditional", q: "Al tuo posto, io ___ con lui.", options: ["parlerò", "parlerei", "parlo", "parlassi"], answer: 1, explanation: "Consejo/hipótesis → condicional." },
  { level: "B1", tag: "b1-relatives", q: "È la ragazza ___ ti ho parlato.", options: ["che", "di cui", "cui", "la quale"], answer: 1, explanation: "parlare di → di cui." },
  { level: "B1", tag: "b1-subjunctive-intro", q: "Penso che Luca ___ ragione.", options: ["ha", "abbia", "avrà", "aveva"], answer: 1, explanation: "Opinión → congiuntivo: abbia." },
  { level: "B1", tag: "b1-combined-pronouns", q: "Hai dato il regalo a Sara? Sì, ___ ho dato ieri.", options: ["le lo", "glielo", "gliela", "lo le"], answer: 1, explanation: "le + lo = glielo." },
  { level: "B1", tag: "b1-passive", q: "In questo negozio ___ libri usati.", options: ["si vende", "si vendono", "vendono si", "è venduto"], answer: 1, explanation: "si passivante + plural: si vendono." },
  { level: "B1", tag: "b1-complex-sentences", q: "Dopo ___ cena, siamo usciti.", options: ["aver fatto", "avere facendo", "essere fatto", "facendo"], answer: 0, explanation: "dopo aver + participio." },
];

/** Estimates a CEFR level: a level is "passed" with ≥ 70% of its items correct. */
export function scorePlacement(answers: number[]): { level: CEFR; byLevel: Record<string, { correct: number; total: number }>; gaps: string[] } {
  const byLevel: Record<string, { correct: number; total: number }> = {};
  const gaps: string[] = [];
  PLACEMENT.forEach((q, i) => {
    const b = (byLevel[q.level] ??= { correct: 0, total: 0 });
    b.total++;
    if (answers[i] === q.answer) b.correct++;
    else gaps.push(q.tag);
  });
  const pass = (l: CEFR) => !!byLevel[l] && byLevel[l].correct / byLevel[l].total >= 0.7;
  let level: CEFR = "A1";
  if (pass("A1")) level = "A2";
  if (pass("A1") && pass("A2")) level = "B1";
  if (pass("A1") && pass("A2") && pass("B1")) level = "B2";
  return { level, byLevel, gaps };
}
