# yyiixxin-maker

我把交易系统里遇到的问题拆成可以运行、比较和复查的小实验。下面三个项目分别从配送、检索和交易一致性入手。

## [BridgeRoute](https://github.com/yyiixxin-maker/bridge-route)　城市配送优化

一座桥临时封闭，有限的车辆怎样在规定时间内多送几站？Rust 求解器可以编译成 WebAssembly，直接在浏览器里调整条件、查看路线和回放行程。

[打开地图](https://yyiixxin-maker.github.io/bridge-route/) · [看一个启发式算法失手的例子](https://yyiixxin-maker.github.io/bridge-route/?scene=counterexample) · [500 组小规模对照实验](https://github.com/yyiixxin-maker/bridge-route/blob/main/ALGORITHMS.md)

[![BridgeRoute 城市配送路线](https://raw.githubusercontent.com/yyiixxin-maker/bridge-route/main/docs/preview.png)](https://yyiixxin-maker.github.io/bridge-route/)

## [Retrieval Diff](https://github.com/yyiixxin-maker/retrieval-diff)　中英文检索评测

给 BM25 加上多语种向量检索之后，哪些问题的正确文档反而排得更靠后？这个 Python 工具可以比较不同排序方案、查看相关文档原文，并将质量下降接入 CI。

[查看交互评测](https://yyiixxin-maker.github.io/retrieval-diff/) · [看一个排名退步的例子](https://yyiixxin-maker.github.io/retrieval-diff/?a=e5&b=rrf&q=q17) · [评测方法](https://github.com/yyiixxin-maker/retrieval-diff/blob/main/METHODOLOGY.md)

[![Retrieval Diff 排名对比](https://raw.githubusercontent.com/yyiixxin-maker/retrieval-diff/main/docs/preview.png)](https://yyiixxin-maker.github.io/retrieval-diff/)

## [TradeFlow](https://github.com/yyiixxin-maker/mall-swarm-tradeflow)　商城交易可靠性

在开源 mall-swarm 的基础上，围绕重复提交、库存竞争、支付与关单并发和消息重试进行二次开发。后端使用 Java、Spring Cloud、MySQL 和 RabbitMQ。

[交易可靠性报告](https://github.com/yyiixxin-maker/mall-swarm-tradeflow/blob/main/TRADEFLOW_RELIABILITY_REPORT.md) · [联调记录](https://github.com/yyiixxin-maker/mall-swarm-tradeflow/blob/main/E2E_TEST_REPORT.md)

## 学习记录

[llm-learning](https://github.com/yyiixxin-maker/llm-learning) 收集 PyTorch、CUDA 和大模型学习过程中的脚本与实验输出。
