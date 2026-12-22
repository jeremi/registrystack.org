#let payload = json(bytes(sys.inputs.data))
#let d = payload.data
#let L = payload.labels.en
#set text(font: "Libertinus Serif", size: 12pt, lang: "en")
#set page(paper: "a4", margin: 2.5cm, footer: text(size: 9pt)[#L.office])

#text(size: 20pt, weight: "bold")[#L.title]
#v(1em)
Dear #d.holder,

Your licence is active again. You can use it from the date below.
#v(1em)
#table(
  columns: (4cm, 1fr), stroke: 0.5pt + gray, inset: 8pt,
  L.reference, d.reference,
  L.holder, d.holder,
  L.status, d.status,
  L.date, d.date,
)
