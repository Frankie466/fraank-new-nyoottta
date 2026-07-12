## Goal
Reverse the current flow so users enter their personal details first, then choose a loan amount, then pay the savings fee.

## Current Flow
1. Home page shows loan grid immediately.
2. Selecting a loan navigates to `/apply/:loanIndex`.
3. `/apply/:loanIndex` shows a personal-details form.
4. After the form, verification → approval → savings payment.

## New Flow
1. Home page shows the welcome dialog.
2. Clicking **"Yes, I'm Ready"** navigates to `/apply` (no loan index) to collect personal details.
3. After submitting the form, the user is shown the loan options grid to choose an amount.
4. After selecting a loan, the user proceeds to the savings payment / withdrawal stage.
5. Verification/approval animation can run either after form submission or after loan selection (to be confirmed).

## Implementation Plan

### 1. Routing
- Update `src/App.tsx`:
  - Add `Route path="/apply" element={<ApplyPage />}` before the existing `/apply/:loanIndex` route.
  - Keep the existing `/apply/:loanIndex` route for direct links / backward compatibility, or make it redirect to `/apply`.

### 2. Home page (`src/pages/Index.tsx`)
- Remove the loan grid from the home page.
- Change the welcome dialog "Yes, I'm Ready" button to `navigate("/apply")`.
- Keep the "Not Right Now" decline path unchanged.
- Keep the features section and footer as a simple landing page.

### 3. Apply page (`src/pages/ApplyPage.tsx`)
- Make `loanIndex` optional. If absent, start at the form stage.
- Add a new stage `"selectLoan"` to the `Stage` union.
- After form submission (`handleSubmitApplication`), set stage to `"selectLoan"` instead of `"verifying"`.
- Render the loan selection grid in the `"selectLoan"` stage. Reuse the `LoanCard` component and the `LOAN_OPTIONS` array.
- When a loan is selected, transition to `"verifying"` (or `"approved"` if we want to skip verification).
- If a loan is pre-selected via `/apply/:loanIndex`, the user can skip the loan-selection stage and go straight to verifying/approved after the form.
- Keep the existing verifying, approved, withdraw, CRB, and processing stages unchanged.
- Update the header to not show the savings amount until a loan is selected.

### 4. Edge cases
- Back button from `/apply` still goes to `/`.
- Direct navigation to `/apply/:loanIndex` still works.
- If the user refreshes during loan selection, the form state is lost (standard current behavior); acceptable unless the user asks for persistence.

## Technical Notes
- No new backend or database changes are required.
- No new dependencies.
- No changes to payment edge functions.
- TypeScript check will be run after edits.
- Build will be verified.