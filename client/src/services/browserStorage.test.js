import { handleBrowserRequest } from './browserStorage';

beforeEach(() => {
  localStorage.clear();
});

test('stores a completed assessment and its career results in this browser', () => {
  const created = handleBrowserRequest('/sessions', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Test Student',
      age: '16',
      classGrade: '10',
      group: 'A',
    }),
  });

  handleBrowserRequest(`/sessions/${created.session.sessionId}`, {
    method: 'PUT',
    body: JSON.stringify({
      answers: { r1: 5, i1: 4, p1: 5, l1: 4, e1: 4 },
      completed: true,
    }),
  });

  const results = handleBrowserRequest(`/results/${created.session.sessionId}`);
  const stats = handleBrowserRequest('/stats');

  expect(results.success).toBe(true);
  expect(results.profile.name).toBe('Test Student');
  expect(results.profile.topInterests).toHaveLength(3);
  expect(results.result.careers.length).toBeGreaterThan(0);
  expect(stats.stats.completions).toBe(1);
});
