const test = require('node:test');
const assert = require('node:assert/strict');

const Login = require('../lib/login');

const log = { info() {}, warn() {}, error() {} };

function responseWithCookies(...cookies) {
  return { headers: { getSetCookie: () => cookies } };
}

test('cookie jar keeps domain isolation and handles empty token cookies', () => {
  const login = new Login('/tmp/teleagent-test-data', log);
  login.jar.absorb(
    responseWithCookies('operationToken=valid-token; Domain=teleai.com.cn; Path=/'),
    'https://www.teleai.com.cn/master-auth',
  );
  login.jar.absorb(
    responseWithCookies('operationToken=; Domain=agent.teleai.com.cn; Path=/'),
    'https://agent.teleai.com.cn/superCowork/sapi/cowork/auth',
  );

  assert.equal(login.jar.get('operationToken'), 'valid-token');
  assert.equal(login.jar.header('https://agent.teleai.com.cn/teleagent'), 'operationToken=valid-token');
  assert.equal(login.jar.header('https://external.example/teleagent'), '');
});

test('cookie jar ignores expired cookies and respects path boundaries', () => {
  const login = new Login('/tmp/teleagent-test-data', log);
  login.jar.absorb(
    responseWithCookies('scoped=value; Domain=teleai.com.cn; Path=/foo'),
    'https://www.teleai.com.cn/master-auth',
  );
  login.jar.items.push({
    name: 'expired',
    value: 'old-token',
    domain: 'teleai.com.cn',
    hostOnly: false,
    path: '/',
    expires: Date.now() - 1,
  });

  assert.equal(login.jar.header('https://www.teleai.com.cn/foobar'), '');
  assert.equal(login.jar.get('expired'), '');
});

test('cookie jar rejects a Domain attribute unrelated to the response host', () => {
  const login = new Login('/tmp/teleagent-test-data', log);
  login.jar.absorb(
    responseWithCookies('forged=value; Domain=agent.teleai.com.cn; Path=/'),
    'https://www.teleai.com.cn/master-auth',
  );

  assert.equal(login.jar.header('https://agent.teleai.com.cn/teleagent'), '');
});

test('login flow rejects redirects outside the trusted domains', async () => {
  const login = new Login('/tmp/teleagent-test-data', log);
  login.req = async () => ({
    status: 302,
    headers: { get: () => 'https://evil.example/' },
  });

  await assert.rejects(() => login.startLoginFlow(), /非受信域名/);
});
