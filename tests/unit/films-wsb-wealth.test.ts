import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { films } from '@/app/(frontend)/_films/film'
import { MIN_STAGE } from '@/app/(frontend)/_films/fit'
import { TIGHT, film } from '@/app/(frontend)/_films/wsb-wealth'
import { demoKeys } from '@/domain/demos'

const product = (n: number) => [
  `product.${n}`,
  `product.${n}.kyc`,
  `product.${n}.amount`,
  `product.${n}.metric`,
]
const shot = (n: number) => [`title.${n}`, `part.${n}`]
const marked = (keys: string[]) => Object.fromEntries(keys.map((k) => [k, `«${k}»`]))
const all = marked([
  ...[1, 2, 3, 4, 5].flatMap(shot),
  ...[1, 2, 3].flatMap(product),
  'investor',
  'answer.label',
  'answer.value',
  'invest.label',
  'invest.value',
  'report.label',
  'report.value',
  'hub',
  'layer.1',
  'layer.2',
  'layer.3',
  'ring',
])

/**
 * The frame's tag (`film.tsx`): 10 px from the bottom, 3 px padding and a 1 px
 * border above and below, 11 px mono lines at up to 1.3 line height. One line
 * on a tight stage, two otherwise; 2 px of margin on top.
 */
const tagClear = (H: number) => 10 + 8 + (H < TIGHT ? 1 : 2) * 14.3 + 2

const draw = (t: number, width: number, height = film.height(width), texts = all) =>
  renderToStaticMarkup(createElement(film.Stage, { t, playing: false, width, height, texts }))
/** The opacity of the element whose text is exactly `marker`'s wrapper. */
const shown = (html: string, key: string) => {
  const at = html.indexOf(`«${key}»`)
  if (at < 0) return false
  // the nearest enclosing style that sets an opacity
  const open = html.lastIndexOf('opacity:', at)
  const value = Number(/opacity:([\d.]+)/.exec(html.slice(open))?.[1] ?? 1)
  return value > 0.5
}

describe('film wsb-wealth', () => {
  it('is on the closed list, and a page block set to it finds the film', () => {
    expect((demoKeys as readonly string[]).includes('wsb-wealth')).toBe(true)
    expect(films['wsb-wealth']).toBe(film)
  })

  for (const width of [1200, 390]) {
    it(`ends on the whole app: three layers, the ring, every product's own figure (width=${width})`, () => {
      const html = draw(film.duration, width)
      for (const key of ['hub', 'ring', 'title.5', 'report.label'])
        expect(shown(html, key), key).toBe(true)
      // the three layers lit: three filled dots
      expect(html.match(/background:var\(--acc\)"><\/span>«layer/g)?.length).toBe(3)
      for (const n of [1, 2, 3])
        expect(shown(html, `product.${n}.metric`), `metric ${n}`).toBe(true)
    })

    it(`translates one answer into each product's own format (width=${width})`, () => {
      const html = draw(8.6, width)
      expect(shown(html, 'answer.value')).toBe(true)
      for (const n of [1, 2, 3]) expect(shown(html, `product.${n}.kyc`), `kyc ${n}`).toBe(true)
    })

    it(`draws no word without texts (width=${width})`, () => {
      for (const t of [0, 6.6, 11.6, 15.2, film.duration]) {
        const words = draw(t, width, undefined, {})
          .replace(/<[^>]*>/g, ' ')
          .split(/\s+/)
          .filter((w) => /[A-Za-z€]/.test(w))
        expect(words, `t=${t}`).toEqual([])
      }
    })
  }

  it('shows no app before the second shot, so the first shows the products asking on their own', () => {
    const html = draw(2, 1200)
    expect(/opacity:0;transform:scale\(0\.940\)[^"]*"><span[^>]*>«hub»/.test(html)).toBe(true)
  })

  it('on a short phone screen, keeps the titles and drops the longer words', () => {
    expect(film.height(375)).toBeGreaterThan(MIN_STAGE)
    const short = draw(8.6, 375, 440)
    expect(short).toContain('«title.2»')
    expect(short).not.toContain('«part.2»')
    expect(short).not.toContain('«answer.label»')
    expect(draw(8.6, 375, TIGHT)).toContain('«part.2»')
  })

  it('keeps every box inside the stage, clear of the tag, down to the smallest phone', () => {
    for (const [w, H] of [
      [1200, film.height(1200)],
      [800, film.height(800)],
      [390, film.height(390)],
      [275, MIN_STAGE],
    ] as const) {
      const html = draw(film.duration, w, H)
      for (const m of html.matchAll(
        /left:(-?[\d.]+)px;top:(-?[\d.]+)px;width:([\d.]+)px;height:([\d.]+)px/g,
      )) {
        const [x, y, bw, bh] = m.slice(1).map(Number) as [number, number, number, number]
        expect(x, `w=${w}`).toBeGreaterThanOrEqual(0)
        expect(y, `w=${w}`).toBeGreaterThanOrEqual(84)
        expect(x + bw, `w=${w}`).toBeLessThanOrEqual(w)
        expect(y + bh, `w=${w}`).toBeLessThanOrEqual(H - (w < 600 ? tagClear(H) : tagClear(0)))
      }
    }
  })

  it('says the three products are examples: a dashed slot beside them, with no word', () => {
    for (const w of [1200, 390, 275]) {
      const html = draw(film.duration, w)
      expect(html.match(/1px dashed var\(--line\)/g)?.length, `w=${w}`).toBe(1)
      expect(/dashed[^>]*>(···|⋮)<\/div>/.test(html), `w=${w}`).toBe(true)
    }
  })

  it('keeps the 360° ring clear of the cards above and below the app, down to the smallest phone', () => {
    for (const [w, H] of [
      [1200, film.height(1200)],
      [390, film.height(390)],
      [390, 440],
      [275, MIN_STAGE],
    ] as const) {
      const html = draw(film.duration, w, H)
      const e = /<ellipse cx="([\d.]+)" cy="([\d.]+)" rx="([\d.]+)" ry="([\d.]+)"/.exec(html)
      expect(e, `w=${w}`).not.toBeNull()
      const [cx, cy, rx, ry] = e!.slice(1).map(Number) as [number, number, number, number]
      const boxes = [
        ...html.matchAll(/left:(-?[\d.]+)px;top:(-?[\d.]+)px;width:([\d.]+)px;height:([\d.]+)px/g),
      ]
        .map((m) => m.slice(1).map(Number) as [number, number, number, number])
        .filter(([x, , bw]) => x < cx + rx && x + bw > cx - rx)
      const hub = boxes.find(([x, y, bw, bh]) => x < cx && x + bw > cx && y < cy && y + bh > cy)
      expect(hub, `w=${w}`).toBeDefined()
      const [, hy, , hh] = hub!
      // The ring's stroke is 2 px wide: its outer edge is 1 px past rx and ry.
      for (const [, y, , bh] of boxes) {
        if (y + bh <= hy) expect(cy - ry - 1, `above, w=${w} H=${H}`).toBeGreaterThan(y + bh)
        if (y >= hy + hh) expect(cy + ry + 1, `below, w=${w} H=${H}`).toBeLessThan(y)
      }
    }
  })
})
