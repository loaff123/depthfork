# DepthFork

[Explore the Chisholm Lake core · 交互查看岩芯年代](https://loaff123.github.io/depthfork/)

At 37.5 cm in Chisholm Lake core CHIS19, two published age windows miss each other by 251 years. Which combinations of dates can a single age–depth curve satisfy? At an unmeasured layer, can there be a gap between two plausible age ranges?

DepthFork finds the largest number of windows that can hold together. It keeps every possible age at each requested depth among the best-fitting histories. Select an endpoint to see a full history attaining it. You can change the sedimentation time limits and permit one hiatus anywhere in the core.

## Try the split at 77.5 cm

With the example assumptions, six of seven windows fit. The possible ages at 77.5 cm are **2156.75–2355.5** and **3132–3333.5** years BP. Interpolating across the gap would include impossible ages. Switch between the ranges to see the jump move to the opposite side of the probe. Use **Apply the shortest hiatus**, then **No hiatus**, to compare the threshold with continuous deposition.

These are hard-constraint scenarios. BP here means 1950 minus the published signed calendar year. The chosen rates and hiatus allowance are hypothetical. The interval endpoints carry no probability or measurement precision claim. The example uses a subset of the study's evidence. It cannot establish a geological hiatus or invalidate a measurement.

## Offline CLI

Use Node.js 22.12 or newer. The solver needs no installation or network access.

```sh
node cli.mjs > result.json
node cli.mjs --verify result.json
node -p 'require("./result.json").knots.find(k => k.depth === 77.5).ranges'
# [ [ 2156.75, 2355.5 ], [ 3132, 3333.5 ] ]
node -p 'JSON.stringify(require("./result.json").input,null,2)' > core.json
node cli.mjs core.json > replay.json
```

Edit core.json or paste it under **Edit data**. Each record has a unique name, a depth in cm and an inclusive age window in years BP. The browser recomputes pasted reports. Use the CLI to check the complete exported result. Processing stays on the device. Review names and input before sharing an export.

## Reproduce the tests and static site

```sh
npm test
BENCH=1 npm test
# Optional browser checks with a system Chromium
npm ci --ignore-scripts --no-audit --no-fund
CHROMIUM=/usr/bin/chromium BROWSER=1 npm test
# Serve the site on http://127.0.0.1:8080/depthfork/
sh build.sh
python3 -m http.server 8080 --directory dist --bind 127.0.0.1
```

The build takes a fresh directory, defaulting to dist/depthfork. Browser checks save screenshots and reports under dist/screens. The greedy baseline accepts each still-compatible date in shallow-to-deep order. It scores five on this file and six if the order within depths is reversed. The exact method also identifies which matches are unavoidable and how small a jump suffices.

[Technical report and input limits](REPORT.md) · [Acceptance](ACCEPTANCE.md) · [Raw comparisons](tests/results.json) · [License and full citation](LICENSE)

Software and synthetic example under MIT. Seven rows adapted from [Mackay et al. 2026, PANGAEA.993067](https://doi.org/10.1594/PANGAEA.993067) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Depths and signed calendar endpoints were converted to cm and years BP. Retain this credit and indicate changes if redistributing the data.

## 简体中文

奇泽姆湖 CHIS19 岩芯在 37.5 厘米深处有两组测年结果，区间之间相差 251 年。DepthFork 在给定每厘米沉积耗时和最多一次沉积间断的条件下，计算一条年代曲线最多能同时满足多少条记录，并列出所有最优曲线在指定深度的可行年代区间。

默认示例在 77.5 厘米处有两个独立区间。切换区间及端点可查看对应的完整年代路径。点击“应用最短间断”，再与“无间断”比较。浅层优先的贪心法得到五条相容记录，调换同深度记录的处理顺序后也能得到六条。精确求解还能区分全部、部分或没有最优路径满足的记录。

运行上方 Node.js 命令即可离线复现。网页支持编辑输入、导出 JSON 和切换中英文。使用 `node cli.mjs --verify result.json` 复核报告，使用 `BENCH=1 npm test` 重跑穷举与压力测试。

示例将公开的公历年换算为 1950 减去原始带符号年份。区间按硬约束处理，不代表概率分布。沉积耗时和间断上限是人为设定。计算只使用原研究的部分证据，不能据此推断发生过沉积间断或认定某条测年有误。代码采用 MIT 许可。再分发数据时请按上述 CC BY 4.0 保留署名和修改说明。
