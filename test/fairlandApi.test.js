const assert = require('node:assert/strict');
const { test } = require('node:test');
const { satisfies } = require('semver');
const { engines } = require('../package.json');
const { FairlandApiClient, FairlandApiClientError } = require('../build/fairlandApi');

test('Node.js requirements keep the 22 minimum and exclude 26.0.0 through 26.15.0', () => {
    for (const version of ['22.0.0', '23.0.0', '24.0.0', '25.0.0', '26.15.1', '26.16.0', '27.0.0']) {
        assert.ok(satisfies(version, engines.node), version);
    }
    for (const version of ['21.9.0', '26.0.0', '26.14.9', '26.15.0']) {
        assert.ok(!satisfies(version, engines.node), version);
    }
});

test('a vulnerable runtime cannot fetch external JSON, even during region detection', async t => {
    const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected request'));
    const original = Object.getOwnPropertyDescriptor(process.versions, 'node');
    t.after(() => Object.defineProperty(process.versions, 'node', original));
    Object.defineProperty(process.versions, 'node', { value: '26.15.0' });

    const client = new FairlandApiClient({ username: 'test', password: 'test' });
    await assert.rejects(client.detectRegion(), error => {
        assert.ok(error instanceof FairlandApiClientError);
        assert.match(error.message, /CVE-2026-143945/);
        return true;
    });
    assert.equal(fetch.mock.callCount(), 0);
});

test('a supported runtime can process an iGarden login response', async t => {
    const data = { authorization: 'test', userId: 'test' };
    t.mock.method(globalThis, 'fetch', async () => Response.json({ code: 200000, data }));
    const client = new FairlandApiClient({ username: 'test', password: 'test' });
    assert.deepEqual(await client.login(), data);
});
