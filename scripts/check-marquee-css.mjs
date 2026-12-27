// Checks that a built stylesheet, pretty-printed or minified, carries the marquee motion: each
// declaration inside the full state selector and media that scope it.
//   node check-marquee-css.mjs <css file> [--without <property>]
// `--without` drops every declaration of a property first, as a negative control.
import { readFileSync } from 'node:fs';

import postcss from 'postcss';

const [file, flag, dropped] = process.argv.slice(2);
const root = postcss.parse(readFileSync(file, 'utf8'));
if (flag === '--without') root.walkDecls(dropped, (declaration) => declaration.remove());

const normalizeSelector = (text) =>
  text
    .replace(/\s*([>+~,])\s*/g, '$1')
    .replace(/\s+/g, ' ')
    .replace(/=(["'])(.*?)\1/g, '=$2')
    .toLowerCase();
const normalizeMedia = (text) => text.replace(/\s+/g, '').toLowerCase();

const facts = [];
root.walkDecls((declaration) => {
  const rule = declaration.parent;
  const media = [];
  let keyframes = '';
  for (let node = rule?.parent; node; node = node.parent) {
    if (node.type !== 'atrule') continue;
    if (node.name === 'media') media.push(normalizeMedia(node.params));
    if (node.name === 'keyframes') keyframes = node.params;
  }
  facts.push({
    selector: rule?.type === 'rule' ? normalizeSelector(rule.selector) : '',
    media: media.join(' '),
    keyframes,
    property: declaration.prop,
    value: declaration.value.replace(/\s+/g, ' '),
  });
});

const motion = ['screen', 'prefers-reduced-motion:no-preference'];
const forced = [...motion, '(forced-colors:none)'];
const hover = [...motion, '(hover:hover)'];
const track = ['[data-enhanced]'];
const tiles = ['[data-slot=marquee-content][data-enhanced]>'];
const fade = ['[data-fade]', ':not([data-paused])'];

// [label, media parts, selector parts, property, value pattern]
const expectations = [
  ['horizontal animation', motion, ['cesco-marquee-x', ...track], 'animation', /cesco-marquee-x/],
  ['vertical animation', motion, ['cesco-marquee-y', ...track], 'animation', /cesco-marquee-y/],
  [
    'reverse direction',
    motion,
    ['[data-direction=end]', ...track],
    'animation-direction',
    /^reverse$/,
  ],
  ['rtl sign', motion, ['[data-inline-direction=rtl]', ...track], '--cesco-marquee-sign', /^1$/],
  ['rtl anchor', motion, ['[data-inline-direction=rtl]', ...track], 'justify-content', /^right$/],
  ['ltr anchor', motion, track, 'justify-content', /^left$/],
  ['paused', motion, ['[data-paused]', ...track], 'animation-play-state', /^paused$/],
  [
    'hover pause',
    hover,
    ['[data-slot=marquee-viewport][data-enhanced][data-pause-on-hover]:hover>'],
    'animation-play-state',
    /^paused$/,
  ],
  ['horizontal fade', forced, [...fade, 'to_right'], 'mask-image', /linear-gradient/],
  ['vertical fade', forced, [...fade, 'to_bottom'], 'mask-image', /linear-gradient/],
  ['inline gap', motion, tiles, 'padding-inline-end', /--cesco-marquee-gap/],
  ['block gap', motion, tiles, 'padding-block-end', /--cesco-marquee-gap/],
  ['enhanced child display', motion, tiles, 'display', /^flex$/],
  ['track inline size', motion, track, 'inline-size', /^max-content$/],
  ['viewport containment', motion, track, 'contain', /^inline-size$/],
  ['viewport extent', motion, track, 'block-size', /--cesco-marquee-extent/],
];

const missing = expectations
  .filter(
    ([, media, selector, property, value]) =>
      !facts.some(
        (fact) =>
          fact.property === property &&
          value.test(fact.value) &&
          media.every((part) => fact.media.includes(part)) &&
          selector.every((part) => fact.selector.includes(part))
      )
  )
  .map(([label]) => label);
for (const name of ['cesco-marquee-x', 'cesco-marquee-y']) {
  if (!facts.some((fact) => fact.keyframes === name && fact.property === 'transform')) {
    missing.push(`keyframes ${name}`);
  }
}

if (missing.length > 0) {
  process.stderr.write(`missing marquee rules: ${missing.join(', ')}\n`);
  process.exit(1);
}
process.stdout.write('The built CSS carries every marquee rule.\n');
