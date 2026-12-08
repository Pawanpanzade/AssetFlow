# AssetFlow demonstration data

Run the following command from the backend directory to create or refresh a
small, deterministic demonstration dataset:

```powershell
cd backend
npm run seed-demo
```

The command is safe to run repeatedly. It updates only the records identified
by the `demo.*@assetflow.local` emails, `DEMO-*` asset/category/department
codes, and `AF-DEMO-*` request numbers.

## Demo sign-in accounts

All demo accounts use the password `Demo@12345`:

| Role | Email | Purpose |
| --- | --- | --- |
| Admin | `demo.admin@assetflow.local` | View and manage all requests |
| Asset Manager | `demo.manager@assetflow.local` | Complete the second approval stage |
| Department Head | `demo.head@assetflow.local` | Complete the first approval stage |
| Employee | `demo.employee@assetflow.local` | Own the allocated demo laptop |
| Employee | `demo.borrower@assetflow.local` | Submit/track a borrowing request |

## Injected records

- Department: **Demo Engineering** (`DEMO-ENG`), led by Demo Head.
- Category: **Demo Laptops** (`DEMO-LAP`).
- Asset `AF-DEMO-001`: Demo ThinkPad T14, allocated to Demo Owner.
- Asset `AF-DEMO-002`: Demo MacBook Air, available.
- Allocation: active allocation of `AF-DEMO-001` to Demo Owner.
- Borrowing: `AF-DEMO-BORROW-001`, awaiting owner consent for the ThinkPad.
- Approval request: `AF-DEMO-REQ-001`, pending Department Head approval.
- Approval history: submitted event for `AF-DEMO-REQ-001`.

## Suggested demonstration flow

1. Sign in as `demo.borrower@assetflow.local` and open **Borrowings**.
2. Sign in as `demo.employee@assetflow.local` and approve the owner-consent request.
3. Sign in as `demo.head@assetflow.local` and approve the Department Head stage.
4. Sign in as `demo.manager@assetflow.local` and approve the Asset Manager stage.
5. Sign in as the borrower again and demonstrate handover and return.
6. Sign in as `demo.admin@assetflow.local` and demonstrate request filters,
   history, reassignment, escalation, cancellation, and override controls.

The seed script does not store or print production credentials. The demo
password is intended only for local presentations and should be changed or the
demo records removed before deployment.
