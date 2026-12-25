# Anchor test report: repartie-evaluate@7

- Date: 2026-12-25T22:42:25.447Z
- Route: direct API call
- Model: claude-sonnet-5-5
- Test anchors: 30
- Cost: $0.3359
- Tolerance: every grade within 1 point, mean gap under 0.5 per criterion

## Mean gap per criterion

| Criterion  | Mean gap |
| ---------- | -------- |
| pertinence | 0.20     |
| ton        | 0.33     |
| concision  | 0.30     |
| effet      | 0.17     |
| technique  | 0.38     |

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
| test-02 | concision  | 2        | 3   |
| test-02 | effet      | 1        | 0   |
| test-02 | technique  | 0        | 0   |
| test-03 | pertinence | 2        | 1   |
| test-03 | ton        | 1        | 1   |
| test-03 | concision  | 2        | 2   |
| test-03 | effet      | 1        | 0   |
| test-03 | technique  | 1        | 1   |
| test-04 | pertinence | 3        | 3   |
| test-04 | ton        | 2        | 3   |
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
| test-11 | pertinence | 3        | 3   |
| test-11 | ton        | 3        | 3   |
| test-11 | concision  | 3        | 3   |
| test-11 | effet      | 3        | 3   |
| test-11 | technique  | 3        | 3   |
| test-12 | pertinence | 2        | 2   |
| test-12 | ton        | 1        | 2   |
| test-12 | concision  | 2        | 3   |
| test-12 | effet      | 1        | 1   |
| test-12 | technique  | 0        | 0   |
| test-13 | pertinence | 3        | 3   |
| test-13 | ton        | 3        | 3   |
| test-13 | concision  | 3        | 3   |
| test-13 | effet      | 3        | 3   |
| test-13 | technique  | 3        | 3   |
| test-14 | pertinence | 2        | 2   |
| test-14 | ton        | 2        | 2   |
| test-14 | concision  | 1        | 2   |
| test-14 | effet      | 1        | 1   |
| test-14 | technique  | 1        | 1   |
| test-15 | pertinence | 3        | 3   |
| test-15 | ton        | 3        | 3   |
| test-15 | concision  | 3        | 3   |
| test-15 | effet      | 3        | 3   |
| test-15 | technique  | 3        | 3   |
| test-16 | pertinence | 1        | 1   |
| test-16 | ton        | 0        | 0   |
| test-16 | concision  | 2        | 1   |
| test-16 | effet      | 0        | 0   |
| test-16 | technique  | 2        | 1   |
| test-17 | pertinence | 2        | 2   |
| test-17 | ton        | 2        | 3   |
| test-17 | concision  | 3        | 3   |
| test-17 | effet      | 2        | 2   |
| test-17 | technique  | 3        | 3   |
| test-18 | pertinence | 1        | 1   |
| test-18 | ton        | 0        | 0   |
| test-18 | concision  | 2        | 3   |
| test-18 | effet      | 0        | 0   |
| test-18 | technique  | 1        | 0   |
| test-19 | pertinence | 2        | 2   |
| test-19 | ton        | 2        | 1   |
| test-19 | concision  | 3        | 3   |
| test-19 | effet      | 1        | 1   |
| test-19 | technique  | 0        | 0   |
| test-20 | pertinence | 2        | 2   |
| test-20 | ton        | 1        | 2   |
| test-20 | concision  | 1        | 0   |
| test-20 | effet      | 1        | 1   |
| test-20 | technique  | 2        | 2   |
| test-21 | pertinence | 3        | 2   |
| test-21 | ton        | 3        | 3   |
| test-21 | concision  | 3        | 3   |
| test-21 | effet      | 2        | 2   |
| test-21 | technique  | 3        | 2   |
| test-22 | pertinence | 3        | 3   |
| test-22 | ton        | 3        | 3   |
| test-22 | concision  | 3        | 3   |
| test-22 | effet      | 2        | 2   |
| test-22 | technique  | 3        | 2   |
| test-23 | pertinence | 3        | 2   |
| test-23 | ton        | 3        | 2   |
| test-23 | concision  | 3        | 3   |
| test-23 | effet      | 2        | 2   |
| test-23 | technique  | 2        | 2   |
| test-24 | pertinence | 1        | 1   |
| test-24 | ton        | 1        | 1   |
| test-24 | concision  | 0        | 0   |
| test-24 | effet      | 0        | 0   |
| test-24 | technique  | 0        | 1   |
| test-25 | pertinence | 2        | 1   |
| test-25 | ton        | 0        | 1   |
| test-25 | concision  | 1        | 2   |
| test-25 | effet      | 1        | 1   |
| test-25 | technique  | 0        | 0   |
| test-26 | pertinence | 3        | 3   |
| test-26 | ton        | 3        | 3   |
| test-26 | concision  | 3        | 3   |
| test-26 | effet      | 2        | 2   |
| test-26 | technique  | 2        | 3   |
| test-27 | pertinence | 2        | 3   |
| test-27 | ton        | 3        | 3   |
| test-27 | concision  | 3        | 3   |
| test-27 | effet      | 2        | 2   |
| test-27 | technique  | 3        | 3   |
| test-28 | pertinence | 1        | 1   |
| test-28 | ton        | 1        | 2   |
| test-28 | concision  | 1        | 1   |
| test-28 | effet      | 0        | 1   |
| test-28 | technique  | 0        | 1   |
| test-29 | pertinence | 2        | 2   |
| test-29 | ton        | 2        | 3   |
| test-29 | concision  | 3        | 3   |
| test-29 | effet      | 2        | 2   |
| test-29 | technique  | 2        | 3   |
| test-30 | pertinence | 0        | 1   |
| test-30 | ton        | 1        | 1   |
| test-30 | concision  | 2        | 2   |
| test-30 | effet      | 0        | 0   |
| test-30 | technique  | 0        | 0   |
