import { readdirSync, readFileSync, writeFileSync } from 'fs';
const name = readdirSync('/input')[0];
const rows = JSON.parse(readFileSync('/input/' + name, 'utf8'));
const colNames = [];
const colByName = Object.create(null);
const idxs = [];
const cells = [];
const starts = new Int32Array(rows.length + 1);
const quoteRe = /[",\n\r]/;
function quoted(s) {
  return quoteRe.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function assignCol(child) {
  let c = colByName[child.name];
  if (c === undefined) {
    c = colNames.length;
    colByName[child.name] = c;
    colNames.push(child.name);
  }
  child.col = c;
}
const root = { name: '', col: -1, kids: Object.create(null) };
function walk(obj, node) {
  const kids = node.kids;
  for (const key in obj) {
    let child = kids[key];
    if (child === undefined) {
      child = kids[key] = {
        name: node.name ? node.name + '.' + key : key,
        col: -1,
        kids: Object.create(null),
      };
    }
    const v = obj[key];
    if (v !== null && typeof v === 'object') {
      if (Array.isArray(v)) {
        if (child.col < 0) assignCol(child);
        idxs.push(child.col);
        cells.push(quoted(JSON.stringify(v)));
      } else {
        walk(v, child);
      }
    } else {
      if (child.col < 0) assignCol(child);
      idxs.push(child.col);
      cells.push(
        v === null ? '' :
        typeof v === 'string' ? quoted(v) :
        typeof v === 'boolean' ? (v ? 'true' : 'false') :
        '' + v
      );
    }
  }
}
for (let i = 0; i < rows.length; i++) {
  starts[i] = idxs.length;
  walk(rows[i], root);
}
starts[rows.length] = idxs.length;
const nCols = colNames.length;
const sorted = colNames.slice().sort();
const pos = new Int32Array(nCols);
const header = new Array(nCols);
for (let i = 0; i < nCols; i++) {
  pos[colByName[sorted[i]]] = i;
  header[i] = quoted(sorted[i]);
}
const parts = [header.join(','), '\n'];
if (rows.length && nCols > 4 * (idxs.length / rows.length)) {
  const tmp = [];
  for (let r = 0; r < rows.length; r++) {
    tmp.length = 0;
    for (let e = starts[r], end = starts[r + 1]; e < end; e++) {
      tmp.push(pos[idxs[e]] * 1048576 + e);
    }
    tmp.sort((a, b) => a - b);
    let fields = 0;
    let s = '';
    for (const t of tmp) {
      const p = (t / 1048576) | 0;
      s += ','.repeat(p - fields + (fields ? 1 : 0)) + cells[t % 1048576];
      fields = p + 1;
    }
    s += ','.repeat(Math.max(nCols - fields - (fields ? 0 : 1), 0)) + '\n';
    parts.push(s);
  }
} else {
  const line = new Array(nCols);
  for (let r = 0; r < rows.length; r++) {
    line.fill('');
    for (let e = starts[r], end = starts[r + 1]; e < end; e++) {
      line[pos[idxs[e]]] = cells[e];
    }
    parts.push(line.join(','), '\n');
  }
}
writeFileSync('/output/' + name.slice(0, -2) + 'out', parts.join(''));
