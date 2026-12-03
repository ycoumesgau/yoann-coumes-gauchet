'use client'

import type React from 'react'

import type { FilmModule, StageProps } from './types'

/**
 * Film 9 · the WeShareBonds wealth app, one entry point for many products.
 * An investor, the app in the middle, three products: the same answer filled
 * once and translated to each product's form, one monthly amount split across
 * them, each product's figures brought back into one view. An illustration:
 * the products are generic and the figures invented. Every word comes from
 * `texts`.
 */

const clamp01 = (x: number) => Math.max(0, Math.min(1, x))
const sstep = (x: number) => {
  const c = clamp01(x)
  return c * c * (3 - 2 * c)
}
const lerp = (a: number, b: number, u: number) => a + (b - a) * u
/** Fades in at `a`, out at `b` (no fade out when `b` is null). */
const fade = (t: number, a: number, b: number | null) =>
  sstep((t - a) / 0.35) * (b == null ? 1 : 1 - sstep((t - b) / 0.35))

const duration = 22

/** The five shots: [start, end]; the last stays on the poster. */
const shots: readonly (readonly [number, number | null])[] = [
  [0, 4],
  [4, 9],
  [9, 13.5],
  [13.5, 18],
  [18, null],
]

/** When each layer of the app lights up: sign up, subscribe, follow. */
const layerAt = [5.0, 10.0, 14.6] as const

/**
 * The share of the monthly amount each product receives, for the bar. The
 * amounts are words in `site.filmTexts` (`product.N.amount`, `invest.value`):
 * they must split the same way (400 / 1,000 / 600 of 2,000: the riskiest
 * product takes the smallest share, Yoann 2026-12-03).
 */
const shares = [0.2, 0.5, 0.3] as const
const shareFill = ['var(--acc)', 'var(--ink2)', 'var(--surf2)'] as const

const products = [1, 2, 3] as const

/** Under this stage height, a narrow layout tightens and keeps only the shot's title. */
export const TIGHT = 560

type Box = { x: number; y: number; w: number; h: number }
const mid = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })

/** Height kept free at the foot of a narrow stage for the frame's tag. */
export const tagZone = (H: number) => (H < TIGHT ? 38 : 52)

/** Where, at layout `vert`, the three actors stand. */
const layout = (w: number, H: number, vert: boolean) => {
  const pad = vert ? 16 : 28
  if (!vert) {
    const top = 150
    // Clear of the frame's tag, one line high at the foot of the stage.
    const bottom = H - 40
    const span = bottom - top
    const sideW = Math.round(w * 0.25)
    // Under the three products, a dashed slot says there are more.
    const moreH = 24
    const ch = Math.min(84, (span - 2 * 14 - 10 - moreH) / 3)
    const prodTop = top + (span - (3 * ch + 2 * 14 + 10 + moreH)) / 2
    const investor: Box = { x: pad, y: top + span / 2 - 55, w: sideW, h: 110 }
    const hubW = Math.round(w * 0.22)
    const hubH = Math.min(span - 20, 150)
    const hub: Box = { x: w / 2 - hubW / 2, y: top + span / 2 - hubH / 2, w: hubW, h: hubH }
    const prods: Box[] = products.map((_, i) => ({
      x: w - pad - sideW,
      y: prodTop + i * (ch + 14),
      w: sideW,
      h: ch,
    }))
    const more: Box = { x: w - pad - sideW, y: prodTop + 3 * ch + 2 * 14 + 10, w: sideW, h: moreH }
    return { pad, investor, hub, prods, more }
  }
  // Narrow: the investor on top, the app in the middle, the products in a row
  // at the foot; the stack is anchored to the bottom so the words keep the top.
  // A phone screen too short for the full stack: every box loses some height.
  // The frame's tag sits in the bottom-right corner, over the stage: its zone
  // is kept clear, one line of it when tight, two otherwise (wsb-funding does
  // the same with 64 px).
  const tight = H < TIGHT
  const gap = 8
  const between = tight ? 10 : 36
  // After the three products, a narrow dashed slot says there are more.
  const moreW = w < 340 ? 12 : 20
  const pw = (w - pad * 2 - gap * 3 - moreW) / 3
  const ph = tight ? 72 : 96
  const prodY = H - tagZone(H) - ph
  const hubH = tight ? 96 : 132
  const iH = tight ? 50 : 76
  const hub: Box = { x: pad + 24, y: prodY - between - hubH, w: w - pad * 2 - 48, h: hubH }
  const investor: Box = { x: pad, y: hub.y - between - iH, w: w - pad * 2, h: iH }
  const prods: Box[] = products.map((_, i) => ({
    x: pad + i * (pw + gap),
    y: prodY,
    w: pw,
    h: ph,
  }))
  const more: Box = { x: pad + 3 * (pw + gap), y: prodY, w: moreW, h: ph }
  return { pad, investor, hub, prods, more }
}

/** A point travelling a polyline, `u` from 0 to 1. */
const along = (pts: readonly { x: number; y: number }[], u: number) => {
  const segs = pts.length - 1
  const s = Math.min(segs - 1, Math.floor(clamp01(u) * segs))
  const k = clamp01(u) * segs - s
  return { x: lerp(pts[s]!.x, pts[s + 1]!.x, k), y: lerp(pts[s]!.y, pts[s + 1]!.y, k) }
}

function Stage({ t: rawT, width: w, height: H, texts }: StageProps): React.ReactNode {
  const t = Math.max(0, Math.min(rawT, duration))
  const vert = w < 600
  const { pad, investor, hub, prods, more } = layout(w, H, vert)
  const iM = mid(investor)
  const hM = mid(hub)
  // Edges where the lines meet each box.
  const iOut = vert
    ? { x: iM.x, y: investor.y + investor.h }
    : { x: investor.x + investor.w, y: iM.y }
  const hIn = vert ? { x: hM.x, y: hub.y } : { x: hub.x, y: hM.y }
  const hOut = vert ? { x: hM.x, y: hub.y + hub.h } : { x: hub.x + hub.w, y: hM.y }
  const pIn = prods.map((p) => (vert ? { x: mid(p).x, y: p.y } : { x: p.x, y: mid(p).y }))

  const direct = 1 - sstep((t - 4.0) / 0.5)
  const viaHub = sstep((t - 4.3) / 0.6)
  const hubIn = sstep((t - 4.2) / 0.6)
  const final = sstep((t - 18.2) / 0.6)

  const curve = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    if (vert) {
      const my = (a.y + b.y) / 2
      return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} C${a.x.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`
    }
    const mx = (a.x + b.x) / 2
    return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} C${mx.toFixed(1)} ${a.y.toFixed(1)} ${mx.toFixed(1)} ${b.y.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`
  }

  const chip: React.CSSProperties = {
    position: 'absolute',
    fontFamily: 'var(--mono)',
    fontSize: vert ? '11px' : '12px',
    lineHeight: '16px',
    whiteSpace: 'nowrap',
    padding: '3px 8px',
    borderRadius: '3px',
    transform: 'translate(-50%, -50%)',
    border: '1px solid var(--acc)',
    background: 'var(--acc-soft)',
    color: 'var(--ink)',
  }

  // The travelling chips: [text, path, start, length].
  type Flight = {
    key: string
    text: string | undefined
    pts: { x: number; y: number }[]
    a: number
    d: number
  }
  const flights: Flight[] = []
  // Shot 2: the answer goes to the app once, then on to each product.
  flights.push({ key: 'kyc-in', text: texts['answer.value'], pts: [iOut, hIn], a: 5.2, d: 0.9 })
  prods.forEach((_, i) =>
    flights.push({
      key: `kyc-${i}`,
      text: texts['answer.value'],
      pts: [hOut, pIn[i]!],
      a: 6.3 + i * 0.3,
      d: 0.9,
    }),
  )
  // Shot 3: one amount in, split out.
  flights.push({ key: 'sub-in', text: texts['invest.value'], pts: [iOut, hIn], a: 10.2, d: 0.9 })
  prods.forEach((_, i) =>
    flights.push({
      key: `sub-${i}`,
      text: texts[`product.${i + 1}.amount`],
      pts: [hOut, pIn[i]!],
      a: 11.3 + i * 0.3,
      d: 0.9,
    }),
  )
  // Shot 4: each product's own figure comes back through the app.
  prods.forEach((_, i) =>
    flights.push({
      key: `rep-${i}`,
      text: texts[`product.${i + 1}.metric`],
      pts: [pIn[i]!, hOut],
      a: 14.6 + i * 0.3,
      d: 0.9,
    }),
  )
  flights.push({ key: 'rep-out', text: texts['report.value'], pts: [hIn, iOut], a: 15.9, d: 0.9 })

  // What each product card shows, shot by shot.
  const slot = (i: number): { text: string | undefined; o: number; strong: boolean }[] => [
    { text: undefined, o: fade(t, 0.3, 4.3), strong: false }, // the repeated questions
    { text: texts[`product.${i + 1}.kyc`], o: fade(t, 7.2 + i * 0.3, 9.6), strong: true },
    { text: texts[`product.${i + 1}.amount`], o: fade(t, 12.2 + i * 0.3, 14.4), strong: true },
    { text: texts[`product.${i + 1}.metric`], o: fade(t, 14.5 + i * 0.3, null), strong: false },
  ]

  // The 360° ring around the app: an arc turning while the story runs, whole at the end.
  // Tight, the boxes stand 10 px apart: the ring (5 px out, 2 px stroke) stays inside that gap.
  const rx = hub.w / 2 + (vert ? 14 : 26)
  const ry = hub.h / 2 + (vert && H < TIGHT ? 5 : vert ? 14 : 26)
  const perimeter = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)))
  const dash = perimeter * (0.25 + 0.75 * final)
  const smallCaps: React.CSSProperties = {
    fontFamily: 'var(--mono)',
    fontSize: '10.5px',
    lineHeight: '14px',
    letterSpacing: '.06em',
    textTransform: 'uppercase',
    color: 'var(--mut)',
  }
  const card = (b: Box, extra: React.CSSProperties = {}): React.CSSProperties => ({
    position: 'absolute',
    left: `${b.x.toFixed(0)}px`,
    top: `${b.y.toFixed(0)}px`,
    width: `${b.w.toFixed(0)}px`,
    height: `${b.h.toFixed(0)}px`,
    boxSizing: 'border-box',
    background: 'var(--surf)',
    border: '1px solid var(--line)',
    borderRadius: '4px',
    padding: vert ? '8px 10px' : '12px 14px',
    overflow: 'hidden',
    ...extra,
  })
  const layer = (n: number) => sstep((t - layerAt[n - 1]!) / 0.4)
  // Narrow and short, the shot's words keep only their title.
  const tight = vert && H < TIGHT
  const showPart = !tight
  // The smallest phones: the product cards are under 90 px wide.
  const small = vert && prods[0]!.w < 90

  const stack = (children: React.ReactNode, o: number, key: string) => (
    <div
      key={key}
      style={{
        position: 'absolute',
        inset: vert ? '22px 8px 6px 10px' : '30px 14px 10px 14px',
        opacity: o,
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
      }}
    >
      {children}
    </div>
  )

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <svg
        width={w}
        height={H}
        aria-hidden="true"
        style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}
      >
        {/* Shot 1: every product asks on its own. */}
        {prods.map((_, i) => (
          <path
            key={`d${i}`}
            d={curve(iOut, pIn[i]!)}
            style={{
              fill: 'none',
              stroke: 'var(--mut)',
              strokeWidth: 1,
              strokeDasharray: '4 4',
              opacity: direct * sstep((t - 0.4 - i * 0.2) / 0.3),
            }}
          />
        ))}
        {/* Then everything passes through the app. */}
        <path
          d={curve(iOut, hIn)}
          style={{ fill: 'none', stroke: 'var(--ink2)', strokeWidth: 1.5, opacity: viaHub }}
        />
        {prods.map((_, i) => (
          <path
            key={`h${i}`}
            d={curve(hOut, pIn[i]!)}
            style={{ fill: 'none', stroke: 'var(--ink2)', strokeWidth: 1.5, opacity: viaHub }}
          />
        ))}
        <ellipse
          cx={hM.x}
          cy={hM.y}
          rx={rx}
          ry={ry}
          style={{
            fill: 'none',
            stroke: 'var(--acc)',
            strokeWidth: 2,
            strokeDasharray: `${dash.toFixed(1)} ${(perimeter - dash).toFixed(1)}`,
            strokeDashoffset: (-t * 40).toFixed(1),
            opacity: hubIn,
          }}
        />
      </svg>

      {texts['ring'] ? (
        <div
          style={{
            position: 'absolute',
            // Wide, on the ring; narrow, the ring hugs the app, so in its free lower corner.
            left: `${(vert ? hub.x + hub.w - 10 : hM.x).toFixed(0)}px`,
            top: `${(vert ? hub.y + hub.h - 26 : hM.y - ry).toFixed(0)}px`,
            transform: vert ? 'translateX(-100%)' : 'translate(-50%, -50%)',
            zIndex: 1,
            fontFamily: 'var(--mono)',
            fontSize: '11px',
            lineHeight: '15px',
            padding: '1px 6px',
            borderRadius: '3px',
            background: 'var(--acc)',
            color: 'var(--on-acc, #141414)',
            opacity: final,
          }}
        >
          {texts['ring']}
        </div>
      ) : null}

      {/* The investor */}
      <div style={card(investor)}>
        <span
          style={{
            ...smallCaps,
            position: 'absolute',
            left: vert ? '10px' : '14px',
            top: vert ? '7px' : '10px',
          }}
        >
          {texts['investor']}
        </span>
        {stack(
          <span
            aria-hidden="true"
            style={{ fontFamily: 'var(--mono)', fontSize: '15px', color: 'var(--mut)' }}
          >
            ? ? ?
          </span>,
          fade(t, 0.3, 4.3),
          'q',
        )}
        {stack(
          <>
            {tight ? null : (
              <span style={{ fontSize: '12px', color: 'var(--ink2)' }}>
                {texts['answer.label']}
              </span>
            )}
            <span
              style={{
                fontFamily: 'var(--serif)',
                fontSize: vert ? '20px' : '24px',
                color: 'var(--ink)',
              }}
            >
              {texts['answer.value']}
            </span>
          </>,
          fade(t, 4.6, 9.6),
          'a',
        )}
        {stack(
          <>
            {tight ? null : (
              <span style={{ fontSize: '12px', color: 'var(--ink2)' }}>
                {texts['invest.label']}
              </span>
            )}
            <span
              style={{
                fontFamily: 'var(--serif)',
                fontSize: vert ? '20px' : '24px',
                color: 'var(--ink)',
              }}
            >
              {texts['invest.value']}
            </span>
          </>,
          fade(t, 9.8, 14.4),
          'i',
        )}
        {stack(
          <>
            <span style={{ fontSize: '12px', color: 'var(--ink2)' }}>{texts['report.label']}</span>
            <span
              style={{
                display: 'flex',
                height: '10px',
                borderRadius: '2px',
                overflow: 'hidden',
                marginTop: '6px',
              }}
            >
              {shares.map((s, i) => (
                <span
                  key={i}
                  style={{
                    width: `${(s * 100 * sstep((t - 15.6 - i * 0.3) / 0.5)).toFixed(1)}%`,
                    background: shareFill[i],
                  }}
                />
              ))}
            </span>
          </>,
          fade(t, 14.7, null),
          'r',
        )}
      </div>

      {/* The app */}
      <div
        style={card(hub, {
          opacity: hubIn,
          transform: `scale(${(0.94 + 0.06 * hubIn).toFixed(3)})`,
          border: '1px solid var(--ink)',
          borderTop: '2px solid var(--ink)',
          display: 'flex',
          flexDirection: 'column',
          gap: tight ? '3px' : vert ? '6px' : '10px',
        })}
      >
        <span
          style={{
            fontFamily: 'var(--serif)',
            fontSize: vert ? '18px' : '21px',
            lineHeight: 1.15,
            color: 'var(--ink)',
          }}
        >
          {texts['hub']}
        </span>
        {([1, 2, 3] as const).map((n) => {
          const on = layer(n)
          return texts[`layer.${n}`] ? (
            <span
              key={n}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: vert ? '12.5px' : '13.5px',
                lineHeight: '18px',
                color: on > 0.5 ? 'var(--ink)' : 'var(--mut)',
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: '9px',
                  height: '9px',
                  borderRadius: '50%',
                  flex: 'none',
                  border: '1.5px solid var(--acc)',
                  background: on > 0.5 ? 'var(--acc)' : 'transparent',
                }}
              />
              {texts[`layer.${n}`]}
            </span>
          ) : null
        })}
      </div>

      {/* The products */}
      {prods.map((p, i) => (
        <div key={i} style={card(p)}>
          <span
            style={{
              position: 'absolute',
              left: vert ? '10px' : '14px',
              top: vert ? '7px' : '10px',
              fontSize: small ? '11px' : vert ? '12px' : '13.5px',
              lineHeight: small ? '14px' : '16px',
              right: vert ? '6px' : '14px',
              overflowWrap: 'break-word',
              fontWeight: 600,
              color: 'var(--ink)',
            }}
          >
            {texts[`product.${i + 1}`]}
          </span>
          {slot(i).map((s, k) =>
            stack(
              k === 0 ? (
                <span
                  aria-hidden="true"
                  style={{ fontFamily: 'var(--mono)', fontSize: '13px', color: 'var(--mut)' }}
                >
                  ? ? ?
                </span>
              ) : s.text ? (
                <span
                  style={{
                    fontFamily: s.strong ? 'var(--serif)' : 'var(--mono)',
                    fontSize: s.strong
                      ? small
                        ? '14px'
                        : vert
                          ? '16px'
                          : '20px'
                      : vert
                        ? '11px'
                        : '12.5px',
                    color: s.strong ? 'var(--ink)' : 'var(--ink2)',
                    marginTop: vert ? '18px' : '4px',
                  }}
                >
                  {s.text}
                </span>
              ) : null,
              s.o,
              `s${k}`,
            ),
          )}
        </div>
      ))}

      {/* Other products: these three are examples among many */}
      <div
        aria-hidden="true"
        style={card(more, {
          border: '1px dashed var(--line)',
          background: 'transparent',
          padding: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'var(--mono)',
          fontSize: vert ? '14px' : '20px',
          lineHeight: 1,
          letterSpacing: '.15em',
          color: 'var(--mut)',
        })}
      >
        {vert ? '⋮' : '···'}
      </div>

      {/* The travelling chips */}
      {flights.map(({ key, text, pts, a, d }) => {
        if (!text) return null
        const u = (t - a) / d
        if (u <= 0 || u >= 1.15) return null
        const p = along(pts, sstep(u))
        return (
          <div
            key={key}
            style={{
              ...chip,
              left: `${p.x.toFixed(0)}px`,
              top: `${p.y.toFixed(0)}px`,
              opacity: (1 - sstep((u - 0.95) / 0.2)).toFixed(3),
            }}
          >
            {text}
          </div>
        )
      })}

      {/* The shot's words */}
      {shots.map(([a, b], i) => {
        const title = texts[`title.${i + 1}`]
        const part = showPart ? texts[`part.${i + 1}`] : undefined
        if (!title && !part) return null
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `${pad}px`,
              right: `${pad}px`,
              top: `${vert ? 18 : 22}px`,
              display: 'flex',
              flexDirection: 'column',
              gap: vert ? '8px' : '8px',
              opacity: fade(t, a + 0.05, b == null ? null : b - 0.3),
              transform: `translateY(${((1 - sstep((t - a) / 0.35)) * 6).toFixed(1)}px)`,
            }}
          >
            {title ? (
              <span
                style={{
                  fontFamily: 'var(--serif)',
                  fontSize: vert ? '23px' : '30px',
                  lineHeight: vert ? '29px' : '36px',
                  color: 'var(--ink)',
                  textWrap: 'balance',
                }}
              >
                {title}
              </span>
            ) : null}
            {part ? (
              <span
                style={{
                  fontSize: vert ? '15px' : '16px',
                  lineHeight: vert ? '21px' : '22px',
                  color: 'var(--ink2)',
                  maxWidth: '44em',
                  textWrap: 'pretty',
                }}
              >
                {part}
              </span>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

const height = (width: number) => Math.round(width < 600 ? width * 1.5 : Math.max(470, width * 0.5))

export const film: FilmModule = {
  duration,
  plans: [
    [0, 4],
    [4, 5],
    [9, 4.5],
    [13.5, 4.5],
    [18, 4],
  ],
  height,
  Stage,
}
