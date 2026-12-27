// Checks that a built stylesheet carries the marquee motion: declarations inside the selectors and
// media blocks that scope them, not loose substrings. Usage: node check-marquee-css.mjs <css file>
import { readFileSync } from 'node:fs';

const source = readFileSync(process.argv[2], 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** Flattens the stylesheet into leaf blocks: the chain of preludes around them and their declarations. */
function leaves(text, chain = []) {
  const found = [];
  let index = 0;
  while (index < text.length) {
    const open = text.indexOf('{', index);
    const semi = text.indexOf(';', index);
    if (open === -1) break;
    if (semi !== -1 && semi < open) {
      index = semi + 1;
      continue;
    }
    let depth = 1;
    let end = open + 1;
    while (end < text.length && depth > 0) {
      if (text[end] === '{') depth += 1;
      else if (text[end] === '}') depth -= 1;
      end += 1;
    }
    const prelude = text.slice(index, open).trim().replace(/\s+/g, ' ');
    const body = text.slice(open + 1, end - 1);
    if (body.includes('{')) {
      found.push(...leaves(body, [...chain, prelude]));
    } else {
      const declarations = body
        .split(';')
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => {
          const colon = part.indexOf(':');
          return [part.slice(0, colon).trim(), part.slice(colon + 1).trim()];
        });
      found.push({ chain: [...chain, prelude].join(' | '), declarations });
    }
    index = end;
  }
  return found;
}

const blocks = leaves(source);
const motion = /@media[^|]*screen[^|]*\(prefers-reduced-motion:\s*no-preference\)/;
const hover = /@media[^|]*\(hover:\s*hover\)/;
const forced = /@media[^|]*\(forced-colors:\s*none\)/;
const enhanced = (slot) => new RegExp(`\\[data-slot=${slot}\\]\\[data-enhanced\\]`);

// Every expectation names the scope it must sit in and the declaration it must hold.
const expectations = [
  ['horizontal track animates', [motion, /cesco-marquee-x/], 'animation', /cesco-marquee-x/],
  ['vertical track animates', [motion, /cesco-marquee-y/], 'animation', /cesco-marquee-y/],
  ['horizontal track is as wide as its content', [motion], 'inline-size', /^max-content$/],
  ['vertical track is as tall as its content', [motion], 'block-size', /^max-content$/],
  ['vertical viewport has its extent', [motion], 'block-size', /var\(--cesco-marquee-extent\)/],
  ['horizontal viewport can shrink', [motion], 'min-inline-size', /^0(px)?$/],
  ['horizontal viewport is contained', [motion], 'contain', /^inline-size$/],
  [
    'tiles keep their trailing gap on the inline axis',
    [motion, enhanced('marquee-content'), /> /],
    'padding-inline-end',
    /var\(--cesco-marquee-gap\)/,
  ],
  [
    'vertical tiles keep their trailing gap on the block axis',
    [motion, enhanced('marquee-content'), /> /],
    'padding-block-end',
    /var\(--cesco-marquee-gap\)/,
  ],
  [
    'tiles do not wrap while it moves',
    [motion, enhanced('marquee-content'), /> /],
    'flex-wrap',
    /^nowrap$/,
  ],
  ['a paused marquee stops', [motion, /\[data-paused\]/], 'animation-play-state', /^paused$/],
  [
    'hover pauses only an opted-in viewport, in hover-capable media',
    [motion, hover, enhanced('marquee-viewport'), /\[data-pause-on-hover\]:hover/, /> /],
    'animation-play-state',
    /^paused$/,
  ],
  [
    'the fade is a mask, only without forced colors and while running',
    [motion, forced, /\[data-fade\]/, /:not\(\[data-paused\]\)/],
    'mask-image',
    /linear-gradient/,
  ],
];

const keyframes = ['cesco-marquee-x', 'cesco-marquee-y'].map((name) => [
  `@keyframes ${name}`,
  new RegExp(`@keyframes ${name}`),
]);

const failures = [];
for (const [label, scopes, property, value] of expectations) {
  const found = blocks.some(
    (block) =>
      scopes.every((scope) => scope.test(block.chain)) &&
      block.declarations.some(([name, text]) => name === property && value.test(text))
  );
  if (!found) failures.push(label);
}
for (const [label, pattern] of keyframes) {
  const found = blocks.some(
    (block) =>
      pattern.test(block.chain) && block.declarations.some(([name]) => name === 'transform')
  );
  if (!found) failures.push(label);
}

if (failures.length > 0) {
  console.error(`The built CSS is missing marquee rules:\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
process.stdout.write('The built CSS carries every marquee rule.\n');
