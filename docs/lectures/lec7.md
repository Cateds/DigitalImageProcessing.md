---
title: 图像复原与几何变换
sidebar:
  order: 7
---

> Chapter 7: Image Restoration & Geometric Transformation

与偏主观的图像增强不同，**图像复原 (Image Restoration)** 尝试建立退化过程的物理数学模型，再通过逆向求解客观地恢复原始清晰图像。

## 图像退化模型

### 连续与频域线性模型

当退化系统 $H$ 满足**线性 (Linear)** 且**空间不变 (Position-Invariant)**，并叠加上加性噪声 $n(x,y)$ 时，退化过程可表示为卷积与频域乘法：

$$
\begin{aligned}
g(x,y) &= h(x,y) * f(x,y) + n(x,y) \\[4pt]
G(u,v) &= H(u,v)\, F(u,v) + N(u,v)
\end{aligned}
$$

其中 $h(x,y)$ 为**点扩散函数 (PSF)**，$H(u,v)$ 为**光学传递函数 (OTF)**。

### 离散矩阵模型与块循环对角化

将原图 $f$ ($A\times B$) 与 PSF $h$ ($C\times D$) 均零填充扩展到尺寸 $M \times N$（$M \ge A+C-1,\ N \ge B+D-1$）以消除循环卷积混叠，按行堆叠为列向量后可写为线性方程组：

$$
\mathbf{g} = \mathbf{H}\mathbf{f} + \mathbf{n}
$$

其中 $\mathbf{H}$ 是二维**块循环矩阵 (Block Circulant Matrix)**。块循环矩阵可被二维 DFT 变换矩阵 $\mathbf{W}$ 对角化：

$$
\mathbf{H} = \mathbf{W}\mathbf{D}\mathbf{W}^{-1}
$$

这使得规模高达 $MN \times MN$ 的矩阵求逆退化为频域逐点除法。

### 典型退化：匀速直线运动模糊

若曝光时间 $T$ 内物体/相机以匀速 $x_0(t) = \frac{at}{T},\ y_0(t) = \frac{bt}{T}$ 移动，积分求傅里叶变换得运动模糊传递函数：

$$
H(u,v) = \frac{T}{\pi(ua + vb)} \sin\big[\pi(ua + vb)\big]\, e^{-j\pi(ua + vb)}
$$

其幅度呈 $\operatorname{sinc}$ 形态，在 $ua + vb = k\ (k \in \mathbb{Z}\setminus\{0\})$ 处存在大量 _零点_，这正是直接逆滤波失败的根源。

## 仅有噪声时的复原

当 $H(u,v) = 1$（无模糊，仅有加性噪声 $g = f + n$）时，复原策略完全取决于噪声的统计特性与频谱特征。

### 常见噪声概率密度函数 (PDF) 与参数估计

常见噪声模型包括：**高斯噪声 (Gaussian)**、**瑞利噪声 (Rayleigh)**、**伽马/爱尔朗噪声 (Gamma / Erlang)**、**指数噪声 (Exponential)**、**均匀噪声 (Uniform)** 和**脉冲/椒盐噪声 (Impulse / Salt-and-Pepper)**。

如何从单张含噪图像估计噪声参数？
在图像中截取一块原本灰度恒定、无纹理的平坦背景区域 $S$，其直方图形状直接反映噪声 PDF；计算该子块的样本均值与方差即可估计高斯噪声参数：

$$
\begin{aligned}
\hat{\mu} &= \frac{1}{|S|} \sum_{(x,y)\in S} g(x,y) \\[6pt]
\hat{\sigma}^2 &= \frac{1}{|S|} \sum_{(x,y)\in S} \big(g(x,y) - \hat{\mu}\big)^2
\end{aligned}
$$

### 周期噪声的频域消除

周期噪声（如电网工频干扰、传感器条纹）在空间域遍布整幅图像，但在二维 FFT 幅度谱中表现为**远离原点的孤立共轭亮斑 (Impulse Spikes)**。

标准消除流程：

1. 对图像做 2D FFT 并中心化，观察对数幅度谱定位共轭噪声峰 $(u_k, v_k)$ 与 $(-u_k, -v_k)$；
2. 构造**带阻滤波器 (Band-Reject)** 或更精准的**陷波滤波器 (Notch-Reject Filter)**（理想、巴特沃斯或高斯型，后者无振铃效应）将尖峰置零；
3. 做 2D IFFT 回到空间域得到复原图像。

![频域陷波滤波器消除周期噪声前后及频谱对比](./assets/lec7-notch-filters.png)

### 混合噪声处理：高斯 + 椒盐

- 为什么不能直接用均值滤波？ 均值滤波会把极端的黑白椒盐噪点（0 或 255）涂抹扩散成周围一片灰斑，同时严重模糊图像边缘。
- 正确级联策略：先用**中值滤波 (Median Filter)**（或自适应中值滤波）彻底剔除脉冲/椒盐离群点，再用高斯低通 / 维纳 / 双边滤波平滑剩余的高斯白噪声，兼顾降噪与边缘保持。

## 频域与代数去模糊复原

### 逆滤波 (Inverse Filtering)

最直接的想法是在频域除以 $H(u,v)$：

$$
\hat{F}(u,v) = \frac{G(u,v)}{H(u,v)} = F(u,v) + \frac{N(u,v)}{H(u,v)}
$$

_致命缺陷_：即使完全已知 $H(u,v)$，只要在高频或运动模糊零点处 $H(u,v) \to 0$，噪声项 $\frac{N(u,v)}{H(u,v)}$ 就会被无限放大，直接淹没真实信号。

工程补救办法是**径向受限逆滤波 (Radially Limited Inverse Filtering)**：只在低频半径 $D(u,v) \le D_0$ 内做除法，高频直接截断。

![全逆滤波与径向受限逆滤波（D0 = 40, 70, 85）复原效果对比](./assets/lec7-inverse-filter.png)

### 维纳滤波 (Wiener Filtering / MMSE)

维纳滤波把图像和噪声均视为随机过程，以最小化均方误差 $e^2 = E\big[(f - \hat{f})^2\big]$ 为目标，得到最优线性估计：

$$
\begin{aligned}
\hat{F}(u,v) &= \left[\frac{H^*(u,v)}{|H(u,v)|^2 + S_n(u,v)/S_f(u,v)}\right] G(u,v) \\[6pt]
&\approx \left[\frac{1}{H(u,v)} \cdot \frac{|H(u,v)|^2}{|H(u,v)|^2 + K}\right] G(u,v)
\end{aligned}
$$

其中 $S_n(u,v)$ 和 $S_f(u,v)$ 分别是噪声与原图的功率谱；当功率谱未知时，常用可调常数 $K$ 近似信噪比倒数。

- 当 $S_n = 0$（无噪）时，维纳滤波自动退化为理想逆滤波；
- 当 $H(u,v) \to 0$ 时，分母被 $K$ 兜底，滤波增益平滑趋近于 $0$，彻底避免噪声爆炸。

![逆滤波与维纳滤波在含噪模糊退化下的复原效果对比](./assets/lec7-wiener-before-after.png)

### 约束最小二乘滤波 (CLSF / Regularized Restoration)

维纳滤波需要知道信号和噪声功率谱，而 **约束最小二乘滤波 (Constrained Least Squares Filtering, CLSF)** 只需要知道噪声均值与方差即可。它通过最小化复原图像的二阶粗糙度（拉普拉斯能量）来保证平滑性：

$$
\min_{\hat{f}} \sum_{x,y} \big[\nabla^2 \hat{f}(x,y)\big]^2 \qquad \text{s.t. } \|\mathbf{g} - \mathbf{H}\hat{\mathbf{f}}\|^2 = \|\mathbf{n}\|^2
$$

拉格朗日乘子法求得频域闭式解：

$$
\hat{F}(u,v) = \left[\frac{H^*(u,v)}{|H(u,v)|^2 + \gamma\,|P_e(u,v)|^2}\right] G(u,v)
$$

其中 $P_e(u,v)$ 是零填充后的离散拉普拉斯算子 $p = \begin{bmatrix}0&-1&0\\-1&4&-1\\0&-1&0\end{bmatrix}$ 的 DFT。噪声范数由 $\|\mathbf{n}\|^2 = MN(\sigma_n^2 + m_n^2)$ 估算，通过迭代调节正则化参数 $\gamma$ 直到残差范数满足 $\|\mathbf{r}\|^2 = \|\mathbf{n}\|^2 \pm a$。

![维纳滤波与约束最小二乘滤波（CLSF）在不同噪声水平下的复原效果对比](./assets/lec7-restoration-compare.png)

## 几何变换与齐次坐标

几何变换改变像素的空间位置（配准、畸变校正、缩放旋转），通常配合最近邻/双线性/双三次插值完成灰度重采样。

### 齐次坐标 (Homogeneous Coordinates)

在普通二维坐标 $[x_1, x_2]^T$ 下，缩放、旋转、错切是矩阵乘法，而平移却是向量加法。引入**齐次坐标 (Homogeneous Coordinates)** $[x_1, x_2, 1]^T$ 后，所有二维**仿射变换 (Affine Transformation)** 都能统一写成单个 $3\times 3$ 矩阵乘法：

$$
\begin{bmatrix} x_1' \\ x_2' \\ 1 \end{bmatrix}
= \begin{bmatrix} a_{11} & a_{12} & t_x \\ a_{21} & a_{22} & t_y \\ 0 & 0 & 1 \end{bmatrix}
\begin{bmatrix} x_1 \\ x_2 \\ 1 \end{bmatrix}
$$

| 变换类型                           | 变换矩阵                                                                                                 |
| :--------------------------------- | :------------------------------------------------------------------------------------------------------- |
| **平移 (Translation)**             | $\begin{bmatrix} 1 & 0 & t_x \\ 0 & 1 & t_y \\ 0 & 0 & 1 \end{bmatrix}$                                  |
| **缩放 (Scaling)**                 | $\begin{bmatrix} s_x & 0 & 0 \\ 0 & s_y & 0 \\ 0 & 0 & 1 \end{bmatrix}$                                  |
| **逆时针旋转 (Rotation $\theta$)** | $\begin{bmatrix} \cos\theta & -\sin\theta & 0 \\ \sin\theta & \cos\theta & 0 \\ 0 & 0 & 1 \end{bmatrix}$ |
| **错切 (Shear)**                   | $\begin{bmatrix} 1 & s_h & 0 \\ s_v & 1 & 0 \\ 0 & 0 & 1 \end{bmatrix}$                                  |

- 复合变换：绕任意中心 $(\Delta x, \Delta y)$ 旋转 $\theta$，只需把三个矩阵串联：_先平移到原点 $\to$ 绕原点旋转 $\to$ 平移回原位_：
  $$M = T(\Delta x, \Delta y)\, R(\theta)\, T(-\Delta x, -\Delta y)$$
- **仿射不变量 (Affine Invariants)**：仿射变换保持 _共线性、平行性、共线线段长度比以及重心_ 不变；若矩阵最后一行非 $[0, 0, 1]$，则推广为**透视变换 (Perspective / Projective Transformation)**（平行线不再保持平行，产生灭点）。
