export interface Tune {
  id: string
  title: string
  abc: string
  source?: string // web page it came from
  pinned?: boolean // kept at the top of the list
}

// Traditional tunes; settings from thesession.org (numbers are setting ids).
export const BUILT_IN: Tune[] = [
  {
    id: 'boil-cabbage', // 55169
    title: 'Boil Them Cabbage Down',
    abc: `X:1
T:Boil Them Cabbage Down
R:reel
M:4/4
L:1/8
Q:1/4=120
K:A
AB |: "A"c2 cc c2 cc | "D"d2 dd d2 dd | "A"c2 cc c2 cc | "E7"B2 BB B2 AB |
"A"c2 cc c2 cc | "D"d2 dd d2 dd | "A"c2 cc "E7"B2 BB | "A"A2 AA A2 :|
Ac |: "A"e2 ef e2 c2 | "D"e2 ef e2 c2 | "A"e2 ef e2 c2 | "E7"B2 Bc B2 AB |
"A"c2 cc c2 cc | "D"d2 dd d2 dd | "A"c2 cc "E7"B2 BB | "A"A2 AA A2 :|`,
  },
  {
    id: 'kerry-polka', // 39
    title: 'Kerry Polka (Egan’s)',
    abc: `X:1
T:Kerry Polka (Egan's)
R:polka
M:2/4
L:1/8
Q:1/4=110
K:D
|:fA BA|fA BA|d2 e>f|ed BA|
fA BA|fA BA|d2 e>f|ed d2:|
|:fa f>e|ed BA|d2 e>f|ed BA|
fa f>e|ed BA|d2 e>f|ed d2:|`,
  },
  {
    id: 'old-joe-clark', // 26621
    title: 'Old Joe Clark',
    abc: `X:1
T:Old Joe Clark
R:reel
M:4/4
L:1/8
Q:1/2=88
K:Amix
|:A2|e3 f g2 f2|e2 d2 c2 d2|e3 f g2 f2|e6 A2|
e3 f g2 f2|e2 d2 c2 B2|A2 c2 B2 G2|A6:|
|:E2|A3 A A2 A2|e2 d2 c4|A3 A c2 A2|B8|
A3 A A2 A2|e2 d2 c2 B2|A2 c2 B2 G2|A6:|`,
  },
  {
    id: 'swallowtail-jig', // 12677
    title: 'Swallowtail Jig',
    abc: `X:1
T:Swallowtail Jig
R:jig
M:6/8
L:1/8
Q:3/8=100
K:Edor
|:GEE BEE|GEE BAG|FDD ADD|dcd AGF|
GEE BEE|GEE B2c|dcd AGF|GEE E3:|
|:Bcd e2f|e2f edB|Bcd e2f|edB d3|
Bcd e2f|e2f edB|dcd AGF|GEE E3:|`,
  },
  {
    id: 'cripple-creek', // 49222
    title: 'Cripple Creek',
    abc: `X:1
T:Cripple Creek
R:reel
M:4/4
L:1/8
Q:1/2=80
K:A
e|"A"gaaa fecA|"D"defd "A"e2 ee|"A"Bc e2 cBAF|"E"EFAB "A"A2 ee|
"A"ga2 b afec|"D"defd "A"e2 ee|"A"Bcef ecBA|"E"EFAB "A"A3 A||
"A"Bccc BAFA|"A"BcBA F2 A2|"A"Bcec BAFD|"E"EFAB A2 AA|
"A"Bccc Bccc|"A"BcBA F2 A2|"A"Bcef ecBA|"E"EFAB A4|]`,
  },
]
