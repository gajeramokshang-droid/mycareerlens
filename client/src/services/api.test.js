import { createSession, getStats, isUsingBrowserStorage } from './api';

beforeEach(() => {
  localStorage.clear();
  global.fetch = jest.fn().mockResolvedValue({
    status: 404,
    headers: { get: () => 'application/json' },
  });
});

test('uses browser storage when the static site has no JSON API', async () => {
  const stats = await getStats();
  const created = await createSession({
    name: 'Test Student',
    age: '16',
    classGrade: '10',
    group: 'A',
  });

  expect(stats.success).toBe(true);
  expect(created.success).toBe(true);
  expect(isUsingBrowserStorage()).toBe(true);
  expect(global.fetch).toHaveBeenCalledTimes(1);
});
