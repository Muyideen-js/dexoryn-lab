// Simulated data for the landing page. Every surface using it is labelled SIMULATED.
import { CURVE, mcapAt } from "./curve";
import { rand, pick } from "./format";

const NAMES = [
  ["BLORB", "Blorb"], ["ZAPCAT", "Zap Cat"], ["GOOB", "Gooblin"], ["SKRIMP", "Skrimp"], ["WOBBL", "Wobble"],
  ["NOODL", "Noodle Inu"], ["CHONK", "Chonkers"], ["GRUBZ", "Grubz"], ["PLONK", "Plonk"], ["SNOOT", "Snoot"],
  ["FIZZ", "Fizzwater"], ["KRILL", "Krill Issue"], ["TOAD", "Toad Mode"], ["YAP", "Yapper"], ["DRIP", "Drippy"],
  ["MOGLY", "Mogly"], ["BEANZ", "Beanz"], ["GLORP", "Glorp"], ["SQUIB", "Squib"], ["PUDGE", "Pudge"],
  ["HONK", "Honk Goose"], ["ZOOP", "Zoop"], ["CRUMB", "Crumb"], ["FROGGO", "Froggo"], ["BLEEP", "Bleep"],
];
export const EMOJI = ["🐸", "🐶", "🐱", "🦐", "🍄", "👽", "🐌", "🦆", "🐙", "🧃", "🌶️", "🪐", "🦖", "🐝", "🍕", "👺"];
export const SOL_USD = 180; // display assumption for simulated numbers only

let uid = 0;
let bag = [];
const nextName = () => {
  if (!bag.length) bag = [...NAMES].sort(() => Math.random() - 0.5);
  return bag.pop();
};

export function makeToken(stage = "new") {
  const [sym, name] = nextName();
  let progress, age;
  if (stage === "grad") { progress = 100; age = rand(900, 30000); }
  else if (stage === "soon") { progress = rand(62, 97); age = rand(300, 4000); }
  else { progress = rand(0.5, 18); age = rand(1, 50); }
  const raised = (progress / 100) * CURVE.gradRaise;
  return {
    id: ++uid, sym, name, stage, progress, age,
    emoji: pick(EMOJI),
    hue: (Math.random() * 360) | 0,
    mcap: mcapAt(raised) * SOL_USD * (stage === "grad" ? rand(1.2, 6) : 1),
    holders: Math.max(1, Math.round(progress * rand(3, 9) + rand(1, 20))),
    top10: rand(8, 45),
    bundled: Math.random() < 0.18,
  };
}

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const b58 = (n) => Array.from({ length: n }, () => pick(B58)).join("");
export const fakeWallet = () => `${b58(4)}…${b58(4)}`;
