# ProcureVision

A self-contained procurement control tower for transformer component orders.

## Run locally

From the repository root:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Features

- Purchase-order dashboard with risk and lead-time metrics
- Component-category supplier selection
- Rule-based lead-time and delivery-risk estimates
- Browser-local order storage
- Order traceability details and milestone tracking
- Supplier performance comparisons within component categories
- QR codes for order identifiers

This is a frontend prototype using mock data and local browser storage. Replace the rule-based estimation and seed supplier data with validated historical ERP data and a trained model for production use.