import { verifyRows } from './cases.mjs'

export function testFile(suite) {
  verifyRows(suite)
  const names = [...suite.inputs,...suite.outputs]
  const rows = suite.rows.map(r => names.map(n => r[n]==='-' ? 'x' : String(r[n]).toLowerCase()).join(' '))
  return '<circuit><version>1</version><attributes/><visualElements>' +
    element('Testcase',40,40,attr('Label',suite.id) +
    '<entry><string>Testdata</string><testData><dataString>' + [names.join(' '),...rows].join('\n') +
    '</dataString></testData></entry>') + '</visualElements><wires/></circuit>'
}

export function requirePass(id,status,stdout) {
  if (status !== 0 || stdout.trim() !== id + ': passed')
    throw Error(id + ' Digital exit=' + status + ' ' + stdout.slice(0,850))
}

function attr(key,value) {
  if (!/^[a-zA-Z0-9_]+$/.test(value)) throw Error('Invalid label ' + value)
  return '<entry><string>'+key+'</string><string>'+value+'</string></entry>'
}

function element(name,x,y,attrs='') {
  return '<visualElement><elementName>'+name+'</elementName><elementAttributes>'+attrs+
    '</elementAttributes><pos x="'+x+'" y="'+y+'"/></visualElement>'
}
