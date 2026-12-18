jest.mock('sharetribe-flex-sdk', () => ({
  tokenStore: { expressCookieStore: jest.fn() },
  createInstance: jest.fn(),
}));
jest.mock('../../api-util/sdk', () => ({ typeHandlers: [] }));
jest.mock('../../log', () => ({ error: jest.fn() }));

const sdk = require('sharetribe-flex-sdk');
const login = require('./loginWithIdp');
const root = (process.env.REACT_APP_CANONICAL_ROOT_URL || '').replace(/\/$/, '');
const visit = async (user, success = true) => {
  sdk.createInstance.mockReturnValue({
    loginWithIdp: () =>
      success ? Promise.resolve({ status: 200 }) : Promise.reject(new Error('new user')),
  });
  const response = { redirect: jest.fn(), cookie: jest.fn() };
  await login(null, user, {}, response, 'test', 'test');
  return response;
};

it('returns a signed-in renter to their local listing with the selected query', async () => {
  const path = '/l/salon/123?book=true';
  expect((await visit({ from: path })).redirect).toHaveBeenCalledWith(root + path + '#');
});
it('uses the local fallback if the saved return address is external', async () => {
  expect(
    (await visit({ from: 'https://example.org', defaultReturn: '/inbox' })).redirect
  ).toHaveBeenCalledWith(root + '/inbox#');
});
it('uses the homepage if neither destination is local', async () => {
  expect(
    (await visit({ from: '//example.org', defaultReturn: 'https://example.org' })).redirect
  ).toHaveBeenCalledWith(root + '/#');
});
it('keeps new-account confirmation local and omits invalid destinations', async () => {
  const result = await visit({ from: 'https://example.org' }, false);
  expect(result.redirect).toHaveBeenCalledWith(root + '/confirm#');
  expect(result.cookie.mock.calls[0][1].from).toBeNull();
});
