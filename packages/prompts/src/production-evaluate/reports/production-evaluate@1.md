# Anchor test report: production-evaluate@1

- Date: 2026-12-22T17:27:03.460Z
- Route: direct API call
- Model: claude-sonnet-5-5
- Test anchors: 11
- Cost: $0.0541
- Tolerance: every grade within 1 point, mean gap under 0.5 per criterion

## Mean gap per criterion

| Criterion  | Mean gap |
| ---------- | -------- |
| exactitude | 0.36     |
| naturel    | 0.45     |
| registre   | 0.27     |

## Grades out of tolerance

None.

## All grades

| Anchor       | Criterion  | Expected | Got |
| ------------ | ---------- | -------- | --- |
| prod-test-01 | exactitude | 3        | 3   |
| prod-test-01 | naturel    | 3        | 3   |
| prod-test-01 | registre   | 3        | 2   |
| prod-test-02 | exactitude | 0        | 0   |
| prod-test-02 | naturel    | 3        | 3   |
| prod-test-02 | registre   | 3        | 3   |
| prod-test-03 | exactitude | 3        | 3   |
| prod-test-03 | naturel    | 3        | 2   |
| prod-test-03 | registre   | 3        | 3   |
| prod-test-04 | exactitude | 0        | 1   |
| prod-test-04 | naturel    | 0        | 1   |
| prod-test-04 | registre   | 2        | 2   |
| prod-test-05 | exactitude | 0        | 0   |
| prod-test-05 | naturel    | 0        | 0   |
| prod-test-05 | registre   | 1        | 1   |
| prod-test-07 | exactitude | 3        | 2   |
| prod-test-07 | naturel    | 2        | 2   |
| prod-test-07 | registre   | 0        | 0   |
| prod-test-08 | exactitude | 3        | 2   |
| prod-test-08 | naturel    | 2        | 2   |
| prod-test-08 | registre   | 3        | 2   |
| prod-test-09 | exactitude | 2        | 2   |
| prod-test-09 | naturel    | 1        | 2   |
| prod-test-09 | registre   | 2        | 2   |
| prod-test-10 | exactitude | 0        | 0   |
| prod-test-10 | naturel    | 0        | 1   |
| prod-test-10 | registre   | 2        | 2   |
| prod-test-11 | exactitude | 3        | 2   |
| prod-test-11 | naturel    | 3        | 2   |
| prod-test-11 | registre   | 3        | 2   |
| prod-test-12 | exactitude | 0        | 0   |
| prod-test-12 | naturel    | 0        | 0   |
| prod-test-12 | registre   | 2        | 2   |
