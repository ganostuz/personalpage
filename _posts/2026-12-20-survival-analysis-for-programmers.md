---
date: 2026-12-20 14:00:00 +0100
title: Survival analysis for programmers
description: Censoring explained on a tiny made-up dataset you can check by hand, and where the Poisson process and the exponential distribution fit in.
topic: Healthcare informatics
published: true
---

If you come from programming, "how long until something happens" sounds like a simple average. How long until a server fails, a user cancels a subscription, or a patient's disease returns. Compute the mean time, done.

It is not that simple, because the most important rows in such a dataset are the ones where the thing *has not happened yet*. Survival analysis is the set of methods built around exactly that problem. I use it in my work with clinical data, but the core idea fits in one small table.

## The data are incomplete on purpose

Here is a **made-up** study of eight patients, followed for up to 15 months. `event = 1` means the event we study happened; `event = 0` means we stopped watching before it did.

| Patient | Months followed | Event | What happened |
| --- | ---: | ---: | --- |
| `P1` | 3 | 1 | event |
| `P2` | 5 | 0 | moved away |
| `P3` | 6 | 1 | event |
| `P4` | 8 | 1 | event |
| `P5` | 10 | 0 | study ended for them |
| `P6` | 12 | 1 | event |
| `P7` | 12 | 0 | lost to follow-up |
| `P8` | 15 | 0 | study ended |

The rows with `event = 0` are **censored**. We know that `P2` was fine for 5 months. We do not know what happened after.

## Two tempting mistakes

**Mistake 1: drop the censored rows.** Then only `P1`, `P3`, `P4` and `P6` remain, and every one of them had the event. The data now say the event is certain, which is absurd: four people were still event-free when we lost track of them.

**Mistake 2: treat censored rows as "survived".** Then 4 of 8 had the event, so 50 % "survived 15 months". But `P2` was only watched for 5 months. Counting them as a 15-month survivor invents ten months of data.

> A censored row is not missing data and not a success. It is a partial answer: "at least this long".

## The Kaplan–Meier idea

The trick is to never ask about the whole period at once. Instead, at each moment an event happens, ask: *of the people still being watched right now, what fraction got through this moment?* Then multiply those fractions together.

| Month | Still watched | Events | Fraction getting through | Survival so far |
| ---: | ---: | ---: | --- | ---: |
| 3 | 8 | 1 | 7 / 8 | 0.875 |
| 6 | 6 | 1 | 5 / 6 | 0.729 |
| 8 | 5 | 1 | 4 / 5 | 0.583 |
| 12 | 3 | 1 | 2 / 3 | 0.389 |

Look at month 6: only six people are still being watched, because `P2` left at month 5. `P2` counted fully while we could see them, and simply stops counting after. That is how censored rows contribute without being invented or thrown away.

The estimated probability of staying event-free for 12 months is about **39 %**, and the median time to the event is 12 months: the first point where the curve drops to 0.5 or below.

## The same thing in R

```r
library(survival)

d <- data.frame(
  months = c(3, 5, 6, 8, 10, 12, 12, 15),
  event  = c(1, 0, 1, 1, 0, 1, 0, 0)
)

fit <- survfit(Surv(months, event) ~ 1, data = d)
summary(fit)   # the table above
plot(fit, xlab = "Months", ylab = "Event-free")
```

`Surv(months, event)` is the whole idea in one call: a time, and a flag that says whether that time is an ending or just the last time we looked.

## Where Poisson and the exponential come in

Kaplan–Meier makes no assumption about the shape of the curve. The simplest model that does is the **Poisson process**: events happen at random, at a constant rate `λ` (lambda), and the process has no memory. Two facts follow from it:

- The **number of events** in a stretch of time `t` follows a Poisson distribution with mean `λt`.
- The **waiting time** until an event follows an exponential distribution. The probability of still waiting at time `t` is `S(t) = e^(−λt)`, the mean wait is `1 / λ`, and the median is `ln 2 / λ`.

They are two views of the same process: one counts events in a fixed time, the other measures time until an event.

"No memory" means the risk is constant. A patient who has been event-free for ten months has exactly the same chance of an event next month as a patient on their first day.

Censoring fits this model naturally. Every patient contributes the time they were watched, whether it ended with an event or not, and the rate is estimated as:

<aside class="article-callout">
  <p><strong>rate = events / total time at risk.</strong> In our data that is 4 events over 3 + 5 + 6 + 8 + 10 + 12 + 12 + 15 = 71 patient-months, so <code>λ ≈ 0.056</code> events per patient-month.</p>
</aside>

If that looks familiar, it is the same "cases per 1,000 person-years" incidence rate used throughout epidemiology. It is also why Poisson regression, with the log of each person's time at risk as an offset, is a close relative of survival models.

Putting the rate into the exponential curve:

| | Kaplan–Meier | Exponential model |
| --- | ---: | ---: |
| Event-free at 12 months | 0.389 | 0.509 |
| Median time to event | 12 months | 12.3 months |

With eight patients neither number is precise, but the difference shows the assumption at work. The exponential model believes the risk is the same in every month; Kaplan–Meier just follows the data. For many diseases the risk is not constant: it can rise with age or be highest right after a diagnosis. Plotting both curves on top of each other is a quick check of whether a constant rate is a reasonable simplification.

```r
rate <- sum(d$event) / sum(d$months)   # 4 / 71
exp(-rate * 12)                        # 0.509

fit_exp <- survreg(Surv(months, event) ~ 1, data = d, dist = "exponential")
exp(coef(fit_exp))                     # mean time to event, 1 / rate = 17.75 months
```

## Where it goes from here

Kaplan–Meier describes one group. To compare groups or ask which factors change the risk, the usual next step is the Cox proportional hazards model, which handles censoring in the same spirit.

<aside class="article-callout">
  <p><strong>For programmers:</strong> the same reasoning applies to churn, hardware failures, or time to first purchase. Any "time until" question where some users have not churned <em>yet</em> is a survival problem.</p>
</aside>
