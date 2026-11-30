import { transporCompasso, textoDoAcorde } from './transpositor.js'

const GAP_COLUNAS = 40

function montarLinhaAcordes(acordes) {
  const el = document.createElement('div')
  el.className = 'linha-acordes'
  let fim = -1
  for (const a of acordes) {
    if (!a) continue
    const txt = textoDoAcorde(a)
    let col = Number.isFinite(a.col) ? Math.max(0, a.col) : 0
    if (fim >= 0 && col <= fim + 1) col = fim + 2
    const gap = col - (fim + 1)
    if (gap > 0) el.append(document.createTextNode(' '.repeat(gap)))
    const s = document.createElement('span')
    s.className = 'acorde'
    s.textContent = txt
    el.append(s)
    fim = col + txt.length - 1
  }
  return el
}

function montarLinhaLetra(compasso) {
  const el = document.createElement('div')
  el.className = 'linha-letra'
  const texto = compasso.letra || ''
  const inline = [...(compasso.inline || [])].sort((a, b) => a.col - b.col)
  let pos = 0
  for (const e of inline) {
    const col = Number.isFinite(e.col) ? Math.max(0, e.col) : pos
    if (col > pos) {
      el.append(document.createTextNode(texto.slice(pos, col)))
      pos = col
    }
    const s = document.createElement('span')
    s.className = 'acorde'
    s.textContent = textoDoAcorde(e.acorde)
    el.append(s)
  }
  if (pos < texto.length) el.append(document.createTextNode(texto.slice(pos)))
  return el
}

function montarCompasso(c, idx) {
  const row = document.createElement('div')
  row.className = 'compasso'
  row.dataset.idx = String(idx)
  if (c.acordes && c.acordes.length) row.append(montarLinhaAcordes(c.acordes))
  if (c.letra != null) row.append(montarLinhaLetra(c))
  return row
}

export function renderShow(modelo, { tomOffset = 0, colunas = 2 } = {}) {
  const container = document.createElement('div')
  container.className = 'show-cifra'
  container.dataset.colunas = String(colunas)
  const conteudo = tomOffset === 0
    ? modelo.conteudo
    : modelo.conteudo.map((c) => (c.tipo === 'compasso' ? transporCompasso(c, tomOffset) : c))
  let destacar = false
  conteudo.forEach((item, i) => {
    if (item.tipo === 'secao') {
      if (item.tipoSecao === 'refrao') destacar = true
      else if (item.tipoSecao === 'fim') destacar = false
      return
    }
    if (item.tipo === 'espaco') {
      const g = document.createElement('div')
      g.className = 'espaco'
      g.dataset.idx = String(i)
      container.append(g)
      return
    }
    const c = montarCompasso(item, i)
    if (destacar) c.classList.add('secao-atual')
    container.append(c)
  })
  return container
}

export function ajustarFonte(cifraEl, rows, largura, colunas = 2) {
  const n = Math.max(1, Math.min(3, colunas))
  const colW = Math.max(100, n === 1 ? largura : (largura - GAP_COLUNAS * (n - 1)) / n)
  const lens = []
  for (const row of rows) {
    for (const linha of row.querySelectorAll('.linha-acordes, .linha-letra')) {
      const n = linha.textContent.length
      if (n > 0) lens.push(n)
    }
  }
  if (lens.length === 0) {
    const base = Math.min(30, Math.max(19, window.innerHeight * 0.029))
    const valor = `${base}px`
    cifraEl.style.setProperty('--show-fs', valor)
    return valor
  }
  lens.sort((a, b) => a - b)
  const p75 = lens[Math.floor(lens.length * 0.75)] || lens[lens.length - 1]
  const p80 = lens[Math.floor(lens.length * 0.8)] || lens[lens.length - 1]
  const p90 = lens[Math.floor(lens.length * 0.9)] || lens[lens.length - 1]
  const max = lens[lens.length - 1]
  let maxEfetivo = p80
  if (max <= p80 + 4) {
    maxEfetivo = max
  } else if (max <= p80 + 10) {
    maxEfetivo = Math.round((p80 + max) / 2)
  } else if (max <= p90 + 4) {
    maxEfetivo = Math.round(p80 * 1.08)
  } else {
    maxEfetivo = Math.round(Math.min(p80 * 1.16, p90 * 1.12))
  }
  if (maxEfetivo < p75) maxEfetivo = p75
  if (maxEfetivo < 36) maxEfetivo = Math.min(max, 36)
  maxEfetivo = Math.max(1, maxEfetivo)
  const probe = document.createElement('span')
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font-size:100px'
  probe.textContent = '0'.repeat(64)
  cifraEl.append(probe)
  const ratio = probe.getBoundingClientRect().width / 64 / 100 || 0.6
  probe.remove()
  const base = Math.min(30, Math.max(19, window.innerHeight * 0.029))
  const fsCalc = colW / (maxEfetivo * ratio)
  let fs = Math.min(base, fsCalc)
  if (fs < 10) fs = Math.min(base, fsCalc * 1.12)
  fs = Math.max(11, fs)
  const valor = `${fs}px`
  cifraEl.style.setProperty('--show-fs', valor)
  return valor
}

function criarPagina(altura, cols) {
  const p = document.createElement('div')
  p.className = 'pagina'
  p.style.height = `${altura}px`
  p.style.overflow = 'hidden'
  for (const col of cols) {
    const d = document.createElement('div')
    d.className = 'col'
    d.append(...col)
    p.append(d)
  }
  return p
}

export function paginarRows(rows, { altura, largura, fontSize, colunas = 2 }) {
  if (!altura || !largura) return []
  const n = Math.max(1, Math.min(3, colunas))
  const colW = Math.max(100, n === 1 ? largura : (largura - GAP_COLUNAS * (n - 1)) / n)
  const med = document.createElement('div')
  med.className = 'show-cifra'
  if (fontSize) med.style.setProperty('--show-fs', fontSize)
  med.style.position = 'fixed'
  med.style.left = '-9999px'
  med.style.top = '0'
  med.style.width = `${colW}px`
  document.body.append(med)

  function alturaLinha(row) {
    med.textContent = ''
    med.append(row)
    const h = row.offsetHeight
    med.removeChild(row)
    return h
  }

  const paginas = []
  let cols = Array.from({ length: n }, () => [])
  let hs = Array(n).fill(0)
  const novaPagina = () => {
    if (cols.some((c) => c.length)) paginas.push(criarPagina(altura, cols))
  }

  for (const row of rows) {
    const hr = alturaLinha(row)
    let colocado = false
    for (let i = 0; i < n; i++) {
      if (hs[i] + hr <= altura) {
        cols[i].push(row)
        hs[i] += hr
        colocado = true
        break
      }
    }
    if (colocado) continue
    novaPagina()
    cols = Array.from({ length: n }, () => [])
    hs = Array(n).fill(0)
    cols[0].push(row)
    hs[0] = hr
  }
  novaPagina()
  med.remove()
  return paginas
}
