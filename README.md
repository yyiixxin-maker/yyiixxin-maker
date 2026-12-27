<a href="https://yyiixxin-maker.github.io/bridge-route/"><img src="https://cdn.jsdelivr.net/gh/yyiixxin-maker/yyiixxin-maker@main/assets/routes.svg" width="100%" alt="yyiixxin-maker · 后端开发、信息检索与路径优化。点击查看 BridgeRoute 早班场景的 18 站配送路线"></a>

我从商城后端做起，把下单、搜索和配送中遇到的问题做成可以复现的实验。

### 技术栈

<p align="center">
  <img src="https://cdn.jsdelivr.net/gh/yyiixxin-maker/yyiixxin-maker@main/assets/services.svg" width="410" alt="Java、Spring、MySQL、Redis、RabbitMQ、Vue">
  <img src="https://cdn.jsdelivr.net/gh/yyiixxin-maker/yyiixxin-maker@main/assets/engineering.svg" width="410" alt="Python、PyTorch、Rust、WebAssembly、TypeScript、GitHub Actions">
</p>

### 精选项目

**[BridgeRoute](https://github.com/yyiixxin-maker/bridge-route)　城市配送优化**　<sub>Rust · WebAssembly · TypeScript</sub><br>
中桥封闭时，同样三辆车，优化方案比就近派送多送了 **3 站**，少跑了 **11.4 公里**。<br>
[试算封桥场景](https://yyiixxin-maker.github.io/bridge-route/?scene=rush) · [查看八站反例](https://yyiixxin-maker.github.io/bridge-route/?scene=counterexample) · [500 组对照实验](https://github.com/yyiixxin-maker/bridge-route/blob/main/ALGORITHMS.md)

**[Retrieval Diff](https://github.com/yyiixxin-maker/retrieval-diff)　中英文检索评测**　<sub>Python · BM25 · E5</sub><br>
在 60 道自编题上，BM25 与 E5 融合后的平均 nDCG@5 高于 E5，但有 **5 道题** 得分下降。<br>
[打开交互报告](https://yyiixxin-maker.github.io/retrieval-diff/) · [追踪排名下降](https://yyiixxin-maker.github.io/retrieval-diff/?a=e5&b=rrf&q=q17) · [评测方法](https://github.com/yyiixxin-maker/retrieval-diff/blob/main/METHODOLOGY.md)

**[TradeFlow](https://github.com/yyiixxin-maker/mall-swarm-tradeflow)　商城交易可靠性**　<sub>Java · Spring Cloud · MySQL</sub><br>
基于 mall-swarm 二次开发。用 MySQL 条件更新预留库存，给订单加行锁来协调支付与关单，再通过事务 Outbox 和 RabbitMQ 重试投递失败的消息。<br>
[交易可靠性报告](https://github.com/yyiixxin-maker/mall-swarm-tradeflow/blob/main/TRADEFLOW_RELIABILITY_REPORT.md) · [端到端联调记录](https://github.com/yyiixxin-maker/mall-swarm-tradeflow/blob/main/E2E_TEST_REPORT.md)

<p align="center">
  <a href="https://yyiixxin-maker.github.io/bridge-route/"><img src="https://yyiixxin-maker.github.io/bridge-route/preview.png" width="410" alt="打开 BridgeRoute 配送路线地图"></a>
  <a href="https://yyiixxin-maker.github.io/retrieval-diff/"><img src="https://yyiixxin-maker.github.io/retrieval-diff/preview.png" width="410" alt="打开 Retrieval Diff 逐题排名对比"></a>
</p>

### 公开项目贡献

<!-- snapshot -->

<p align="center">
  <a href="https://github.com/yyiixxin-maker#js-contribution-activity-description"><img src="https://cdn.jsdelivr.net/gh/yyiixxin-maker/yyiixxin-maker@9e1019a0d94448cbd7d69f03df4ed69e873a8005/assets/activity.svg" width="410" alt="参与仓库 9，代码提交 28"></a>
  <a href="https://github.com/yyiixxin-maker#js-contribution-activity-description"><img src="https://cdn.jsdelivr.net/gh/yyiixxin-maker/yyiixxin-maker@9e1019a0d94448cbd7d69f03df4ed69e873a8005/assets/pulls.svg" width="410" alt="发起 PR 7，已合并 PR 3"></a>
</p>

<sub>2026.01.01 – 2026.12.27 · 不含主页维护 · [更新记录](https://github.com/yyiixxin-maker/yyiixxin-maker/actions/workflows/contributions.yml) · [实时贡献](https://github.com/yyiixxin-maker#js-contribution-activity-description)</sub>

<!-- /snapshot -->

### 学习记录

[llm-learning](https://github.com/yyiixxin-maker/llm-learning) 记录我在笔记本上跑 PyTorch 和 CUDA 的实验，包括 [CPU 与 GPU 矩阵乘法的原始输出](https://github.com/yyiixxin-maker/llm-learning/blob/main/reports/day02_gpu_matmul.txt)。

### 跨领域项目

| 领域 | 源码 | 在线实验 |
| --- | --- | --- |
| 计算机图形学 | [Raster Peel](https://github.com/yyiixxin-maker/raster-peel) · TypeScript | [点选灯塔上的像素，看 4 个采样点如何决定颜色](https://yyiixxin-maker.github.io/raster-peel/) |
| 存储系统 | [Tornlog](https://github.com/yyiixxin-maker/tornlog) · Rust | [给日志补上 1 字节，观察整批修改同时生效](https://yyiixxin-maker.github.io/tornlog/) |
| 天文数据分析 | [Foldlight](https://github.com/yyiixxin-maker/foldlight) · Python | [对照 Kepler 两季观测，检验约 2.205 天的凌星周期](https://yyiixxin-maker.github.io/foldlight/) |
| 编译原理 | [Unitspan](https://github.com/yyiixxin-maker/unitspan) · Go | [找出 Wh 和 W 相加的量纲错误，改写公式计算续航](https://yyiixxin-maker.github.io/unitspan/) |
