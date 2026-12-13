export function renderDrawing(spec, h) {
  const {id, titleHe, subtitleHe, drawing} = spec;
  const {width, height, marks, altHe, detailsHe = [], expandHe} = drawing;
  const tags = new Set(['circle','ellipse','rect','line','path','polyline','polygon','text']);
  const attrs = new Set(('x y x1 x2 y1 y2 cx cy r rx ry width height d points transform ' +
    'fill stroke strokeWidth strokeLinecap strokeLinejoin strokeDasharray opacity fillOpacity ' +
    'textAnchor fontSize fontWeight direction letterSpacing').split(' '));
  const check = (ok) => { if (!ok) throw new Error('Invalid drawing in ' + id); };
  const words = (s) => typeof s === 'string' && s.trim().length > 0 && s.length <= 800;
  check(/^[a-z][a-z0-9-]{0,62}$/.test(id) && words(altHe) && words(titleHe) && words(subtitleHe));
  check([width,height].every(v => Number.isSafeInteger(v) && v > 0 && v <= 4096));
  check(Array.isArray(marks) && marks.length > 0 && marks.length <= 1600);
  check(Array.isArray(detailsHe) && detailsHe.every(words) && (!detailsHe.length || words(expandHe)));
  const children = marks.map(([tag, props, label], index) => {
    check(tags.has(tag) && (tag === 'text' ? words(label) : label === undefined));
    const safe = {key:index};
    for (const [attr, val] of Object.entries(props)) {
      check(attrs.has(attr) && (typeof val==='string' || Number.isFinite(val)));
      if (attr === 'stroke' || attr === 'fill') check(/^(?:#[0-9a-f]{6}|#[0-9a-f]{3}|none)$/i.test(val));
      else if (attr === 'transform') check(/^(?:(?:translate|scale|rotate|matrix)\([-., 0-9]+\) *)+$/.test(val));
      else if (attr === 'direction') check(/^(rtl|ltr)$/.test(val));
      else if (attr === 'd') check(/^[mMhHvVlLqQtTaAzZcCsSeE0-9., +\-]+$/.test(val));
      else if (attr === 'points' || attr === 'strokeDasharray') check(/^[0-9, .\-]+$/.test(val));
      else if (attr === 'strokeLinecap' || attr === 'strokeLinejoin' || attr === 'textAnchor') check(/^(?:round|bevel|miter|square|butt|middle|start|end)$/.test(val));
      else check(Number.isFinite(val));
      safe[attr] = val;
    }
    return h(tag, safe, label);
  });
  return h('figure', {className:'story-graphic authored-drawing','data-drawing':id},
    h('figcaption',null,h('div',null,h('strong',null,titleHe), h('small',null,subtitleHe))),
    h('svg',{viewBox:'0 0 '+width+' '+height, role:'img', 'aria-label':altHe, dir:'ltr',width:'100%'},...children),
    detailsHe.length ? h('details',null,h('summary',null,expandHe),...detailsHe.map((s,i)=>h('p',{key:i},s))) : null);
}
