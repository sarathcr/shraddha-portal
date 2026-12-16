# request-management Specification

## Purpose

Enables system users to create custom requests with configurable multi-stage sequential approval pipelines, allows designated approvers to review, approve, cancel, or raise concerns (including directly routing concerns back to the original requester), allows requesters to resolve raised concerns to resume the pipeline, and permits the final approving authority to revoke an approved request.

## Requirements

### Requirement: Request Creation with Multi-Stage Approval Pipeline

Users MUST be able to draft and submit a request with a title, rich-text formatted description, and configure an ordered chain of approver stages.

#### Scenario: Configurable Approval Stages

- **GIVEN** a user is creating a new request
- **WHEN** configuring approval stages in `ApprovalFlowConfigurator`
- **THEN** stages can be added, removed, reordered, and assigned to specific designated roles or users
- **AND** the stage sequences MUST update dynamically in sequential ascending order.

#### Scenario: Successful Request Submission

- **WHEN** user provides valid title, non-empty description, and at least one valid approver stage
- **THEN** the request is created with status `Pending` and stage 1 is marked `Active`.

---

### Requirement: Concern Routing to Original Requester & Flow Stages

Approvers MUST have the ability to raise a concern on an active request and route it directly back to the original submitter (`Requester`) or to any other participant in the approval chain.

#### Scenario: Default Concern Recipient at Stage 1

- **GIVEN** a request is active at Stage 1 (Initial Approver Stage)
- **WHEN** the approver views the "Concern Recipient" dropdown in `ApprovalDecisionPanel`
- **THEN** the dropdown defaults to the original requester (`Requester: <Requester Name> (<Requester Email>)`)
- **AND** other upcoming stages in the pipeline are also selectable options.

#### Scenario: Routing Concern to Requester

- **GIVEN** an approver selects the original requester as the concern recipient and enters a mandatory concern explanation
- **WHEN** the approver clicks "Raise a Concern"
- **THEN** the request status changes to `ConcernRaised`
- **AND** the active assignee shifts to the original requester
- **AND** an entry is appended to the audit timeline documenting the concern reason and actor.

---

### Requirement: Requester Concern Resolution & Pipeline Resumption

Requesters MUST be able to view concerns raised on their requests, provide resolution explanations or clarifications, and re-continue the approval pipeline.

#### Scenario: Requester Views Concern on Request Detail

- **GIVEN** a request with status `ConcernRaised`
- **WHEN** the requester views `RequestDetailView`
- **THEN** an action banner displays the concern details and author
- **AND** `RequesterResolutionPanel` is rendered with a mandatory resolution remarks editor.

#### Scenario: Requester Resumes Pipeline

- **GIVEN** the requester enters resolution remarks
- **WHEN** the requester clicks "Re-continue Flow"
- **THEN** the concern status is marked resolved
- **AND** the request status reverts to `Pending`
- **AND** the active stage is restored back to the approver stage that raised the concern.

---

### Requirement: Completed Workflow Approval Revocation

The last approving authority who approved a finalized request MUST be provided an option to revoke their approval with a mandatory reason.

#### Scenario: Revoke Final Approval

- **GIVEN** a request has completed all stages with status `Approved`
- **WHEN** the last approver accesses `ApprovalDetailView`
- **THEN** `ApprovalRevokePanel` is rendered
- **AND** the approver can enter a revocation reason and submit
- **AND** the request status transitions to `Cancelled` with a recorded revocation audit history.

---

### Requirement: PrimeVue Encapsulation Standard

All UI views, forms, dialogs, drawers, and tables MUST consume PrimeVue components exclusively via shared wrappers under `src/shared/components/App*.vue`.

#### Scenario: Zero Direct PrimeVue Feature Imports

- **GIVEN** any component in `src/modules/*` or feature pages
- **WHEN** rendering buttons, inputs, dropdowns, tables, dialogs, drawers, or tabs
- **THEN** they MUST import `AppButton`, `AppSelect`, `AppDialog`, `AppDrawer`, `AppDataTable`, etc. from `@/shared/components/`
- **AND** zero direct imports of `from 'primevue/*'` are permitted in feature modules.
