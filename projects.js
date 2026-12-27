// Orbit elements: radius, initial azimuth (degrees), projected diameter, portrait azimuth.
const projects = [
  {
    id:'bridge-route', name:'BridgeRoute', theme:'城市配送优化', accent:'#85d7ff', orbit:[352,219,111,224],
    stack:['Rust','TypeScript','WebAssembly'], demo:'配送地图',
    intro:'中桥封闭，三辆车还能按时送到几站？在虚构的澜湾市，尝试更改桥梁、站点和车辆载重，比较不同调度策略。',
    insight:'我把送达站数放在里程之前。中桥施工时，优化方案比就近派送多送 3 站，路程还少了 11.4 公里。在八站反例中，多送一站反而需要多跑一段路。',
    doc:['ALGORITHMS.md','求解与验证']
  },
  {
    id:'retrieval-diff', name:'Retrieval Diff', theme:'中英文检索评测', accent:'#74ead4', orbit:[225,7,64,36],
    stack:['Python','BM25','E5','RRF'], demo:'检索报告',
    intro:'同一句口语提问，换个搜索方法，正确答案会排在第几？把两份检索结果并排放好，逐条核对排名和原文。',
    insight:'在 60 道自编题里，融合检索的平均 nDCG@5 比 E5 高了 0.0124，但有 5 道题得分下降。这组小样本还不足以判断线上流量会不会受益。',
    doc:['METHODOLOGY.md','评测方法']
  },
  {
    id:'mall-swarm-tradeflow', name:'TradeFlow', theme:'商城交易系统', accent:'#ffac77', orbit:[482,264,75,330],
    stack:['Java','Spring Cloud','MySQL','RabbitMQ','Vue 3','uni-app'],
    intro:'支付成功和超时关单同时发生时，哪一方能改变订单？基于 mall-swarm 二次开发，把下单、预留库存和支付回调串成可验证的交易流程。',
    insight:'下单用请求键防重，扣库存前先检查余量。支付回调与关单共用订单行锁，延迟消息发送失败时，由事务 Outbox 保留记录并重试。仓库也包含管理后台和移动商城。',
    doc:['TRADEFLOW_RELIABILITY_REPORT.md','可靠性报告']
  },
  {
    id:'foldlight', name:'Foldlight', theme:'系外行星凌星分析', accent:'#ffce8a', orbit:[482,321,108,67], ring:true,
    stack:['Python','NumPy','Kepler'], demo:'折叠曲线',
    intro:'仅凭 33 天的恒星亮度记录，能预报几个月后的变暗时刻吗？用开普勒望远镜对 HAT-P-7 的观测数据，寻找行星周期性遮住恒星的痕迹。',
    insight:'只用第一季度搜索，得到 2.2045633 天的周期。把周期锁定后再看第三季度，38 个有观测的预测窗口内，平均变暗 5,856 ppm。试着给周期加上 5 分钟，看看误差怎样累积。',
    doc:['METHOD.md','计算方法']
  },
  {
    id:'raster-peel', name:'Raster Peel', theme:'软件光栅化', accent:'#c8a5ff', orbit:[482,63,98,150], ring:true,
    stack:['TypeScript','Canvas','MSAA'], demo:'像素追踪器',
    intro:'灯塔上红白条纹的交界处，为什么会出现第三种颜色？在 CPU 上从三角形开始绘制整座小岛，逐层拆开一个像素的生成过程。',
    insight:'灯塔岛由 5,459 个三角形构成。选中一个像素就能检查每个采样点的颜色、深度和被挡住的片元。切换到透视棋盘，还可以观察插值方式如何改变纹理。',
    doc:['PIPELINE.md','渲染管线']
  },
  {
    id:'tornlog', name:'Tornlog', theme:'嵌入式键值存储', accent:'#ff9b9f', orbit:[352,124,85,146],
    stack:['Rust','WebAssembly'], demo:'恢复实验室',
    intro:'如果断电前只差一个字节就能写完，重启后能读到哪些键？在追加式日志里移动截断位置，检查一批修改如何一起生效。',
    insight:'示例日志的第三批操作包含两次写入和一次删除。只保留 173 字节时，这一批全部无效。恢复最后一个校验字节后，三项变化才能同时读到。',
    doc:['FORMAT.md','日志格式']
  },
  {
    id:'unitspan', name:'Unitspan', theme:'物理量纲编译器', accent:'#92b6ff', orbit:[616,23,78,112],
    stack:['Go','WebAssembly'], demo:'公式工作表',
    intro:'84 Wh 的电池带动 12 W 的设备能用多久？小型公式语言在运行前先核对单位，直接指出把能量与功率相加的错误。',
    insight:'把加法改成除法，得到 7 小时。编译器用七维整数向量表示量纲，再将检查通过的表达式编译成栈指令。浏览器和命令行共用同一套 Go 实现。',
    doc:['LANGUAGE.md','语法与类型']
  },
  {
    id:'llm-learning', name:'LLM Learning', theme:'大模型学习记录', accent:'#b9d5ff', orbit:[616,182,70,274],
    stack:['Python','PyTorch','CUDA'],
    intro:'在个人笔记本上复现大模型实验。第一步是把同一组 2048 × 2048 的随机矩阵分别交给 CPU 和 GPU，比较计算结果。',
    insight:'RTX 3060 Laptop GPU 上的计算结果与 CPU 的最大绝对差约为 0.000473。这次计时没有预热和重复采样，尚不能判断稳定运行时哪一端更快。',
    doc:['reports/day02_gpu_matmul.txt','运行记录']
  }
];

