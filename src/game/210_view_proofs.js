// src/view/proofs.ts
function proof(parent, id, paint2) {
  const d = cars_default[id], { body, radius: r } = d, [cowl, a, b, deck2, top3] = d.glass;
  const back = body[0][0], nose = body.at(-1)[0];
  const y = (x) => +smoothLookup(body, x, 2).toFixed(3);
  const edge3 = (x0, x1) => {
    const line5 = [];
    for (let i = 1; i <= 18; i++) {
      const x = +(x0 + (x1 - x0) * i / 18).toFixed(3);
      line5.push("L" + x + " " + y(x));
    }
    return line5.join("");
  };
  const sail2 = deck2 + (b - deck2) * (id === "miro" ? 0.21 : 0.34);
  const end2 = y(deck2), screen = y(cowl);
  const pillar = id === "leto" ? -0.37 : a - 0.49;
  const shell = "M" + back + " .27V" + y(back) + edge3(back, deck2) + "C" + sail2 + " " + (end2 + 0.065) + " " + (b - 0.172) + " " + top3 + " " + b + " " + top3 + "Q" + (a - 0.14) + " " + (top3 + 0.047) + " " + a + " " + (top3 - 0.04) + "Q" + (a + 0.126) + " " + (top3 - 0.074) + " " + cowl + " " + screen + edge3(cowl, nose) + "V.285L" + (nose - 0.151) + " .181H" + (back + 0.183) + "Z";
  const pane = "M" + (sail2 + 0.057) + " " + (end2 + 0.057) + "Q" + (b - 0.083) + " " + (top3 - 0.075) + " " + (b + 0.046) + " " + (top3 - 0.065) + "H" + (a - 0.125) + "Q" + a + " " + (top3 - 0.06) + " " + (cowl - 0.142) + " " + (screen + 0.042) + "Z";
  const wheels = d.axles.map((x) => `<g transform="translate(${x} ${r})">
  <circle r="${r + 0.036}" fill="#0d141e" stroke="#bad2e4" stroke-width=".014"/>
  <circle r="${r * 0.69}" fill="#405468" stroke="#d6e5ef" stroke-width=".035"/>
  <circle r="${r * 0.4}" fill="#bcc9cf"/><circle r=".052" fill="#243340"/>
 </g>`).join("");
  const strip2 = icon(parent, "proofCar", `<svg aria-hidden="true" viewBox="0 0 500 185" fill="none">
  <defs><linearGradient id="glaze-${id}" x1="0" y1="0" x2="0" y2="1">
   <stop stop-color="#050d17" stop-opacity=".7"/><stop offset=".32" stop-color="#071522" stop-opacity=".13"/>
   <stop offset=".52" stop-color="#fff" stop-opacity=".38"/><stop offset=".57" stop-color="#fff" stop-opacity=".06"/>
  </linearGradient></defs>
  <g transform="translate(250 172) scale(100 -100)" stroke-linejoin="round">
   <path fill="currentColor" stroke="#d9ebf7" stroke-width=".024" d="${shell}"/>
   <path fill="url(#glaze-${id})" d="${shell}"/>
   <path fill="#162939" stroke="#dbedf6" stroke-width=".018" d="${pane}"/>
   <path stroke="#081117" stroke-width=".055" d="M${pillar} ${top3 - 0.069}l.063 ${(screen + end2) * 0.5 - top3 + 0.107}"/>
   <path stroke="#d12e16" stroke-width=".084" d="M${back} ${y(back) - 0.14}h.214"/>
   <path stroke="#fff7d1" stroke-width=".068" d="M${nose} ${y(nose) - 0.061}l-.205 .062"/>
   ${wheels}
  </g></svg>`);
  strip2.style.color = paint2;
  return strip2;
}

