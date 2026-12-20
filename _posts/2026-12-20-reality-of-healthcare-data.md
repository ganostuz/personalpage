---
date: 2026-12-20 13:00:00 +0100
title: The reality of healthcare data
description: At school we usually learn on tidy data. Reality is different, though. Data are nearly always messy.
topic: Healthcare informatics
published: true
---

A data analyst's journey starts and ends with data. We work with them, we swear at them, and we are thankful for them.

At school we are taught how to apply various methods, how to clean a dataset and a myriad of other things. The data we practise on are usually tidy. But one thing is rarely said out loud: how to *understand* the data. Real data are nearly always messy, and you cannot analyse what you do not understand. This is how I approach it before any analysis starts.

## Start with the data owner

To truly understand the data you have at hand, first talk to their owner. If there is no owner, look for anything that explains them: records, comments, logs. Without that context, data are just strings and numbers with no clear meaning and no clear relationships.

Let me demonstrate quickly:

| Code | Patients_num |
| --- | ---: |
| `C43` | 356 |
| `C30` | 90 |
| `C30s` | 12 |

An easy table to read, isn't it? A clear ICD code and the number of patients who have it. Except that it is not that clear:

- Is `Code` really an ICD-10 code, or some adjusted version of it?
- Is `C30s` just a typo, or what exactly is it? `C30` is a malignant neoplasm of the nasal cavity and middle ear, but `C30s` is not a valid ICD-10 code. It might be a shorthand for the whole `C30`–`C39` block, or something else entirely.
- `Patients_num` is the number of patients over what period of time?
- And which patients? Those who have the diagnosis now, or those who ever had it?

> Even in a table this simple, there are several questions that only the owner of the data can answer.

## Visualize it

We humans are creatures of observation. They say the eyes are the windows to the soul, so let us look at our data through those windows, with a little help from plots and charts.

Plots tell you a lot about your dataset without you having to read the command line output all the time. They also help a great deal when you present to someone: you have more time to explain your idea when nobody is trying to figure out what those random numbers mean.

Even the simplest bar plot of the table above takes only a few lines in R with ggplot2:

```r
library(ggplot2)

codes <- data.frame(
  code = c("C43", "C30", "C30s"),
  patients = c(356, 90, 12)
)

ggplot(codes, aes(x = code, y = patients)) +
  geom_col() +
  labs(x = "Diagnosis code", y = "Number of patients")
```

A bar labelled `C30s` standing next to `C30` is much harder to overlook than one row in a long table.

## One column, one type of data

I really like the [tidy data](https://www.jstatsoft.org/article/view/v059i10) philosophy described by Hadley Wickham and used in the R tidyverse, and I try to follow it whenever I tidy up a dataset.

<aside class="article-callout">
  <p><strong>Tidy data in three rules:</strong> each column is one variable, each row is one observation, and each cell is one value.</p>
</aside>

Real datasets often break these rules. As the way the data were stored changed over time, the number of columns changed with it, and now we have shifted or duplicated data. We must look at the data and hunt for these inconsistencies.

## Make it uniform

Once you understand what your data are, make them uniform. In many cases, a value was measured by one device for some time, and then the device changed, or its configuration changed, or something else did. Sometimes these changes are scattered all over the dataset. We need to make the values uniform across columns, so that the same quantity means the same thing everywhere.

Here is a made-up example. Haemoglobin was recorded in g/dL until a new analyser started reporting it in g/L:

| Date | Haemoglobin | Device |
| --- | ---: | --- |
| `2019-03` | 13.5 | A |
| `2021-07` | 135 | B |

Without knowing about the device change, the second value looks like an error or a tenfold jump. After converting everything to one unit, the values can be compared:

| Date | Haemoglobin (g/L) |
| --- | ---: |
| `2019-03` | 135 |
| `2021-07` | 135 |

## `NA` may have meaning

Do not just remove or impute `NA` values. They may carry meaning: the death of a patient, for example, or a change in the measurement method. That is certainly information, and it does not deserve to be removed. Before you decide what to do with a missing value, ask *why* it is missing.

Another made-up example: two patients have no weight recorded at their third visit.

| Patient | Visit 3 weight | Why it is missing |
| --- | ---: | --- |
| `P01` | `NA` | the patient died before the visit |
| `P02` | `NA` | the scale was broken that day |

Both cells look the same, but they mean very different things. Imputing a weight for `P01` would invent a measurement for someone who could not have been measured.

## The real beginning

Now we have a dataset that is reasonably clean and understandable. Before any analysis, I make sure that:

1. I have talked to the owner of the data, or found records that explain it.
2. I have looked at the data through plots, not just through raw numbers.
3. Each column holds one type of data.
4. Values are uniform across the whole dataset.
5. Every `NA` has been understood before it was removed or imputed.

With that done, we can present a basic overview of the data to anyone and start our analysis on solid ground. What we do from here depends on the goal, and that is a story for another article. Everything up to this point was not the analysis. It was its **real beginning**.
