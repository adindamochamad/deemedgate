const TABS = new Set(['matrix', 'roster', 'mcp', 'audit']);
const VIEWS = new Set(['ECO', 'ENGINEER']);

function collectParams() {
  const search = new URLSearchParams(window.location.search);
  const hash = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash;
  const hashParams = new URLSearchParams(hash);
  return {
    get(key) {
      return search.get(key) || hashParams.get(key);
    },
  };
}

export function readDemoParams() {
  const params = collectParams();
  const tab = params.get('dgTab');
  const view = params.get('dgView');
  return {
    tab: TABS.has(tab) ? tab : null,
    view: VIEWS.has(view) ? view : null,
    autorun: params.get('dgAutorun') === '1',
    issue: params.get('dgIssue') || '',
    tool: params.get('dgTool') || '',
  };
}
