import { RichText } from '@payloadcms/richtext-lexical/react'
import Image from 'next/image'
import type React from 'react'

import { isDemoKey } from '@/domain/demos'
import { spotifyEmbedUrl, videoEmbedUrl, type VideoPlatform } from '@/domain/embeds'
import { isOutboundUrl } from '@/domain/links'
import { pagePath } from '@/domain/locale-routing'
import type { Locale } from '@/domain/locales'
import type { Media, Page, Project, SectionBlock, Site } from '@/payload-types'

import { Film, type FilmTexts } from '../_films/film'
import { WsbCurveThumb } from '../_films/wsb-funding'
import { Embed } from './embed'
import { Luma } from './luma'
import { Screens, type Screen } from './screens'
import { Shorts } from './shorts'

/**
 * Each block of a page as semantic HTML in the site's look (identity 1a). Text
 * comes from Payload; a relation the visitor may not read (unpublished,
 * trashed) arrives as a bare id and is left out.
 */

export type PageBlock = NonNullable<Page['layout']>[number]
export type FrameLabels = NonNullable<Site['labels']>

/** The words of every film in this language, grouped by film. */
export const filmTextsByFilm = (
  entries: Site['filmTexts'],
): Readonly<Partial<Record<string, FilmTexts>>> => {
  const byFilm: Record<string, Record<string, string>> = {}
  for (const entry of entries ?? []) {
    if (!entry.text) continue
    ;(byFilm[entry.film] ??= {})[entry.key] = entry.text
  }
  return byFilm
}

const providerNames: Record<VideoPlatform, string> = {
  youtube: 'YouTube',
  tiktok: 'TikTok',
  instagram: 'Instagram',
}

type ReadableImage = Media & {
  url: string
  alt: string
  width: number
  height: number
}

/**
 * An image the visitor may see, with its text alternative in this language
 * (`alt` is localized and the site reads without fallback). Anything else, an
 * unreadable relation, a video, a PDF, is left out.
 */
export const readableImage = (value: number | Media | null | undefined): ReadableImage | null =>
  typeof value === 'object' &&
  value !== null &&
  value.url &&
  value.alt &&
  value.width &&
  value.height &&
  value.mimeType?.startsWith('image/')
    ? (value as ReadableImage)
    : null

/** A file the visitor may download (the CV): readable, with a URL. */
const readableFile = (
  value: number | Media | null | undefined,
): (Media & { url: string }) | null =>
  typeof value === 'object' && value !== null && value.url
    ? (value as Media & { url: string })
    : null

/** An image from the media library, served by Payload (`/api/media/file/…`) and resized by Next. */
function MediaImage({
  media,
  sizes,
  priority,
}: {
  media: ReadableImage
  sizes: string
  priority?: boolean
}) {
  return (
    <Image
      src={media.url}
      alt={media.alt}
      width={media.width}
      height={media.height}
      sizes={sizes}
      preload={priority ?? false}
    />
  )
}

type Link = {
  label?: string | null
  page?: number | Page | null
  url?: string | null
}

/**
 * Where a link goes: a page of this site in the reader's language, or a full
 * URL. A page the reader may not see (a bare id) and an empty link go nowhere.
 */
export const linkHref = (locale: Locale, link: Link | null | undefined): string | null => {
  if (!link) return null
  if (typeof link.page === 'object' && link.page?.slug) return pagePath(locale, link.page.slug)
  if (link.url && isOutboundUrl(link.url)) return link.url
  return null
}

const isWeb = (href: string) => /^https?:\/\//i.test(href)

/** A column's card, as chosen in Payload; no card when unset or unknown. */
export const columnCard = (card: string | null | undefined): 'plain' | 'accent' | undefined =>
  card === 'plain' || card === 'accent' ? card : undefined

/** The space after a fact's bold lead, none when the text goes on with punctuation (« Phillimore, … »). */
export const leadSpace = (body: string | null | undefined): string =>
  body && /^[,.;:)]/.test(body) ? '' : ' '

/** A timeline cell's share of the row on a wide screen: Payload's span, 1 when unset or out of range. */
export const timelineSpan = (span: number | null | undefined): number =>
  typeof span === 'number' && Number.isFinite(span) && span >= 1 && span <= 12 ? span : 1

function ArrowLink({
  locale,
  link,
  className = 'more',
}: {
  locale: Locale
  link: Link | null | undefined
  className?: string
}) {
  const href = linkHref(locale, link)
  if (!href || !link?.label) return null
  return (
    <a
      className={className}
      href={href}
      target={isWeb(href) ? '_blank' : undefined}
      rel={isWeb(href) ? 'noopener' : undefined}
    >
      {isWeb(href) ? `↗ ${link.label}` : `→ ${link.label}`}
    </a>
  )
}

function Heading({ text, mark = true }: { text?: string | null | undefined; mark?: boolean }) {
  if (!text) return null
  return (
    <h2 className="h2">
      {mark ? <span className="h-mark" aria-hidden="true" /> : null}
      {text}
    </h2>
  )
}

const screenOf = (
  value: number | Media | null | undefined,
  caption?: string | null,
  tag?: string | null,
): Screen | null => {
  const image = readableImage(value)
  return image
    ? {
        src: image.url,
        alt: image.alt,
        width: image.width,
        height: image.height,
        caption: caption ?? null,
        tag: tag ?? null,
      }
    : null
}

/** The page's `<h1>`: the hero's headline when the page opens on a hero, else its title. */
export const opensOnHero = (layout: Page['layout']): boolean => layout?.[0]?.blockType === 'hero'

export function PageTitle({ page }: { page: Pick<Page, 'title' | 'layout'> }) {
  return opensOnHero(page.layout) ? null : (
    <header className="block hero">
      <h1 className="h1">{page.title}</h1>
    </header>
  )
}

/**
 * A numbered section opens a step (the method); the blocks after it sit in its
 * column until the next section with a heading, or the end of the steps.
 */
export const stepFlags = (blocks: readonly PageBlock[]): ('step' | 'in-step' | null)[] => {
  let open = false
  return blocks.map((block) => {
    if (block.blockType === 'section' && block.number) {
      open = true
      return 'step'
    }
    if (!open) return null
    const closes =
      block.blockType === 'hero' ||
      block.blockType === 'nextLinks' ||
      (block.blockType === 'section' && Boolean(block.heading))
    if (closes) {
      open = false
      return null
    }
    return 'in-step'
  })
}

/**
 * A step's « The details » close the step, after the blocks in its column (the
 * figures, the checklist), as in the prototype. Maps the last block of the
 * step to the section whose details it carries. A block that renders nothing
 * (a gallery whose images are all trashed) is skipped, so the details never
 * vanish with it.
 */
export const deferredDetails = (
  blocks: readonly PageBlock[],
  renders: (index: number) => boolean = () => true,
): Map<number, number> => {
  const flags = stepFlags(blocks)
  const moves = new Map<number, number>()
  blocks.forEach((block, i) => {
    if (flags[i] !== 'step' || block.blockType !== 'section') return
    if (!block.details || !block.detailsLabel) return
    let last = i
    for (let next = i + 1; flags[next] === 'in-step'; next += 1) {
      if (renders(next)) last = next
    }
    if (last > i) moves.set(last, i)
  })
  return moves
}

/**
 * Two films in a row, neither with a heading nor inside a step, sit side by
 * side (prototype L285-288). Maps the first of each pair to the second.
 */
export const filmPairs = (blocks: readonly PageBlock[]): Map<number, number> => {
  const flags = stepFlags(blocks)
  const alone = (i: number) => {
    const block = blocks[i]
    return (
      block?.blockType === 'demo' && isDemoKey(block.demo) && !block.heading && flags[i] === null
    )
  }
  const pairs = new Map<number, number>()
  for (let i = 0; i < blocks.length - 1; i += 1) {
    if (alone(i) && alone(i + 1)) {
      pairs.set(i, i + 1)
      i += 1
    }
  }
  return pairs
}

type SpotifyBlock = Extract<PageBlock, { blockType: 'spotify' }>

/**
 * A Spotify player right after the shorts, with no heading or intro of its
 * own, sits under the strip in the shorts' side column (prototype L380-383).
 * Only shorts outside a step that show a video host it; otherwise the player
 * stays on its own. Maps the shorts' index to the player's.
 */
/**
 * The place, among the videos shown, of the one chosen in Payload by its place
 * in the list as entered (1-based); the first when that one is not shown.
 */
export const shownStart = (
  videos: readonly { platform: VideoPlatform; videoId: string }[],
  start: number | null | undefined,
): number | null => {
  if (typeof start !== 'number' || !Number.isInteger(start) || start < 1 || start > videos.length)
    return null
  const chosen = videos[start - 1]
  if (!chosen || !videoEmbedUrl(chosen.platform, chosen.videoId)) return null
  return videos.slice(0, start).filter((video) => videoEmbedUrl(video.platform, video.videoId))
    .length
}

export const shortsAsides = (blocks: readonly PageBlock[]): Map<number, number> => {
  const asides = new Map<number, number>()
  const flags = stepFlags(blocks)
  blocks.forEach((block, i) => {
    const next = blocks[i + 1]
    if (
      block.blockType === 'videoCarousel' &&
      flags[i] === null &&
      block.videos.some((video) => videoEmbedUrl(video.platform, video.videoId)) &&
      next?.blockType === 'spotify' &&
      !next.heading &&
      !next.intro
    )
      asides.set(i, i + 1)
  })
  return asides
}

function SpotifyPlayer({ block }: { block: SpotifyBlock }) {
  const src = spotifyEmbedUrl(block.ref)
  if (!src) return null
  const [kind, id] = block.ref.split(':')
  return (
    <div className="spotify">
      <Embed
        src={src}
        title={block.heading ? `${block.heading} · Spotify` : 'Spotify'}
        aspect="player"
      />
      {block.linkLabel ? (
        <p className="channel-links">
          <a href={`https://open.spotify.com/${kind}/${id}`} target="_blank" rel="noopener">
            → {block.linkLabel}
          </a>
        </p>
      ) : null}
    </div>
  )
}

/** The id of a step's heading, which its details point to. */
const stepHeadingId = (block: PageBlock, index: number) => `step-${block.id ?? index}`

function Details({
  label,
  data,
  stepId,
}: {
  label: string
  data: SectionBlock['details']
  stepId?: string | undefined
}) {
  if (!data) return null
  return (
    <details className="details">
      <summary aria-describedby={stepId}>{label}</summary>
      <div className="rich">
        <RichText data={data} />
      </div>
    </details>
  )
}

export function RenderBlocks({
  blocks,
  locale,
  labels = {},
  filmTexts = [],
}: {
  blocks: readonly PageBlock[]
  locale: Locale
  labels?: FrameLabels | null | undefined
  filmTexts?: Site['filmTexts']
}) {
  const texts = filmTextsByFilm(filmTexts)
  const flags = stepFlags(blocks)
  const frame = labels ?? {}
  // A block inside a step never hosts details, so it renders the same before
  // the details are placed: render it first to know whether it shows at all.
  const inStep = blocks.map((block, index) =>
    flags[index] === 'in-step' ? renderBlock(block, index, locale, frame, texts) : undefined,
  )
  const moves = deferredDetails(blocks, (index) => inStep[index] !== null)
  const deferred = new Set(moves.values())
  const pairs = filmPairs(blocks)
  const paired = new Set(pairs.values())
  const asides = shortsAsides(blocks)
  const asideOf = new Set(asides.values())
  return blocks.map((block, index) => {
    if (paired.has(index) || asideOf.has(index)) return null
    const partner = pairs.get(index)
    if (partner !== undefined) {
      const first = renderBlock(block, index, locale, frame, texts)
      const second = renderBlock(blocks[partner] as PageBlock, partner, locale, frame, texts)
      return (
        <section key={block.id ?? `pair-${index}`} className="block film-pair">
          <div>{first?.inner}</div>
          <div>{second?.inner}</div>
        </section>
      )
    }
    const key = block.id ?? `${block.blockType}-${index}`
    const flag = flags[index]
    const content =
      flag === 'in-step'
        ? inStep[index]
        : renderBlock(
            block,
            index,
            locale,
            frame,
            texts,
            deferred.has(index),
            asides.has(index) ? (blocks[asides.get(index) as number] as SpotifyBlock) : undefined,
          )
    if (content === undefined) return null
    if (content === null) return null
    if (flag === 'in-step') {
      const owner = moves.get(index)
      const host = owner === undefined ? undefined : blocks[owner]
      return (
        <div key={key} className="block in-step">
          <div className="in-step-body">
            {content.inner}
            {host?.blockType === 'section' && host.detailsLabel ? (
              <Details
                label={host.detailsLabel}
                data={host.details}
                stepId={host.heading ? stepHeadingId(host, owner ?? index) : undefined}
              />
            ) : null}
          </div>
        </div>
      )
    }
    return (
      <content.Tag
        key={key}
        className={['block', content.className, flag].filter(Boolean).join(' ')}
      >
        {content.inner}
      </content.Tag>
    )
  })
}

type Rendered = {
  Tag: 'section' | 'header' | 'div' | 'figure'
  className?: string
  inner: React.ReactNode
}

function renderBlock(
  block: PageBlock,
  index: number,
  locale: Locale,
  labels: FrameLabels,
  texts: Readonly<Partial<Record<string, FilmTexts>>>,
  withoutDetails = false,
  aside?: SpotifyBlock,
): Rendered | null {
  switch (block.blockType) {
    case 'hero': {
      const image = readableImage(block.image)
      const badge = readableImage(block.badge)
      const Title = index === 0 ? 'h1' : 'h2'
      const text = (
        <div>
          {block.eyebrow || block.status ? (
            <p className="eyebrow">
              {block.eyebrow ? <span>{block.eyebrow}</span> : null}
              {block.status ? (
                <span className="status" data-tone="live">
                  {block.status}
                </span>
              ) : null}
            </p>
          ) : null}
          <Title className="h1" data-measure={block.headlineWidth ?? undefined}>
            {block.headline}
          </Title>
          {block.subhead ? (
            <p className="lead" data-measure={block.subheadWidth ?? undefined}>
              {block.subhead}
            </p>
          ) : null}
        </div>
      )
      return {
        Tag: 'header',
        className: 'hero',
        inner: (
          <>
            {image ? (
              <div className="hero-grid">
                {text}
                <div className={badge ? 'hero-photo' : 'hero-photo plain'}>
                  <MediaImage
                    media={image}
                    sizes={
                      badge
                        ? '(max-width: 1023px) 340px, 520px'
                        : '(max-width: 1023px) 100vw, 624px'
                    }
                    priority
                  />
                  {badge ? (
                    <div className="hero-badge">
                      <MediaImage media={badge} sizes="112px" />
                    </div>
                  ) : null}
                </div>
              </div>
            ) : (
              text
            )}
            {isDemoKey(block.demo) ? (
              <div className="hero-film">
                <Film demo={block.demo} labels={labels} texts={texts[block.demo] ?? {}} />
              </div>
            ) : null}
          </>
        ),
      }
    }
    case 'section': {
      const screen = screenOf(block.image, block.imageCaption, block.tag)
      const step = Boolean(block.number)
      const body = (
        <div>
          {step ? (
            block.heading ? (
              <h2 className="h2" id={stepHeadingId(block, index)}>
                {block.heading}
              </h2>
            ) : null
          ) : (
            <Heading text={block.heading} />
          )}
          <div className={block.lead ? 'rich lead-text' : 'rich'}>
            <RichText data={block.body} />
          </div>
          <ArrowLink locale={locale} link={block.link} />
        </div>
      )
      const details =
        block.detailsLabel && !withoutDetails ? (
          <Details
            label={block.detailsLabel}
            data={block.details}
            stepId={step && block.heading ? stepHeadingId(block, index) : undefined}
          />
        ) : null
      const withMedia = screen ? (
        <div className={`section-grid ${block.imageSide === 'left' ? 'left' : ''}`}>
          {body}
          <div className="section-media">
            <Screens screens={[screen]} labels={labels} />
          </div>
        </div>
      ) : (
        body
      )
      const film = isDemoKey(block.demo) ? (
        <div className="section-film">
          <Film demo={block.demo} labels={labels} texts={texts[block.demo] ?? {}} />
          {block.demoCaption ? <p className="film-caption">{block.demoCaption}</p> : null}
        </div>
      ) : null
      return {
        Tag: 'section',
        inner: step ? (
          <div className="step-row">
            <span className="step-number">{block.number}</span>
            <div>
              {withMedia}
              {film}
              {details}
            </div>
          </div>
        ) : (
          <>
            {withMedia}
            {film}
            {details}
          </>
        ),
      }
    }
    case 'features':
      return {
        Tag: 'section',
        inner: (
          <>
            <Heading text={block.heading} />
            <ul className="features">
              {block.items.map((item, i) => {
                const image = readableImage(item.image)
                const phone = image ? image.height > image.width : false
                return (
                  <li key={item.id ?? i} className="feature">
                    {image || isDemoKey(item.demo) ? (
                      <div className={phone ? 'thumb phone' : 'thumb'}>
                        {item.demo === 'wsb-funding' ? (
                          // The prototype's card draws the curve, not the film's last frame.
                          <WsbCurveThumb texts={texts[item.demo] ?? {}} />
                        ) : isDemoKey(item.demo) ? (
                          <Film
                            demo={item.demo}
                            labels={labels}
                            texts={texts[item.demo] ?? {}}
                            still
                          />
                        ) : image ? (
                          <MediaImage media={image} sizes="(max-width: 700px) 100vw, 33vw" />
                        ) : null}
                        {item.tag ? <span className="tag">{item.tag}</span> : null}
                      </div>
                    ) : null}
                    <p className="text">
                      {item.lead ? <strong>{item.lead} </strong> : null}
                      {item.body}
                    </p>
                    <ArrowLink locale={locale} link={item.link} />
                  </li>
                )
              })}
            </ul>
          </>
        ),
      }
    case 'workRows': {
      // Under the block's own heading a row is an h3; without one, an h2.
      const RowTitle = block.heading ? 'h3' : 'h2'
      return {
        Tag: 'section',
        inner: (
          <>
            <Heading text={block.heading} />
            <ul className="work">
              {block.rows.map((row, i) => {
                const screen = screenOf(row.image, row.imageCaption, row.tag)
                const illustration = readableImage(row.illustration)
                return (
                  <li key={row.id ?? i} className="work-row">
                    <div className="stack">
                      {row.status ? (
                        <div>
                          <span className="status" data-tone={row.tone ?? 'past'}>
                            {row.status}
                          </span>
                        </div>
                      ) : null}
                      <RowTitle className="h3">{row.title}</RowTitle>
                      {row.meta ? <p className="meta">{row.meta}</p> : null}
                      {row.body ? <p className="text">{row.body}</p> : null}
                      <ArrowLink locale={locale} link={row.link} />
                    </div>
                    {screen && illustration ? (
                      <div className="work-pair">
                        <Screens screens={[screen]} labels={labels} hideCaption />
                        <div className="work-illustration">
                          <MediaImage media={illustration} sizes="240px" />
                        </div>
                        {screen.caption ? (
                          <p className="caption work-pair-caption">{screen.caption}</p>
                        ) : null}
                      </div>
                    ) : screen ? (
                      <Screens screens={[screen]} labels={labels} />
                    ) : null}
                  </li>
                )
              })}
            </ul>
          </>
        ),
      }
    }
    case 'factList': {
      const cards = block.columns === '4'
      return {
        Tag: 'section',
        inner: (
          <>
            <Heading text={block.heading} />
            {block.intro ? (
              <p className="text" style={{ marginBottom: 24 }}>
                {block.intro}
              </p>
            ) : null}
            <ol
              className="facts"
              data-columns={block.columns ?? '2'}
              data-numbered={block.numbered ? '' : undefined}
            >
              {block.items.map((item, i) => (
                <li key={item.id ?? i} className={cards ? 'fact fact-card' : 'fact'}>
                  {block.numbered ? (
                    <span className="fact-number" aria-hidden="true">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                  ) : null}
                  <p className="text">
                    {item.kicker ? <span className="fact-kicker">{item.kicker}</span> : null}
                    {item.lead ? (
                      cards ? (
                        <span className="fact-lead">{item.lead}</span>
                      ) : (
                        <strong>
                          {item.lead}
                          {leadSpace(item.body)}
                        </strong>
                      )
                    ) : null}
                    {item.body}
                  </p>
                </li>
              ))}
            </ol>
          </>
        ),
      }
    }
    case 'stats': {
      const figures = (
        <ul className="stats">
          {block.items.map((item, i) => (
            <li key={item.id ?? i} className="stat">
              <div className="stat-value">{item.value}</div>
              <div className="stat-label">{item.label}</div>
            </li>
          ))}
        </ul>
      )
      return {
        Tag: 'section',
        inner: (
          <>
            <Heading text={block.heading} />
            {/* Items beside a text are dates (prototype L262-266); without one, figures. */}
            {block.body ? (
              <div className="stats-grid">
                <ol className="dates" role="list">
                  {block.items.map((item, i) => (
                    <li key={item.id ?? i}>
                      <span className="date-index" aria-hidden="true">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="date-text">
                        <span className="date-value">{item.value}</span>
                        <span className="date-label">{item.label}</span>
                      </span>
                    </li>
                  ))}
                </ol>
                <div className="rich">
                  <RichText data={block.body} />
                </div>
              </div>
            ) : (
              figures
            )}
          </>
        ),
      }
    }
    case 'checklist':
      return {
        Tag: 'section',
        inner: (
          <div className="checklist-grid">
            <ul className="checks">
              {block.items.map((item, i) => (
                <li key={item.id ?? i}>{item.text}</li>
              ))}
            </ul>
            {block.note?.title || block.note?.body ? (
              <aside className="note">
                {block.note.kicker ? (
                  <span className="note-kicker">{block.note.kicker}</span>
                ) : null}
                {block.note.title ? <span className="note-title">{block.note.title}</span> : null}
                {block.note.body ? <span className="text">{block.note.body}</span> : null}
              </aside>
            ) : null}
          </div>
        ),
      }
    case 'gallery': {
      const screens = block.items.flatMap((item) => {
        const screen = screenOf(item.image, item.caption, item.tag)
        return screen ? [{ screen, item }] : []
      })
      if (screens.length === 0) return null
      return {
        Tag: 'section',
        inner: (
          <>
            <Heading text={block.heading} />
            {block.source ? <p className="source">{block.source}</p> : null}
            {block.intro ? <p className="text intro">{block.intro}</p> : null}
            {block.variant === 'wide' ? (
              <div className="gallery-wide">
                {screens.map(({ screen }) => (
                  // eslint-disable-next-line @next/next/no-img-element -- a single wide picture, served by Payload
                  <img
                    key={screen.src}
                    src={screen.src}
                    alt={screen.alt}
                    width={screen.width}
                    height={screen.height}
                    loading="lazy"
                  />
                ))}
              </div>
            ) : block.variant === 'cards' ? (
              <ul className="gallery" data-variant="cards">
                {screens.map(({ screen, item }, i) => (
                  <li
                    key={item.id ?? i}
                    data-tone={item.badge ? (item.badgeTone ?? 'live') : undefined}
                  >
                    <figure>
                      <div className="shot">
                        {/* eslint-disable-next-line @next/next/no-img-element -- square card, served by Payload */}
                        <img src={screen.src} alt={screen.alt} loading="lazy" />
                      </div>
                      <div className="card-title">
                        {item.title}
                        {item.badge ? (
                          <span className="status" data-tone={item.badgeTone ?? 'live'}>
                            {item.badge}
                          </span>
                        ) : null}
                      </div>
                      {item.caption ? <p className="card-role">{item.caption}</p> : null}
                    </figure>
                  </li>
                ))}
              </ul>
            ) : (
              <Screens screens={screens.map(({ screen }) => screen)} labels={labels} grid />
            )}
          </>
        ),
      }
    }
    case 'columns':
      return {
        Tag: 'section',
        inner: (
          <div
            className="columns"
            data-heading={block.headingSize ?? 'large'}
            data-cards={block.columns.some((column) => columnCard(column.card)) ? '' : undefined}
          >
            {block.columns.map((column, i) => (
              <div key={column.id ?? i} data-card={columnCard(column.card)}>
                {column.status ? (
                  <p className="eyebrow">
                    <span className="status" data-tone="live">
                      {column.status}
                    </span>
                  </p>
                ) : null}
                {column.heading ? <h2 className="h2">{column.heading}</h2> : null}
                <div className="rich">
                  <RichText data={column.body} />
                </div>
              </div>
            ))}
          </div>
        ),
      }
    case 'callout': {
      const emblem = readableImage(block.image)
      const body = (
        <div className="callout-body">
          <p className="text">{block.body}</p>
          <ArrowLink
            locale={locale}
            link={block.link}
            className={block.tone === 'accent' ? 'pill-link' : 'more'}
          />
        </div>
      )
      return {
        Tag: 'section',
        inner: (
          <div className="callout" data-tone={block.tone ?? 'plain'}>
            {block.heading ? <Heading text={block.heading} /> : null}
            {emblem ? (
              <div className="callout-with-emblem">
                <div className="callout-emblem">
                  <MediaImage media={emblem} sizes="96px" />
                </div>
                {body}
              </div>
            ) : (
              body
            )}
          </div>
        ),
      }
    }
    case 'linkList': {
      const isContact = (item: (typeof block.items)[number]) => !item.period && !item.body
      // A file without a readable media is left out, and the line with it when none is left.
      const files = (block.files?.items ?? []).flatMap((file) => {
        const url = readableFile(file.file)?.url
        return url ? [{ file, url }] : []
      })
      return {
        Tag: 'section',
        inner: (
          <>
            <Heading text={block.heading} />
            {/* Dated rows are cards (prototype L612-649); contact lines stay rows. */}
            <ul className="links" data-variant={block.items.some(isContact) ? undefined : 'cards'}>
              {block.items.map((item, i) => {
                const href = item.url && isOutboundUrl(item.url) ? item.url : null
                const web = href ? isWeb(href) : false
                const contact = isContact(item)
                const inner = contact ? (
                  <>
                    <span>{item.title}</span>
                    <span aria-hidden="true">→</span>
                  </>
                ) : (
                  <>
                    <span className="link-period">{item.period}</span>
                    <span>
                      <span className="link-title">{item.title}</span>
                      {item.body ? <span className="link-body">{item.body}</span> : null}
                    </span>
                    {item.urlLabel ? <span className="link-go">→ {item.urlLabel}</span> : <span />}
                  </>
                )
                const className = contact ? 'contact-row' : 'link-row'
                return (
                  <li key={item.id ?? i}>
                    {href ? (
                      <a
                        className={className}
                        href={href}
                        target={web ? '_blank' : undefined}
                        rel={web ? 'noopener' : undefined}
                      >
                        {inner}
                      </a>
                    ) : (
                      <div className={className}>{inner}</div>
                    )}
                  </li>
                )
              })}
            </ul>
            {files.length ? (
              <p className="files">
                {block.files?.label ? (
                  <span className="files-label">{block.files.label}</span>
                ) : null}
                {files.map(({ file, url }, i) => (
                  <a
                    key={file.id ?? i}
                    href={url}
                    lang={file.lang ?? undefined}
                    target="_blank"
                    rel="noopener"
                  >
                    {file.label}
                  </a>
                ))}
              </p>
            ) : null}
          </>
        ),
      }
    }
    case 'nextLinks': {
      const links = block.links.flatMap((entry) => {
        const href = linkHref(locale, entry.link)
        return href && entry.link?.label ? [{ entry, href }] : []
      })
      if (links.length === 0 && !block.note) return null
      return {
        Tag: 'div',
        className: 'tight',
        inner: (
          <>
            <div className="next">
              {links.map(({ entry, href }, i) => (
                <a
                  key={entry.id ?? i}
                  href={href}
                  target={isWeb(href) ? '_blank' : undefined}
                  rel={isWeb(href) ? 'noopener' : undefined}
                >
                  <span>
                    {entry.kicker ? <span className="next-kicker">{entry.kicker}</span> : null}
                    <span className="next-label">{entry.link?.label}</span>
                  </span>
                  <span aria-hidden="true">{isWeb(href) ? '↗' : '→'}</span>
                </a>
              ))}
            </div>
            {block.note ? <p className="next-note">{block.note}</p> : null}
          </>
        ),
      }
    }
    case 'projectCards': {
      // Unpublished or trashed projects arrive as an id (or null for a reader of the trash).
      const projects = block.projects.filter(
        (project): project is Project => typeof project === 'object' && project !== null,
      )
      if (projects.length === 0) return null
      const CardTitle = block.heading ? 'h3' : 'h2'
      return {
        Tag: 'section',
        inner: (
          <>
            <Heading text={block.heading} />
            <ul className="work">
              {projects.map((project) => {
                const image = readableImage(project.image)
                const page = typeof project.page === 'object' ? project.page : null
                return (
                  <li key={project.id} className="work-row">
                    <div className="stack">
                      <CardTitle className="h3">
                        {page ? (
                          <a href={pagePath(locale, page.slug)}>{project.name}</a>
                        ) : (
                          project.name
                        )}
                      </CardTitle>
                      <p className="meta">
                        {project.tagline} · {project.period}
                      </p>
                      <p className="text">{project.summary}</p>
                    </div>
                    {image ? (
                      <MediaImage media={image} sizes="(max-width: 700px) 100vw, 50vw" />
                    ) : null}
                  </li>
                )
              })}
            </ul>
          </>
        ),
      }
    }
    case 'timeline': {
      const EntryTitle = block.heading ? 'h3' : 'h2'
      return {
        Tag: 'section',
        inner: (
          <>
            <Heading text={block.heading} />
            <ol className="timeline">
              {block.entries.map((entry, i) => {
                const page = typeof entry.page === 'object' && entry.page ? entry.page : null
                const inner = (
                  <>
                    <span className="link-period">{entry.period}</span>
                    <span className="t-main">
                      <EntryTitle className="t-title">{entry.title}</EntryTitle>
                      {page && block.linkLabel ? (
                        <span className="link-go">→ {block.linkLabel}</span>
                      ) : null}
                    </span>
                    {entry.body ? <span className="t-body">{entry.body}</span> : null}
                  </>
                )
                return (
                  <li
                    key={entry.id ?? i}
                    data-tone={entry.tone ?? 'past'}
                    style={{ '--span': timelineSpan(entry.span) } as React.CSSProperties}
                  >
                    {page ? (
                      <a className="t-cell" href={pagePath(locale, page.slug)}>
                        {inner}
                      </a>
                    ) : (
                      <div className="t-cell">{inner}</div>
                    )}
                  </li>
                )
              })}
            </ol>
          </>
        ),
      }
    }
    case 'videoCarousel': {
      const videos = block.videos.flatMap((video) => {
        const src = videoEmbedUrl(video.platform, video.videoId)
        return src
          ? [
              {
                src,
                platform: video.platform,
                videoId: video.videoId,
                title: `${video.title} · ${providerNames[video.platform]}`,
                label: video.title,
              },
            ]
          : []
      })
      if (videos.length === 0) return null
      return {
        Tag: 'section',
        inner: (
          <>
            <Heading text={block.heading} />
            {block.intro ? <p className="text intro">{block.intro}</p> : null}
            <Shorts
              videos={videos}
              labels={{
                previous: block.labels?.previous ?? labels.previous ?? '',
                next: block.labels?.next ?? labels.next ?? '',
                autoplay: block.labels?.autoplay ?? '',
                play: block.labels?.play ?? '',
              }}
              links={(block.links ?? []).filter((link) => isWeb(link.url))}
              start={shownStart(block.videos, block.start)}
              aside={aside ? <SpotifyPlayer block={aside} /> : null}
            />
          </>
        ),
      }
    }
    case 'spotify': {
      if (!spotifyEmbedUrl(block.ref)) return null
      return {
        Tag: 'section',
        className: 'tight',
        inner: (
          <>
            <Heading text={block.heading} />
            {block.intro ? <p className="text intro">{block.intro}</p> : null}
            <SpotifyPlayer block={block} />
          </>
        ),
      }
    }
    case 'rive': {
      const fallback = readableImage(block.fallback)
      const riveFile = typeof block.file === 'object' ? block.file : null
      if (!fallback && !block.heading) return null
      return {
        Tag: 'section',
        inner: (
          <div className="rive-grid">
            <div>
              <Heading text={block.heading} />
              {block.body ? <p className="text">{block.body}</p> : null}
            </div>
            {fallback && riveFile?.url ? (
              <Luma
                src={riveFile.url}
                stateMachine={block.stateMachine ?? null}
                fallback={{
                  src: fallback.url,
                  alt: fallback.alt,
                  width: fallback.width,
                  height: fallback.height,
                }}
                caption={block.caption ?? null}
              />
            ) : fallback ? (
              <figure className="rive-stage" style={{ margin: 0 }}>
                <div className="rive-square">
                  <MediaImage media={fallback} sizes="420px" />
                </div>
                {block.caption ? (
                  <figcaption className="visually-hidden">{block.caption}</figcaption>
                ) : null}
              </figure>
            ) : null}
          </div>
        ),
      }
    }
    case 'demo':
      if (!isDemoKey(block.demo)) return null
      return {
        Tag: 'section',
        inner: (
          <>
            <Heading text={block.heading} />
            <Film demo={block.demo} labels={labels} texts={texts[block.demo] ?? {}} />
            {block.caption || block.source ? (
              <p className="film-caption">
                {block.caption}
                {block.source ? <small>{block.source}</small> : null}
              </p>
            ) : null}
          </>
        ),
      }
    default:
      return null
  }
}
