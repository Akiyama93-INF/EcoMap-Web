import test from 'node:test'
import assert from 'node:assert/strict'
import { createNativeGoogleAuth, GOOGLE_WEB_CLIENT_ID } from '../src/native/googleAuthAdapter.js'

const online = (idToken = 'test-id-token') => ({ provider: 'google', result: { responseType: 'online', idToken } })

function setup(overrides = {}) {
  const calls = []
  const plugin = {
    initialize: async (options) => { calls.push(['initialize', options]) },
    login: async (options) => { calls.push(['login', options]); return online() },
    logout: async (options) => { calls.push(['logout', options]) },
    ...overrides,
  }
  let loads = 0
  const adapter = createNativeGoogleAuth({ loadPlugin: async () => { loads++; return plugin } })
  return { adapter, calls, loads: () => loads }
}

test('adapter creation has no native side effects; login returns ID token and initializes only Google once', async () => {
  const { adapter, calls, loads } = setup()
  assert.equal(loads(), 0)
  assert.equal(await adapter.signIn(), 'test-id-token')
  assert.equal(await adapter.signIn(), 'test-id-token')
  assert.equal(loads(), 1)
  assert.deepEqual(calls, [
    ['initialize', { google: { webClientId: GOOGLE_WEB_CLIENT_ID, mode: 'online' } }],
    ['login', { provider: 'google', options: { scopes: ['profile', 'email'] } }],
    ['login', { provider: 'google', options: { scopes: ['profile', 'email'] } }],
  ])
})

test('logout after restart initializes Google and closes only its native session', async () => {
  const { adapter, calls } = setup()
  await adapter.signOut()
  assert.equal(calls.length, 2)
  assert.equal(calls[0][0], 'initialize')
  assert.deepEqual(calls[1], ['logout', { provider: 'google' }])
})

test('logout after login reuses the initialized plugin', async () => {
  const { adapter, calls } = setup()
  await adapter.signIn()
  await adapter.signOut()
  assert.equal(calls.filter(([name]) => name === 'initialize').length, 1)
  assert.deepEqual(calls.at(-1), ['logout', { provider: 'google' }])
})

test('documented USER_CANCELLED returns null without accepting a credential', async () => {
  const { adapter } = setup({ login: async () => { throw { code: 'USER_CANCELLED', message: 'User cancelled' } } })
  assert.equal(await adapter.signIn(), null)
})

for (const token of [undefined, null, '', '   ', 123]) {
  test(`missing or invalid ID token (${JSON.stringify(token)}) cannot be replaced by access token`, async () => {
    const { adapter } = setup({ login: async () => ({ ...online(token), result: { responseType: 'online', idToken: token, accessToken: { token: 'access-only' } } }) })
    await assert.rejects(adapter.signIn(), { code: 'native-google/missing-id-token' })
  })
}

test('offline and unexpected provider responses cannot authenticate Firebase', async () => {
  for (const response of [null, { provider: 'google', result: { responseType: 'offline', serverAuthCode: 'code' } }, { provider: 'apple', result: { responseType: 'online', idToken: 'other' } }]) {
    const { adapter } = setup({ login: async () => response })
    await assert.rejects(adapter.signIn(), { code: 'native-google/invalid-response' })
  }
})

test('real login errors are not mistaken for cancellation and preserve their cause', async () => {
  const cause = new Error('Request failed; not cancelled')
  cause.code = 'NETWORK_ERROR'
  const { adapter } = setup({ login: async () => { throw cause } })
  await assert.rejects(adapter.signIn(), (error) => error.code === 'native-google/sign-in-failed' && error.cause === cause)
})

test('initialization failure is retried on the next login', async () => {
  let attempts = 0
  const { adapter } = setup({ initialize: async () => { if (++attempts === 1) throw new Error('Temporary bridge failure') } })
  await assert.rejects(adapter.signIn(), { code: 'native-google/sign-in-failed' })
  assert.equal(await adapter.signIn(), 'test-id-token')
  assert.equal(attempts, 2)
})

test('native logout errors remain observable to the caller', async () => {
  const cause = new Error('Native logout failed')
  const { adapter } = setup({ logout: async () => { throw cause } })
  await assert.rejects(adapter.signOut(), (error) => error.code === 'native-google/sign-out-failed' && error.cause === cause)
})

test('plugin load errors are reported and may be retried', async () => {
  let loads = 0
  const plugin = { initialize: async () => {}, login: async () => online() }
  const adapter = createNativeGoogleAuth({ loadPlugin: async () => {
    if (++loads === 1) throw new Error('Plugin unavailable')
    return plugin
  } })
  await assert.rejects(adapter.signIn(), { code: 'native-google/sign-in-failed' })
  assert.equal(await adapter.signIn(), 'test-id-token')
})
