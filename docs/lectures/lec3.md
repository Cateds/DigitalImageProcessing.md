---
title: 图像数字化：采样、量化与半色调
sidebar:
  order: 3
---

> Chapter 3: Image Digitalization

连续图像的数字化包含两步：**采样 (Sampling)** 将空间坐标 $(x,y)$ 离散为网格 $(m,n)$，**量化 (Quantization)** 将连续幅值 $f$ 离散为有限整数级 $I$。

## 数字表示、存储与质量评价

### 像素深度与存储量

若图像尺寸为 $M = 2^m$、$N = 2^n$，灰度级数为 $G = 2^k$（即 **位深 (Bit Depth)** 为 $k\text{ bit}$），则无压缩存储空间为：

$$
\text{Bytes} = \frac{M \cdot N \cdot k}{8} = 2^{m + n - 3} \cdot k
$$

常见格式里，24-bit 真彩色 (True-color RGB) 每通道 8 bit，可表示 $(2^8)^3 = 16{,}777{,}216$ 种颜色；32-bit ARGB 则多了一个 Alpha 透明度通道。

### 图像质量评价 (IQA)

评价一幅处理/数字化后的图像好不好，通常分两个维度：**保真度 (Fidelity)**（和原图有多像）和**可懂度 (Intelligibility)**（关键信息还能不能认出来）。

- **主观评价 (Subjective Evaluation)**：人工打分，课程采用 6 级量表（6 极好 Excellent、5 良好 Fine、4 尚可 Passable、3 勉强 Marginal、2 较差 Inferior、1 不可用 Unusable）。
- **客观评价 (Objective Evaluation)**：
  - 模拟图像归一化互相关：

    $$
    K = \frac{\iint f(x,y)\hat{f}(x,y)\,\mathrm{d}x\,\mathrm{d}y}{\iint f^2(x,y)\,\mathrm{d}x\,\mathrm{d}y}
    $$

  - 数字图像**均方根误差 (RMSE)**（可先经过模拟人眼对数响应的非线性变换 $Q[f] = K_1 \log_b[K_2 + K_3 f(i,j)]$）：

    $$
    e_{\text{rms}} = \sqrt{\frac{1}{MN}\sum_{i=0}^{N-1}\sum_{j=0}^{M-1}\Big(Q[f(i,j)] - Q[\hat{f}(i,j)]\Big)^2}
    $$

  - 均方信噪比 ($\text{SNR}\_{\text{ms}}$) 与 $\text{SNR}_{\text{rms}}$：

    $$
    \begin{aligned}
    \text{SNR}_{\text{ms}} &= \frac{\sum_{i}\sum_{j} Q[\hat{f}(i,j)]^2}{\sum_{i}\sum_{j} \big(Q[\hat{f}(i,j)] - Q[f(i,j)]\big)^2} \\[6pt]
    \text{SNR}_{\text{rms}} &= \sqrt{\text{SNR}_{\text{ms}}}
    \end{aligned}
    $$

### 采样率 vs. 量化比特的权衡

在总比特预算有限时，空间分辨率和灰度级数如何分配取决于图像内容：

- _量化级数不足_：在灰度平缓过渡区域（例如人脸、天空）会出现明显的阶梯状**伪轮廓 (False Contours)**；
- _采样率不足_：细节丰富的区域（例如文字、密集纹理）会出现马赛克与**棋盘效应 (Checkerboard Effect)**。

因此，_细节少、渐变多的图_ 优先保量化位深；_细节多、边缘密的图_ 优先保空间采样率。

## 二维采样定理与重建

### 矩形采样与二维奈奎斯特准则

用二维梳状函数

$$
\operatorname{comb}(x, y, \Delta x, \Delta y) = \sum_{m}\sum_{n}\delta(x - m\Delta x,\ y - n\Delta y)
$$

对连续图像 $f(x,y)$ 采样：

$$
f_s(x,y) = f(x,y) \cdot \operatorname{comb}(x,y,\Delta x,\Delta y)
$$

由傅里叶变换的卷积性质，空间域乘以冲激串等价于频域周期延拓：

$$
F_s(u,v) = \frac{1}{\Delta x \Delta y} \sum_{k=-\infty}^{\infty}\sum_{l=-\infty}^{\infty} F\!\left(u - \frac{k}{\Delta x},\ v - \frac{l}{\Delta y}\right)
$$

若原图是带限信号（最高空间频率满足 $|u| \le f_{m,x},\ |v| \le f_{m,y}$），要让延拓后的频谱互不重叠，采样频率 $f_{s,x} = 1/\Delta x$、$f_{s,y} = 1/\Delta y$ 必须满足**二维奈奎斯特采样定理 (2D Nyquist Criterion)**：

$$
f_{s,x} > 2 f_{m,x}, \qquad f_{s,y} > 2 f_{m,y}
$$

若欠采样，相邻周期频谱发生混叠，会产生**混叠误差 (Aliasing Error)**，在视觉上表现为典型的**摩尔纹 (Moiré Patterns)**。

### 理想重建与工程局限

满足采样定理时，在频域乘以矩形理想低通滤波器：

$$
H(u,v) = \begin{cases} \Delta x \Delta y, & |u| \le \frac{1}{2}f_{s,x} \text{ 且 } |v| \le \frac{1}{2}f_{s,y} \\ 0, & \text{其他} \end{cases}
$$

对应空间域用二维 $\operatorname{sinc}$ 函数做卷积插值 $h(x,y) = \operatorname{sinc}(f_{s,x}x)\operatorname{sinc}(f_{s,y}y)$ 即可无损恢复原图。但工程上无法真正实现理想重建，原因有三：

1. 真实物理图像往往不是严格带限的（采样前需加光学/模拟抗混叠低通滤波）；
2. 理想 $\operatorname{sinc}$ 核支撑域无限长且衰减缓慢，物理上不可实现；
3. 实际传感器像素存在有限孔径尺寸，本身会平滑掉一部分高频细节。

## 非矩形采样网格与采样效率

矩形采样并不是最省点的方案——如果图像的二维频谱支撑域不是正方形（例如各向同性图像的频谱是 _圆形_，或某些场景下呈 _菱形_），用矩形网格平铺频域会留下大片空白浪费。

### 采样矩阵与倒易格矢

广义周期采样网格由空间采样矩阵 $V = [\vec{v}_1,\ \vec{v}_2]$ 生成，样点位置为 $\vec{r}_{mn} = m\vec{v}_1 + n\vec{v}_2$；对应的频域周期延拓由周期矩阵 $U = [\vec{u}_1,\ \vec{u}_2]$ 决定，满足对偶关系：

$$
U^T V = 2\pi I \qquad (\text{角频率约定})
$$

**采样密度 (Sampling Density)** 即单位面积内的采样点数：

$$
\text{S.D.} = \frac{1}{|\det V|} = \frac{|\det U|}{4\pi^2}
$$

想在无混叠前提下尽量少采点，等价于 _让频域的延拓图形贴得尽可能紧（最小化 $|\det U|$，最大化 $|\det V|$）_。

### 三种经典采样方案对比

设基带频谱最大半径为 $f_m$：

- **矩形采样 (Rectangular)** — 适用正方形 / 圆外接方频谱，$|\det V| = \dfrac{\pi^2}{f_m^2}$，相对采样密度比 $1$（基准）：

  $$
  U = \begin{bmatrix} 2f_m & 0 \\ 0 & 2f_m \end{bmatrix}, \qquad V = \begin{bmatrix} \frac{\pi}{f_m} & 0 \\ 0 & \frac{\pi}{f_m} \end{bmatrix}
  $$

- **六边形采样 (Hexagonal)** — 适用圆形 (Disk) 频谱，$|\det V| = \dfrac{2\pi^2}{\sqrt{3}f_m^2}$，相对密度比 $\dfrac{\sqrt{3}}{2} \approx 0.866$（_省 13.4%_）：

  $$
  U = \begin{bmatrix} \sqrt{3}f_m & 0 \\ -f_m & 2f_m \end{bmatrix}, \qquad V = \begin{bmatrix} \frac{2\pi}{\sqrt{3}f_m} & \frac{\pi}{\sqrt{3}f_m} \\ 0 & \frac{\pi}{f_m} \end{bmatrix}
  $$

- **交错/梅花采样 (Interlaced)** — 适用菱形 (Rhombus) 频谱，$|\det V| = \dfrac{2\pi^2}{f_m^2}$，相对密度比 $\dfrac{1}{2} = 0.500$（_省 50%_）：

  $$
  U = \begin{bmatrix} 2f_m & f_m \\ 0 & f_m \end{bmatrix}, \qquad V = \begin{bmatrix} \frac{\pi}{f_m} & 0 \\ -\frac{\pi}{f_m} & \frac{2\pi}{f_m} \end{bmatrix}
  $$

> [!TIP]
> 富士经典的 **超级 CCD (Super CCD)** 传感器就把像素旋转 $45^\circ$ 排成近似六边形/蜂窝状阵列，在相同像素数下换取了更高的水平与垂直解析力。

## 量化理论

量化把连续幅值区间 $[z_0, z_k]$ 用一组**判决电平 (Decision Levels)** $z_0 < z_1 < \dots < z_k$ 划成 $k$ 个子区间 $\Delta_i = z_{i+1} - z_i$，每个区间内的所有值都映射到一个代表值——**重建电平 / 量化电平 (Reconstruction Levels)** $q_i$。

按结构可分为：均匀 vs. 非均匀、对称 vs. 非对称、有记忆 vs. 无记忆、标量量化 vs. 矢量量化。

### 均方误差最优标量量化器 (Lloyd-Max Quantizer)

记输入像素灰度的概率密度函数为 $p(z)$，量化均方误差 (MSE) 为：

$$
\epsilon^2 = E\big[(z - Q(z))^2\big] = \sum_{i=0}^{k-1} \int_{z_i}^{z_{i+1}} (z - q_i)^2\, p(z)\,\mathrm{d}z
$$

分别对 $q_i$ 和 $z_i$ 求偏导并令其为零，得到 **Lloyd-Max 最优量化器 (Lloyd-Max Optimal Quantizer)** 的两条充要条件：

1. **质心条件 (Centroid Condition)**——重建电平必须位于当前区间的概率质心：
   $$
   \frac{\partial \epsilon^2}{\partial q_i} = 0 \implies \boxed{q_i = \frac{\int_{z_i}^{z_{i+1}} z\,p(z)\,\mathrm{d}z}{\int_{z_i}^{z_{i+1}} p(z)\,\mathrm{d}z}}
   $$
2. **中点条件 (Nearest-Neighbor / Midpoint Condition)**——判决边界必须位于相邻重建电平的正中点：
   $$
   \frac{\partial \epsilon^2}{\partial z_i} = 0 \implies \boxed{z_i = \frac{q_{i-1} + q_i}{2}}
   $$

直觉很清楚：_像素分布密集的灰度区间，划得越细越好；稀疏的区间可以划宽一些_。实际求解时通常在两个条件之间交替迭代直至收敛。

#### 特例：均匀量化 (Uniform Quantization)

当 $p(z) = \frac{1}{z_k - z_0}$ 为均匀分布时，Lloyd-Max 退化为均匀量化：步长 $L = \frac{z_k - z_0}{k}$，重建电平 $q_i = \frac{z_i + z_{i+1}}{2}$，此时量化噪声方差为经典结论：

$$
\epsilon^2 = \frac{L^2}{12}
$$

### 矢量量化 (Vector Quantization, VQ)

标量量化每次只处理单个像素，忽略了相邻像素间的强相关性。**矢量量化 (VQ)** 把 $M$ 个像素（例如一个小图像块）打包成 $M$ 维向量 $X$，在预先训练好的有限**码本 (Codebook)** $\{C_1, C_2, \dots, C_N\}$ 中找距离最近的码字来代替它：

$$
Q(X) = C_i \iff i = \arg\min_j d(X, C_j)
$$

这些最近邻区域把 $M$ 维空间分割成若干 **沃罗诺伊区域 (Voronoi Region)**。常用失真度量包括 MAE ($L_1$)、MSE ($L_2$)、一般 $L_p$ 范数以及切比雪夫距离 ($L_\infty$)。

![矢量量化码字与 Voronoi 区域划分示意图](./assets/lec3-vq-voronoi.png)

## 半色调与抖动技术

报纸印刷或黑白热敏打印机每个点只能输出“有墨 / 无墨”（1-bit 二值），却能让人眼看出丰富的灰度层次——这靠的是**半色调 (Halftoning)**：_用空间分辨率换取主观灰度级数_（利用人眼的低通特性，把密集的黑白微点自动平均成灰色）。实现上既可以调墨点大小 (PWM)，也可以调墨点间距 (FM)。

### 有序抖动 (Ordered Dithering)

直接对灰度图做固定阈值二值化会产生严重的伪轮廓。**有序抖动 (Ordered Dithering)**的做法是把一个小尺寸的**抖动矩阵 (Dither Matrix)** $D^k$（例如 $4\times 4$ 矩阵 $D^4$ 或 $45^\circ$ 网屏矩阵 $H_2$）周期性平铺到整幅图像上，用对应位置的矩阵元素作为逐像素阈值。这样能把低频量化误差打散到高频，视觉上远比固定阈值自然。

### 误差扩散 (Error Diffusion)

有序抖动虽然快，但仍可能留下轻微的周期网格纹理。**误差扩散 (Error Diffusion)** 则在光栅扫描逐像素二值化时，把当前像素产生的量化误差 $e(m,n) = f_{\text{mod}}(m,n) - b(m,n)$ 按权重分摊给周围 _尚未处理_ 的邻居像素：

$$
d(m,n) = \frac{\sum_{i,j} \alpha_{ij}\, e(m - i,\, n - j)}{\sum_{i,j} \alpha_{ij}}
$$

这样局部区域的平均灰度被严格守恒。课程中展示的 **JJN 误差扩散 (Jarvis–Judice–Ninke)** 12 邻域扩散核为（`*` 表示当前像素位置，误差向右下方扩散）：

$$
\frac{1}{48}
\begin{bmatrix}
\cdot & \cdot & * & 7 & 5 \\
3 & 5 & 7 & 5 & 3 \\
1 & 3 & 5 & 3 & 1
\end{bmatrix}
$$

相比有序抖动，误差扩散（如 Floyd–Steinberg 或 JJN）能彻底消除周期网格感，边缘和细节保留度极高，代价是串行依赖导致计算略慢。

![不同半色调与抖动方法（固定阈值、有序抖动、误差扩散）效果对比](./assets/lec3-dither-comparison.png)
