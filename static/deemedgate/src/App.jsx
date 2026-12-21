import { view } from '@forge/bridge';
import { useEffect, useState } from 'react';
import IssuePanelView from './components/IssuePanelView.jsx';
import ProjectTowerView from './components/ProjectTowerView.jsx';

export default function App() {
  const [context, setContext] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    view
      .getContext()
      .then((ctx) => {
        if (active) setContext(ctx);
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Unable to load Jira Forge context.');
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <div className="dg-container-panel">
        <div className="dg-banner dg-banner-error">{error}</div>
      </div>
    );
  }

  if (!context) {
    return (
      <div className="dg-container-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 4px', color: '#626f86' }}>
          <span className="dg-spinner" />
          <span>Initializing DeemedGate Export Control...</span>
        </div>
      </div>
    );
  }

  const moduleKey = context?.moduleKey || '';
  const isProjectPage =
    moduleKey === 'deemedgate-control-tower' ||
    (!context?.extension?.issue?.key && Boolean(context?.extension?.project?.key));

  if (isProjectPage) {
    return <ProjectTowerView context={context} />;
  }

  return <IssuePanelView context={context} />;
}
