# Anchor test report: repartie-evaluate@3

- Date: 2026-12-23T12:56:13.127Z
- Route: direct API call
- Model: claude-sonnet-5-5
- Test anchors: 10
- Cost: $0.0985
- Tolerance: every grade within 1 point, mean gap under 0.5 per criterion

## Mean gap per criterion

| Criterion  | Mean gap |
| ---------- | -------- |
| pertinence | 0.10     |
| ton        | 0.10     |
| concision  | 0.30     |
| effet      | 0.30     |
| technique  | 0.25     |

## Grades out of tolerance

None.

## All grades

| Anchor  | Criterion  | Expected | Got |
| ------- | ---------- | -------- | --- |
| test-01 | pertinence | 3        | 3   |
| test-01 | ton        | 3        | 3   |
| test-01 | concision  | 3        | 3   |
| test-01 | effet      | 2        | 2   |
| test-01 | technique  | 3        | 3   |
| test-02 | pertinence | 1        | 1   |
| test-02 | ton        | 1        | 1   |
| test-02 | concision  | 2        | 2   |
| test-02 | effet      | 1        | 0   |
| test-02 | technique  | 0        | 0   |
| test-03 | pertinence | 2        | 1   |
| test-03 | ton        | 1        | 1   |
| test-03 | concision  | 2        | 3   |
| test-03 | effet      | 1        | 1   |
| test-03 | technique  | 1        | 1   |
| test-04 | pertinence | 3        | 3   |
| test-04 | ton        | 2        | 2   |
| test-04 | concision  | 2        | 2   |
| test-04 | effet      | 2        | 2   |
| test-05 | pertinence | 1        | 1   |
| test-05 | ton        | 1        | 1   |
| test-05 | concision  | 2        | 2   |
| test-05 | effet      | 0        | 0   |
| test-06 | pertinence | 1        | 1   |
| test-06 | ton        | 1        | 1   |
| test-06 | concision  | 0        | 0   |
| test-06 | effet      | 0        | 0   |
| test-07 | pertinence | 3        | 3   |
| test-07 | ton        | 2        | 3   |
| test-07 | concision  | 3        | 3   |
| test-07 | effet      | 3        | 2   |
| test-08 | pertinence | 3        | 3   |
| test-08 | ton        | 3        | 3   |
| test-08 | concision  | 2        | 3   |
| test-08 | effet      | 2        | 2   |
| test-09 | pertinence | 3        | 3   |
| test-09 | ton        | 3        | 3   |
| test-09 | concision  | 3        | 3   |
| test-09 | effet      | 3        | 2   |
| test-09 | technique  | 3        | 2   |
| test-10 | pertinence | 1        | 1   |
| test-10 | ton        | 0        | 0   |
| test-10 | concision  | 2        | 3   |
| test-10 | effet      | 0        | 0   |
