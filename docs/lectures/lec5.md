---
title: 图像变换：DFT、DCT、WHT、KLT 与小波
sidebar:
  order: 5
---

> Chapter 5: Image Transforms

图像变换的本质是换一组正交基来表示同一幅图像，目的是**去相关 (Decorrelation)** 与**能量集中 (Energy Compaction)**，从而方便滤波、压缩和特征提取。

| 变换类型                          | 基函数 (Basis)     | 数值域 | 典型应用                                 |
| :-------------------------------- | :----------------- | :----: | :--------------------------------------- |
| **DFT** (离散傅里叶变换)          | 复指数 / 正余弦    |  复数  | 频域滤波、周期噪声抑制、频谱分析         |
| **DCT** (离散余弦变换)            | 余弦函数           |  实数  | JPEG / MPEG 有损压缩（$8\times 8$ 分块） |
| **WHT / DHT** (沃尔什-哈达玛变换) | $\pm 1$ 方波       |  实数  | 低复杂度硬件实现（仅加减法）             |
| **KLT / PCA** (卡洛变换)          | 协方差矩阵特征向量 |  实数  | 理论最优能量集中、降维、特征脸           |
| **DWT** (离散小波变换)            | 有限支撑小波基     |  实数  | 多分辨率分析、JPEG 2000、去噪            |

## 二维离散傅里叶变换 (2D DFT)

### 定义与复频谱表示

对于 $M \times N$ 图像 $f(x,y)$，酉形式 (Unitary) 的二维 DFT 与 IDFT 定义为：

$$
\begin{aligned}
F(u,v) &= \frac{1}{\sqrt{MN}} \sum_{x=0}^{M-1}\sum_{y=0}^{N-1} f(x,y)\, e^{-j2\pi\left(\frac{ux}{M} + \frac{vy}{N}\right)} \\[6pt]
f(x,y) &= \frac{1}{\sqrt{MN}} \sum_{u=0}^{M-1}\sum_{v=0}^{N-1} F(u,v)\, e^{j2\pi\left(\frac{ux}{M} + \frac{vy}{N}\right)}
\end{aligned}
$$

（工程上也常把归一化因子 $\frac{1}{MN}$ 全部放在正变换或逆变换一侧，不影响性质推导。）

频谱 $F(u,v)$ 是复函数，通常写作极坐标形式：

$$
\begin{aligned}
F(u,v) &= R(u,v) + j\,I(u,v) = |F(u,v)|\, e^{j\phi(u,v)} \\[4pt]
|F(u,v)| &= \sqrt{R^2(u,v) + I^2(u,v)}, \qquad \phi(u,v) = \arctan\frac{I(u,v)}{R(u,v)}
\end{aligned}
$$

- **幅度谱 $|F(u,v)|$** 反映各频率分量的能量强弱；
- **相位谱 $\phi(u,v)$** 携带图像的结构与边缘位置信息（互换两张图的幅度谱和相位谱，重建图像看起来更像提供**相位谱**的那一张）；
- **对数压缩显示**：直流分量 $F(0,0)$ 往往比高频分量大几个数量级，直接线性显示几乎全是黑的（只有中心一个亮点），通常采用 $D(u,v) = c \log\big(1 + |F(u,v)|\big)$ 压缩动态范围以观察高频细节。

![时域与频域信号分解对照](./assets/lec5-time-freq.png)

![2D DFT 中心化对数幅度谱示例](./assets/lec5-dft-spectrum.png)

### 核心性质（常见考点）

1. **共轭对称性 (Conjugate Symmetry)**：实图像满足 $F(u,v) = F^*(-u,-v)$，因此幅度谱偶对称：

   $$
   |F(u,v)| = |F(-u,-v)|
   $$

2. **直流分量与均值 (DC Component)**：令 $u=0, v=0$，所有复指数项变为 $1$：

   $$
   \begin{aligned}
   F(0,0) &= \frac{1}{\sqrt{MN}} \sum_{x=0}^{M-1}\sum_{y=0}^{N-1} f(x,y) \\
   &= \sqrt{MN} \cdot \bar{f}
   \end{aligned}
   $$

   （若采用 $1/(MN)$ 前置系数，则 $F(0,0) = \bar{f}$；若无前置系数，则 $F(0,0) = MN\,\bar{f}$。）若只保留 $F(0,0)$ 做 IDFT，会得到一幅灰度处处等于 $\bar{f}$ 的均匀图。

3. **平移性 (Translation)**：空间平移不改变幅度谱，只引入线性相位偏移：

   $$
   f(x - x_0, y - y_0) \longleftrightarrow F(u,v)\, e^{-j2\pi\left(\frac{ux_0}{M} + \frac{vy_0}{N}\right)}
   $$

4. **频谱中心化 (Centering)**：取 $x_0 = M/2, y_0 = N/2$ 的对偶形式，在空间域乘以棋盘符号 $(-1)^{x+y}$，可将频谱原点移至 $(M/2, N/2)$：

   $$
   \begin{aligned}
   \mathcal{F}\big\{ f(x,y)(-1)^{x+y} \big\} &= \mathcal{F}\!\left\{ f(x,y)\, e^{j\pi(x+y)} \right\} \\
   &= \mathcal{F}\!\left\{ f(x,y)\, e^{j2\pi\left(\frac{M/2}{M}x + \frac{N/2}{N}y\right)} \right\} \\
   &= F\!\left(u - \frac{M}{2},\ v - \frac{N}{2}\right)
   \end{aligned}
   $$

5. **旋转不变性 (Rotation)**：空间图像旋转角度 $\theta_0$，其频谱也绕原点旋转相同角度 $\theta_0$。
6. **连续两次 DFT**：对图像连续做两次正 DFT，相当于将原图旋转 $180^\circ$，即 $f'(x,y) = f(-x,-y)$。
7. **可分离性 (Separability)**：二维 DFT 可拆成两次一维 DFT——先对每一行做 1D DFT，再对结果的每一列做 1D DFT（运算量从 $O(N^4)$ 降至 $O(N^2 \log N)$）。

## 一般线性变换与二维 DCT

任意二维线性变换可统一写成：

$$
T(u,v) = \sum_{x=0}^{M-1}\sum_{y=0}^{N-1} f(x,y)\, g(x,y,u,v)
$$

当变换核可分离为 $g(x,y,u,v) = g_1(x,u)g_2(y,v)$ 时，可用矩阵乘法写成 $T = G_1 f G_2^T$。

### 二维离散余弦变换 (2D DCT-II)

DFT 默认把图像做周期延拓，块边界处的灰度跳变会产生大量虚假高频（吉布斯效应）。**DCT** 通过在 $x = -1/2$ 处做**偶对称镜像延拓**（周期变为 $2N$），消除了边界阶跃跳变，且变换结果**全为实数**。

$$
\begin{aligned}
F(u,v) &= C(u)C(v)\sqrt{\frac{4}{MN}} \sum_{x=0}^{M-1}\sum_{y=0}^{N-1} f(x,y) \\
&\quad \times \cos\!\left[\frac{(2x+1)u\pi}{2M}\right] \cos\!\left[\frac{(2y+1)v\pi}{2N}\right]
\end{aligned}
$$

其中 $C(0) = \frac{1}{\sqrt{2}}$，当 $k > 0$ 时 $C(k) = 1$。矩阵形式为 $F = G f G^T$，逆变换为 $f = G^T F G$。

- **核心特性**：正逆变换核完全相同（实正交矩阵 $G^{-1} = G^T$）；可分离；图像左右/上下翻转不改变 2D DCT 频谱结构；
- **能量集中性极强**：对高度相关的自然图像（一阶马尔可夫模型），DCT 的去相关与能量集中性能逼近理论最优的 KLT，因此成为 **JPEG / MPEG** 的核心变换（按 $8\times 8$ 分块处理）。

## 沃尔什-哈达玛变换 (WHT / DHT)

WHT 的基函数仅取 $+1$ 和 $-1$（方波），矩阵乘法退化为纯加减法，非常适合低成本硬件实现。

对于 $N = 2^n$ 阶方阵，自然序 (Natural / Hadamard Order) 的哈达玛矩阵可由 $H_2$ 递归构造：

$$
H_2 = \frac{1}{\sqrt{2}} \begin{bmatrix} 1 & 1 \\ 1 & -1 \end{bmatrix}, \qquad
H_N = \frac{1}{\sqrt{2}} \begin{bmatrix} H_{N/2} & H_{N/2} \\ H_{N/2} & -H_{N/2} \end{bmatrix}
$$

对应的二维变换与逆变换形式完全对称：

$$
H = G f G, \qquad f = G H G
$$

按基向量过零次数（称为**列率 Sequency**）排列的三种常见排序方式：

- **自然序 (Natural / Hadamard)**：由递归克罗内克积直接生成；
- **列率序 (Sequency / Walsh)**：过零次数单调递增（通过二进制位反转 + 格雷码 $p_0 = b_{n-1},\ p_i = b_{n-i} \oplus b_{n-i-1}$ 映射）；
- **二进序 (Dyadic / Paley)**：按位反转序排列。

<details>
<summary>例题（PPT 算例）：4×4 图像的 2D 哈达玛变换</summary>

已知 $4\times 4$ 图像矩阵 $f$ 与归一化 4 阶哈达玛矩阵 $G = \frac{1}{2}H_4$，求其二维哈达玛变换 $H = G f G$：

$$
f = \begin{bmatrix}
2 & 5 & 5 & 2 \\
3 & 3 & 3 & 3 \\
3 & 3 & 3 & 3 \\
2 & 5 & 5 & 2
\end{bmatrix}, \qquad
G = \frac{1}{2} \begin{bmatrix}
1 & 1 & 1 & 1 \\
1 & -1 & 1 & -1 \\
1 & 1 & -1 & -1 \\
1 & -1 & -1 & 1
\end{bmatrix}
$$

<details>
<summary>参考解答</summary>

先算 $G f$：

$$
G f = \frac{1}{2} \begin{bmatrix}
10 & 16 & 16 & 10 \\
0 & 0 & 0 & 0 \\
0 & 0 & 0 & 0 \\
-2 & 4 & 4 & -2
\end{bmatrix}
= \begin{bmatrix}
5 & 8 & 8 & 5 \\
0 & 0 & 0 & 0 \\
0 & 0 & 0 & 0 \\
-1 & 2 & 2 & -1
\end{bmatrix}
$$

再右乘 $G$ 得最终变换矩阵 $H = G f G$：

$$
H = \begin{bmatrix}
13 & 0 & 0 & -3 \\
0 & 0 & 0 & 0 \\
0 & 0 & 0 & 0 \\
1 & 0 & 0 & -3
\end{bmatrix}
$$

原本 16 个非零像素压缩成了 4 个非零系数，能量高度集中在左上角直流项 `13`。

</details>

</details>

## 卡洛变换 (KLT / PCA / Hotelling)

DFT、DCT、WHT 的基函数都是固定的，与图像内容无关；**KLT (Karhunen–Loève Transform)** 则是**数据驱动 (Data-dependent)** 的统计最优变换。

### 推导与步骤

设有 $L$ 幅 $M \times N$ 图像，将每幅图按行/列拉直为维度 $D = MN$ 的列向量 $X_i \in \mathbb{R}^{MN}$：

1. **计算样本均值与协方差矩阵**：
   $$
   \begin{aligned}
   m_x &= \frac{1}{L}\sum_{i=1}^{L} X_i \\[6pt]
   C_x &= \frac{1}{L}\sum_{i=1}^{L} (X_i - m_x)(X_i - m_x)^T
   \end{aligned}
   $$
   $C_x$ 是 $MN \times MN$ 的实对称半正定矩阵。
2. **特征值分解**：求解 $C_x \vec{u}_i = \lambda_i \vec{u}_i$，将特征值按降序排列 $\lambda_1 \ge \lambda_2 \ge \dots \ge \lambda_{MN}$，对应单位正交特征向量按行排成变换矩阵 $P = [\vec{u}_1,\ \vec{u}_2,\ \dots,\ \vec{u}_{MN}]^T$。
3. **正变换与重建**：
   $$Y = P(X - m_x), \qquad X = P^T Y + m_x$$

> [!NOTE]
> **PPT 随堂测验**：若有 20 幅 $30 \times 40$ 的图像，拉直后向量维度为 $1200 \times 1$，均值向量 $m_x$ 尺寸为 **$1200 \times 1$**，协方差矩阵 $C_x$ 尺寸为 **$1200 \times 1200$**。

### 统计最优性与局限

- **完全去相关**：变换后的协方差矩阵严格对角化 $C_Y = P C_x P^T = \operatorname{diag}(\lambda_1, \dots, \lambda_{MN})$；
- **MSE 最优降维**：只保留前 $K$ 个最大特征值对应的基向量做截断重建，均方误差精确等于丢弃的特征值之和：
  $$\epsilon_{\text{MSE}} = \sum_{i=K+1}^{MN} \lambda_i$$
- **缺点**：基矩阵随数据变化（解码端必须额外传输基矩阵）、计算协方差与特征分解开销大、仅利用二阶统计量（高斯假设；高阶独立性需用 ICA）。

![KLT / PCA 保留不同主成分数量 K 的人脸重建效果对比](./assets/lec5-klt-faces.png)

## 小波变换与多分辨率分析 (Wavelet / DWT)

### 从 STFT 到小波

傅里叶变换只有全局频率信息，丢失了“这个频率出现在哪里”的空间定位。**短时傅里叶变换 (STFT)** 通过加窗局部化解决了一部分问题：

$$
\text{WFT}_f(b, \omega) = \frac{1}{\sqrt{2\pi}} \int_{-\infty}^{\infty} f(x)\, W^*(x - b)\, e^{-j\omega x}\,\mathrm{d}x
$$

但受限于**海森堡不确定性原理** $\Delta t \cdot \Delta \omega \ge \frac{1}{2}$，STFT 的窗口宽度固定，无法同时兼顾高频的精细定位和低频的精细频率分辨。

**小波 (Wavelet)** 通过对有限支撑、零均值、快速衰减的母小波 $\psi(x)$ 进行**尺度伸缩 ($a$)** 与**平移 ($b$)**：

$$
\psi_{a,b}(x) = |a|^{-1/2}\, \psi\!\left(\frac{x - b}{a}\right)
$$

实现了**自适应时频铺砌**：

- **高频段**（小尺度 $a$）：窗口窄 $\to$ **空间/时间分辨率高**，精准捕捉边缘与突变；
- **低频段**（大尺度 $a$）：窗口宽 $\to$ **频率分辨率高**，细致刻画平滑背景。

### 图像金字塔、子带编码与二维 DWT

- **图像金字塔**：
  - **高斯金字塔 (Gaussian Pyramid)**：反复低通平滑 + 下采样，构成由粗到细的近似图序列；
  - **拉普拉斯金字塔 (Laplacian Pyramid)**：记录相邻两层之间的预测残差（高频细节），用于无损/渐进重建。
- **两通道子带编码 (Subband Coding)**：分析端用低通 $h_0$、高通 $h_1$ 滤波并 2 倍下采样，综合端 2 倍上采样后经 $g_0, g_1$ 滤波相加。消除混叠的典型交叉调制关系为：
  $$g_0(n) = (-1)^n h_1(n), \qquad g_1(n) = (-1)^{n+1} h_0(n)$$
- **可分离二维 DWT**：先沿行做 1D 低通/高通滤波 + 2 倍下采样，再沿列做同样操作，一层分解直接把图像切成 4 个子带：
  - **LL ($a$)**：低频近似子带（保留原图主体轮廓，可继续递归做下一层分解）；
  - **LH ($d^H$)**：水平细节（垂直边缘）；
  - **HL ($d^V$)**：垂直细节（水平边缘）；
  - **HH ($d^D$)**：对角细节。

![二维离散小波变换（2D DWT）滤波器组分解与子带结构](./assets/lec5-dwt-2d-bank.png)
