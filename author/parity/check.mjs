import * as fc from 'fast-check';

// Details of an execution. fast-check only gives them to its plugins.
export async function check(property, params) {
  let details;
  const collect = () => ({ onAllRunsComplete: (d) => { details = d; } });
  await fc.assert(property, { ...params, noDefaultPlugins: true, plugins: [...(params.plugins ?? []), collect] });
  return details;
}
