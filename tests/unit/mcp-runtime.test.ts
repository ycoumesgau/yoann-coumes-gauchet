import { afterEach, describe, expect, it, vi } from 'vitest'

const load = vi.hoisted(() => vi.fn())
vi.mock('@/domain/mcp-oauth/config', () => ({ loadMcpOAuthConfig: load }))

const { mcpOAuthConfig, resetMcpOAuthConfig } = await import('@/mcp/runtime')

describe('the MCP configuration of the process', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    load.mockReset()
    resetMcpOAuthConfig()
  })

  it('closes, and says so once, when reading the key throws', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    load.mockRejectedValue(new TypeError('unexpected'))
    expect(await mcpOAuthConfig()).toEqual({ ok: false, reason: 'bad-key' })
    expect(await mcpOAuthConfig()).toEqual({ ok: false, reason: 'bad-key' })
    expect(load).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls).toEqual([['[mcp] connector closed: bad-key']])
  })

  it('logs nothing when the connector opens', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    load.mockResolvedValue({ ok: true, config: {} })
    expect((await mcpOAuthConfig()).ok).toBe(true)
    expect(warn.mock.calls).toEqual([])
  })
})
