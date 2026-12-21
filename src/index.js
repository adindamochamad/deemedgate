import { makeResolver } from '@forge/resolver';
import { onIssueUpdated } from './handlers/issueUpdatedTrigger.js';
import {
  mcpAuditProjectExposure,
  mcpCheckDeemedExport,
  mcpExplainRegimeRule,
  mcpFindClearedEngineers,
} from './handlers/mcpActions.js';
import { validateTransition } from './handlers/workflowValidator.js';
import {
  handleClassifyIssue,
  handleGetIssuePanelData,
  handleReassignToCleared,
  handleSimulateWhatIf,
  handleStampAuditReceipt,
} from './resolvers/issuePanel.js';
import {
  handleDeleteRosterProfile,
  handleGetProjectTowerData,
  handleLoadDemoProgram,
  handleResetDemoProgram,
  handleRunMcpInspectorTool,
  handleSaveRosterProfile,
} from './resolvers/projectPage.js';

export const handler = makeResolver({
  // Issue Panel resolvers
  getIssuePanelData: handleGetIssuePanelData,
  simulateWhatIf: handleSimulateWhatIf,
  reassignToCleared: handleReassignToCleared,
  classifyIssue: handleClassifyIssue,
  stampAuditReceipt: handleStampAuditReceipt,

  // Project Control Tower resolvers
  getProjectTowerData: handleGetProjectTowerData,
  saveRosterProfile: handleSaveRosterProfile,
  deleteRosterProfile: handleDeleteRosterProfile,
  loadDemoProgram: handleLoadDemoProgram,
  resetDemoProgram: handleResetDemoProgram,
  runMcpInspectorTool: handleRunMcpInspectorTool,
});

export {
  mcpAuditProjectExposure,
  mcpCheckDeemedExport,
  mcpExplainRegimeRule,
  mcpFindClearedEngineers,
  onIssueUpdated,
  validateTransition,
};
