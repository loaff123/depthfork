# What an age conflict can tell us

Pollen A spans 1532–1688 BP. Birch B at the same depth spans 1058–1281 BP. Their disjoint windows immediately bound the score by six. At 55 cm, the plant window ends at 1527 BP, younger even than the youngest pollen endpoint. A history meeting six windows therefore needs Birch B. This explains why shallow-first acceptance of Pollen A is costly.

Age–depth tools such as [Bacon](https://cran.r-project.org/package=rbacon) model sedimentation times and hiatus assumptions. [OxCal](https://c14.arch.ox.ac.uk/oxcal3/example.htm) illustrates statistical sequence modelling. The question here is narrower. If we enforce the supplied ranges as closed windows, how much agreement is mathematically possible? This deterministic calculation omits calibration densities, priors, correlated errors, reservoir corrections and the additional lead dates in the [original study](https://doi.org/10.1016/j.quascirev.2026.110193). It neither recalibrates radiocarbon determinations nor estimates the most probable age.

## File contract

Use one UTF-8 JSON object containing exactly these fields. Use unique keys and ordinary decimal values. Checks apply after standard JavaScript JSON parsing.

| Field | Allowed values |
|---|---|
| minRate, maxRate | Whole years per centimetre, 0 through 1000, in ascending or equal order |
| hiatus | Upper bound in years for the one optional jump, 0–100000 in steps of 0.25 |
| probe | Depth in centimetres between the shallowest and deepest records, on a 0.25 cm step |
| records | 1–120 objects with name, depth, lo and hi. Each is worth one match, even at shared depths. |
| name | Distinct trimmed nonempty label of up to 40 UTF-16 units without control, format or surrogate code points |
| depth | 0–10000 cm on a 0.25 cm step |
| lo, hi | Inclusive whole years BP, −10000 through 1000000, lo ≤ hi |

The command line reads regular files up to 8 MiB. The browser editor accepts at most 8,388,608 UTF-16 units. An export includes the input. Verification requires exact equality with a fresh solve. It cannot authenticate the data source. Distinct labels for identical windows give them extra weight. There is no implicit surface age or absolute date bound on the output.

## From inequalities to all optimal ages

1. Group equal depths and add the probe if absent. Between successive depths separated by d, the age increase must lie in [minRate × d, maxRate × d]. At most one edge may add a jump between zero and hiatus. Every admissible step has a realisation by linear accumulation with an optional upward age step in that open gap.
2. For each direction, store the sets of ages reaching at least k matches under a budget of j jumps, j in {0,1}. The initial level zero is the real line. Propagation adds the step interval to each component, reversing signs for a backwards pass. At budget one take the union of carrying the budget and spending it from a zero-budget prefix. For each observation W at the present depth, the updated set at k is the previous set at k united with the intersection of W and the previous set at k−1. Both alternatives are attainable. By induction this stores exactly every allowed age at that level.
3. The largest surviving level is the score. At each depth, split that score between the inclusive prefix and the incoming suffix which excludes local observations. Give the jump allowance to either side. Intersect the two age sets for each split and union the results. These projections are exact since the two paths can be concatenated at a common age. A window is always met if it contains its full projection, never met if disjoint, otherwise sometimes met. The projections cannot be chosen independently.
4. Every probe component has two endpoint paths in witnesses. Trace outward using the surviving sets and subtract actual matches. Prefer a continuous step, then choose the lowest feasible neighbouring age. The jump is any unavoidable excess over the maximum ordinary rise on the chosen edge. The chart places it midway for illustration. The location within an edge is unidentified. Evenly spaced horizons help separate near-coincident depths. Switch to linear depth for actual spacing. Consult the numerical ranges for narrow components.
5. To find the minimum jump for the optimum, keep both outer paths continuous and test each possible cut. For each score split, shift the left set to the right depth with an ordinary step. Find the smallest nonnegative translation into the right set. For a shifted interval [a,b], skip targets ending below a. If the first remaining target starts at c, the cost is max(0,c−b). This is exact because the sets are ordered. Entry i of cutMinimum corresponds to the edge after knot i, with null for an infeasible cut under the cap. Zero means no jump is needed. The least over cuts gives minimumJump, or zero when the no-jump score already suffices.

All endpoints are multiples of one quarter in the stated input domain, exactly representable in binary floating point. Interior ages vary continuously. The solver merges only overlapping or touching closed intervals. For n records, each bound originates from a measured endpoint translated by cumulative rate limits and at most one jump limit in one direction. There are O(n) endpoints per level. Storing all levels at all depths takes O(n³) space in the worst case. Merge sorting costs up to O(n³ log n) overall. Very fragmented inputs can cost more time and memory than the measured examples, especially when rendering all intervals. Calculations are synchronous.

## Example and comparisons

The CHIS19 assumptions are illustrative, with a lower limit of 5 yr/cm, upper limit of 70 yr/cm and maximum jump of 1100 years. At 76.75 cm both dates require an age no older than 2303. At 78 cm the minimum is 3167. Their difference exceeds 1.25 × 70 by **776.5 years**. The solver exhibits paths attaining the six-match score at exactly that threshold. The displayed endpoint history can use a larger jump.

| Maximum yr/cm | Jump cap yr | Score | Minimum jump for score | Greedy in file order |
|---:|---:|---:|---:|---:|
|70|0|5|0|4|
|70|776.25|5|0|4|
|70|776.5|6|776.5|5|
|70|1100|6|776.5|5|
|700|0|6|0|5|

At the default probe, 2700 BP lies inside the overall minimum-to-maximum span but in neither attainable interval. An envelope joining the extremes would fill 776.5 years of excluded ages. This result depends on the assumptions. The last row uses an intentionally wide limit to show that a hiatus is not uniquely implied by the dates.

The online baseline processes one record at a time and retains it whenever the entire retained subset stays feasible. It uses the same dates and jump and rate budgets. In the [24 sensitivity comparisons](tests/results.json), the exact count beats shallow-first in 22. The best of shallow-first, reversed same-depth order and deep-first ties the optimum in all 24. This is a sensitivity sweep on one core. It does not measure performance across sites. In the separate four-record synthetic case shallow-first scores one versus three. No speed advantage over greedy is claimed.

## Reproduction and review

* [Oracle](tests/oracle.mjs) uses a bit mask and a fixed jump edge, then intersects convex bounds in both directions. It computes the minimum jump from pair deficits across the cut. Seed 1976773039. Across two examples, seven adversarial and 360 random cases, [21,991 subsets and 108,265 chains](tests/enumeration.json) agreed on scores, classifications, cut thresholds and 1,558 projected knots. All 1,144 endpoint paths passed direct checks. There were 145 disconnected probes and 89 baseline losses.
* [Boundary tests](tests/check.mjs) move the probe across 233 positions, check tie-order invariance, exact thresholds and 19 invalid inputs. The shell test damages the first endpoint history by 1000 years, expects verification to fail and replays the undamaged input.
* [Benchmark](tests/bench.mjs) seed 605192, Node 24.22.3 on Linux x64, AMD EPYC 9V74. One timed solve per synthetic case on one JavaScript thread. The mixed 120-record core took 167 ms with 102 matches against 64 greedy. A fixed-rate case with mutually incompatible windows took 75 ms, returning 14,520 interval components across 121 depths and 240 verified endpoint paths. Process peak RSS including the sensitivity sweep was 149,348 KiB. The large cases test feasibility and invariants. Exhaustive verification is confined to small cases.
* Independent review prompted explicit jump-location caveats and a long-chart scroll test. [Browser tests](tests/browser.mjs) exercise a real project subpath, both languages, numeric and slider controls, invalid input recovery, tall charts, keyboard and touch emulation, downloads, resource failures, console and axe. No physical device or screen-reader coverage claim.

## Provenance

Mackay, Helen; Whelton, Helen; Reuther, Joshua; Potter, Ben; Edwards, Mary; Henderson, Andrew; Bull, Ian; Baldwin, Elinor; Clarke, Charlotte; Mayfield, Roseanna; Davies, Kimberley L; Van Hardenbroek, Maarten; Bigelow, Nancy H (2026): 14C age determination of Chisholm Lake, Alaska (sediment core CHIS19) [dataset]. PANGAEA, https://doi.org/10.1594/PANGAEA.993067

[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Columns 2, 7 and 8 from the tab-delimited export form [windows.tsv](tests/windows.tsv). The CHIS19 records follow source order. Depth in metres becomes centimetres. For numeric calendar endpoints a ≤ b, use [1950−b, 1950−a] without any extra year-zero correction. The interval hull and equal weighting are choices in this experiment. Only the seven dated windows enter the model.

Optional source check from the project root, with network access.

```sh
curl -fsSL 'https://doi.pangaea.de/10.1594/PANGAEA.993067?format=textfile' -o dist-source.txt
node tests/source.mjs dist-source.txt
```

The original fetched file had SHA-256 3a2dd8921ffd70e9009979edc177adc40c51c631be6715d2068da7ce686976b6. The column check tolerates changes in unrelated metadata. The offline tests use the bundled extract.

Code and original synthetic cases are MIT licensed. Test tools only include Playwright and playwright-core (Apache-2.0), axe-core (MPL-2.0) and optional fsevents (MIT). None ship in the static app. No tracking, server component or external artwork is used.
